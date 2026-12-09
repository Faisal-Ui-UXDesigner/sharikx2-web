import {decimalSum} from './decimal-sum.js';
import {ownerSaleSubtotal,ownerSaleTotal} from './owner-path-money.js';
import {monthlyPlan} from './monthly-plan.js';
import {readOwnerJournal,writeOwnerJournal} from './owner-path-storage.js';

const labels={sale:'مبيعة',purchase:'فاتورة شراء',expense:'مصروف'};
export const offlineTradePendingMessage='زامن العمليات المحفوظة أولاً قبل تسجيل عملية جديدة عبر الخادم.';
const positive=value=>Number.isFinite(Number(value))&&Number(value)>0;
const confirmedStock=row=>row.confirmation!=null||row.purchased===true;
const isCurrentAccount=(row,id)=>row.id===id&&row.active!==false;

export const offlineTradeLabel=action=>labels[action];
export const browserOffline=()=>globalThis.navigator?.onLine===false;

export function ownerSessionActor(api){
 try{
  const payload=api.auth.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  return JSON.parse(atob(payload)).sub||'';
 }catch{return '';}
}

function quantities(rows,action,field){
 const totals=new Map();
 for(const row of rows.filter(entry=>entry.action===action)){
  for(const item of row.values.items){
   const id=item.product_id;
   totals.set(id,decimalSum([totals.get(id)||0,item[field]]));
  }
 }
 return totals;
}

function reservedBalances(rows){
 const totals=new Map();
 for(const {action,values} of rows){
  const payments=action==='purchase'?values.payments:action==='expense'?[values]:[];
  for(const {account_id,amount} of payments)totals.set(account_id,decimalSum([totals.get(account_id)||0,amount]));
 }
 return totals;
}

function saleProducts(state,rows){
 const reserved=quantities(rows,'sale','quantity');
 return (state.stock?.products||[]).map(row=>{
  const item=row.product;
  if(!reserved.has(item.id))return row;
  return {...row,product:{...item,quantity_pieces:Math.max(0,decimalSum([item.quantity_pieces,-reserved.get(item.id)]))}};
 });
}

function paymentAccounts(state,rows){
 const reserved=reservedBalances(rows);
 return (state.money?.accounts||[]).map(account=>{
  if(!reserved.has(account.id))return account;
  const balance=account.balance??decimalSum([account.opening_balance,account.movement_net]);
  return {...account,balance:decimalSum([balance,-reserved.get(account.id)])};
 });
}

function checkSale(state,rows,values){
 const usage=state.plan_usage;
 if(Number(usage?.version)===2){
  const plan=monthlyPlan(usage,state.project_id),now=Date.now();
  if((plan.end!==null&&now>=plan.end)||(plan.paid&&plan.expiry!==null&&now>=plan.expiry))throw Error('اتصل بالإنترنت لتحديث حد المبيعات قبل المتابعة.');
  if(!plan.paid&&rows.filter(row=>row.action==='sale').length>=plan.remaining)throw Error('وصلت حد المبيعات الشهري للخطة المجانية.');
 }
 const products=saleProducts(state,rows),ids=new Set();
 for(const item of values.items){
  const row=products.find(entry=>entry.product.id===item.product_id);
  if(ids.has(item.product_id)||!row||row.product.active===false||!confirmedStock(row)||!positive(item.quantity)||Number(item.quantity)>Number(row.product.quantity_pieces))
   throw Error('راجع سلة المبيعة. الكمية تتجاوز الرصيد المؤكد المتاح بعد العمليات المعلّقة.');
  ids.add(item.product_id);
 }
 if(!positive(ownerSaleTotal(ownerSaleSubtotal(values.items),values.discount)))throw Error('مجموع المبيعة يجب أن يكون أكبر من صفر.');
 if(values.customer_id&&!state.operating_customers?.some(customer=>customer.id===values.customer_id))throw Error('بيانات هذا الزبون غير متاحة دون اتصال.');
 const idsToCheck=values.payments?.map(row=>row.account_id)??(values.as_debt?[]:[values.account_id]);
 if(idsToCheck.some(id=>!state.money?.accounts?.some(row=>isCurrentAccount(row,id))))throw Error('حساب الدفع غير متاح.');
}

function checkOutgoing(state,rows,values,action){
 const accounts=paymentAccounts(state,rows);
 const payments=action==='purchase'?values.payments:[values];
 for(const payment of payments){
  const account=accounts.find(row=>isCurrentAccount(row,payment.account_id));
  const balance=account?.balance??(account?decimalSum([account.opening_balance,account.movement_net]):0);
  if(!account||!positive(payment.amount)||Number(payment.amount)>Number(balance))throw Error('المبلغ أكبر من الرصيد المتاح بعد العمليات المعلّقة.');
 }
}

function anchorOf(state,actor){
 return {revision:state.revision,generation:state.offline_generation,source_token:state.source_token,actor_id:actor};
}

export function offlineTradeError(error){
 const raw=String(error?.message||error);
 if(/OFFLINE_CONTEXT_CHANGED|REQUEST_CHANGED/.test(raw))return 'تغيّرت بيانات المحل أثناء الانقطاع. العمليات محفوظة محليًا وتحتاج مراجعة قبل المزامنة.';
 if(/DEVICE_CONTROL_CHANGED|DEVICE_NOT_ACTIVE|DEVICE_CONTROL_REQUIRED|OWNER_REQUIRED/.test(raw))return 'تغيّر التحكم بالمحل أو حساب المالك. العمليات ما زالت محفوظة على هذا المتصفح.';
 if(/INSUFFICIENT|FREE_MONTHLY_SALE_LIMIT/.test(raw))return 'رفض الخادم المزامنة بسبب الرصيد أو المخزون أو حد المبيعات. العمليات ما زالت محفوظة للمراجعة.';
 return 'تعذّرت المزامنة. العمليات محفوظة على هذا المتصفح ويمكن إعادة المحاولة.';
}

export function createOwnerOfflineTrade({api,project,device,storage=globalThis.localStorage}){
 const key=`owner-path-v2:${project}`;
 const read=()=>readOwnerJournal(storage,key);
 const write=value=>writeOwnerJournal(storage,key,value);
 const exclusive=work=>globalThis.navigator?.locks?.request
  ?globalThis.navigator.locks.request(key,async()=>work())
  :work();
 let sending=null;

 function scoped(batch){
  return !!batch&&batch.device===device&&batch.payload.actor_id===ownerSessionActor(api);
 }

 function rows(){
  const batch=read().offline_trade;
  return scoped(batch)?batch.payload.sales:[];
 }

 function enqueue(state,action,values,drafts={}){
  return exclusive(()=>{
   const saved=read(),actor=ownerSessionActor(api);
   const stock=readOwnerJournal(storage,`opening-stock-v2:${project}`);
   const money=readOwnerJournal(storage,`opening-money-v2:${project}`);
   if(saved.pending||stock.pending||stock.correction_pending||Object.keys(stock.saves||{}).length||money.pending||money.correction_pending)
    throw Error('تحقق من نتيجة الطلب السابق أولاً.');
   if(!actor||state.offline_actor_id!==actor||state.project_id!==project||state.opening_locked!==true||
      Number(state.offline_operations_bridge)!==1||!state.source_token||state.offline_generation==null||state.revision==null)
    throw Error('اتصل بالإنترنت مرة لتحديث بيانات هذا المحل قبل الحفظ دون اتصال.');
   if(action==='expense'&&Number(state.offline_catalog_expenses_bridge)!==1)throw Error('تسجيل المصروف دون اتصال يحتاج تحديث الخادم.');
   if(action==='sale'&&Number(state.offline_sales_bridge)!==1)throw Error('البيع دون اتصال يحتاج تحديث الخادم.');
   if(!labels[action])throw Error('هذه العملية تحتاج اتصالًا بالخادم.');
   const anchor=anchorOf(state,actor);
   const batch=saved.offline_trade??{device,payload:{...anchor,request_id:crypto.randomUUID(),sales:[]}};
   if(!scoped(batch)||batch.sealed||Object.entries(anchor).some(([name,value])=>value!==batch.payload[name]))throw Error(offlineTradePendingMessage);
   if(action==='sale'&&JSON.stringify(saved['draft:cart']?.items)!==JSON.stringify(values.items))
    throw Error('تغيّرت مسودة المبيعة. افتح السلة وراجعها.');
   if(action==='purchase'&&!saved['draft:purchase']?.items?.length)
    throw Error('تغيّرت مسودة فاتورة الشراء. افتح الفاتورة وراجعها.');
   const entries=batch.payload.sales;
   if(entries.length>=100)throw Error('وصلت الحد الأقصى للعمليات المحفوظة. زامنها أولاً.');
   if(action==='sale')checkSale(state,entries,values);
   else checkOutgoing(state,entries,values,action);
   entries.push({request_id:crypto.randomUUID(),action,values:structuredClone(values),recorded_at:new Date().toISOString()});
   saved.offline_trade=batch;
   for(const [name,draft] of Object.entries(drafts))saved[`draft:${name}`]=draft;
   write(saved);
  });
 }

 function sync(refresh){
  if(sending)return sending;
  sending=Promise.resolve().then(()=>exclusive(async()=>{
   const saved=read(),batch=saved.offline_trade;
   if(!batch)return null;
   if(!scoped(batch))throw Error('OWNER_REQUIRED');
   const {payload}=batch;
   if(!batch.sealed){
    batch.sealed=true;
    batch.action=payload.sales.some(row=>row.action==='expense')?'offline_operations_v2':'offline_operations';
    write(saved);
   }
   const receipt=await api.rpc('sharikx2_owner_path_v1',{p_project:project,p_device:device,p_action:batch.action,p_payload:payload});
   if(receipt?.project_id!==project||Number(receipt.accounting_version)!==2||receipt.request_id!==payload.request_id||
      receipt.action!==batch.action||receipt.status!=='confirmed'||receipt.revision==null||
      receipt.receipts?.length!==payload.sales.length||!payload.sales.every((row,index)=>{
       const posted=receipt.receipts[index];
       return posted?.project_id===project&&posted.request_id===row.request_id&&posted.action===row.action&&posted.status==='confirmed';
      }))throw Error('INVALID_OWNER_RECEIPT');
   const fresh=await refresh();
   if(fresh.project_id!==project||fresh.revision==null||Number(fresh.revision)<Number(receipt.revision))throw Error('OFFLINE_CACHE_REQUIRED');
   const latest=read();
   if(latest.offline_trade?.payload.request_id===payload.request_id){
    delete latest.offline_trade;
    write(latest);
   }
   return fresh;
  })).finally(()=>{sending=null;});
  return sending;
 }

 return {rows,enqueue,sync,hasPending:()=>!!read().offline_trade,
  products:state=>saleProducts(state,rows()),
  accounts:state=>paymentAccounts(state,rows()),
  pendingPurchases:()=>quantities(rows(),'purchase','quantity_pieces')};
}
