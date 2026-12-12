import {decimalSum} from './decimal-sum.js';
import {ownerSaleSubtotal,ownerSaleTotal,ownerSalePayment,ownerExpenseSettlement,expenseCashAmount} from './owner-path-money.js';
import {normalizeDebtSnapshot} from './debt-model.js';
import {correctionProtocols,correctionIntent,checkCorrectionConflicts,offlineCorrectionParties,PURCHASE_RETURN} from './owner-offline-corrections.js';
import {INVOICE_DISCOUNT,invoiceAdjustmentMessage,verifyInvoiceAdjustment} from './owner-invoice-adjustment.js';
import {purchaseAmountExceeds} from './purchase-arithmetic.js';
import {offlinePartnerProtocols,offlinePartnerIntent,OFFLINE_SHARES,offlineSharesProtocol,offlineSharesIntent} from './owner-offline-partners.js';
import {catalogProtocols,catalogIntent,projectOfflineCatalog,offlinePurchaseProducts} from './owner-offline-catalog.js';
import {ownerPurchaseAccounts,ownerPurchasePlan,ownerPurchaseSettlementSupported} from './owner-purchase.js';
import {monthlyPlan} from './monthly-plan.js';
import {readOwnerJournal,writeOwnerJournal} from './owner-path-storage.js';

const labels={sale:'مبيعة',purchase:'فاتورة شراء',expense:'مصروف',collect_customer:'تحصيل دفعة من زبون',supplier_payment:'دفعة للمورد',sale_return:'مرتجع مبيعة',debt_action:'شطب أو نقل دين',purchase_return:'مرتجع شراء',supplier_invoice_discount:'خصم فاتورة شراء',supplier_cost_discount:'خصم تكلفة البضاعة',account_transfer:'تحويل بين الحسابات',account_rename:'تعديل اسم حساب'};
export const offlineTradePendingMessage='زامن العمليات المحفوظة أولاً قبل تسجيل عملية جديدة عبر الخادم.';
const positive=value=>Number.isFinite(Number(value))&&Number(value)>0;
const confirmedStock=row=>row.confirmation!=null||row.purchased===true;
const isCurrentAccount=(row,id)=>row.id===id&&row.active!==false;
const debtPayment={collect_customer:{kind:'customers',key:'customer_id'},supplier_payment:{kind:'suppliers',key:'supplier_id'}};
const accountProtocols={account_transfer:{version:5,capability:'offline_transfers_bridge'},account_rename:{version:18,capability:'offline_account_names_bridge'}};
const protocolFor=action=>action===OFFLINE_SHARES?offlineSharesProtocol:accountProtocols[action]??correctionProtocols[action]??offlinePartnerProtocols[action]??catalogProtocols[action];
const outgoing=(action,values)=>action==='account_transfer'?[{account_id:values.from_account_id,amount:values.amount}]:action==='purchase'?values.payments:action==='supplier_payment'?values.sources:action==='expense'?expenseOutgoing(values):[];
function expenseOutgoing(values){
 const amount=expenseCashAmount(values);
 return Number(amount)>0?[{account_id:values.account_id,amount}]:[];
}
export const offlinePaymentAmount=(action,values)=>action==='supplier_payment'?decimalSum(values.sources.map(source=>source.amount)):values.amount;


export const offlineTradeLabel=action=>labels[action]??protocolFor(action)?.label;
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

const reservedPayments=(action,values,local)=>positive(local?.reserve)?[{account_id:values.account_id,amount:local.reserve}]:outgoing(action,values);

function reservedBalances(rows){
 const totals=new Map();
 for(const {action,values,local} of rows){
  const payments=reservedPayments(action,values,local);
  for(const {account_id,amount} of payments)totals.set(account_id,decimalSum([totals.get(account_id)||0,amount]));
 }
 return totals;
}

function saleProducts(state,rows){
 const reserved=quantities(rows,'sale','quantity');
 const archived=new Set(rows.filter(row=>row.action==='product_archive').map(row=>row.values.product_id));
 for(const [id,quantity] of quantities(rows,PURCHASE_RETURN,'quantity_pieces'))reserved.set(id,decimalSum([reserved.get(id)||0,quantity]));
 return (state.stock?.products||[]).filter(row=>!archived.has(row.product.id)).map(row=>{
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
 const total=ownerSaleTotal(ownerSaleSubtotal(values.items),values.discount);
 if(!positive(total))throw Error('مجموع المبيعة يجب أن يكون أكبر من صفر.');
 if(values.payments){
  if(Number(state.payment_composition_bridge)!==1)throw Error('الدفع المقسّم يحتاج تحديث خدمة المشروع.');
  ownerSalePayment(total,values.payments,values.customer_id,state.money?.accounts||[]);
 }else if(values.as_debt&&!values.customer_id)throw Error('اختر الزبون للمبيعة على الحساب.');
 if(values.customer_id&&!state.operating_customers?.some(customer=>customer.id===values.customer_id&&customer.active!==false))throw Error('بيانات هذا الزبون غير متاحة دون اتصال.');
 const idsToCheck=values.payments?.map(row=>row.account_id)??(values.as_debt?[]:[values.account_id]);
 if(idsToCheck.some(id=>!state.money?.accounts?.some(row=>isCurrentAccount(row,id))))throw Error('حساب الدفع غير متاح.');
}

function checkOutgoing(state,rows,values,action,local){
 const accounts=paymentAccounts(state,rows);
 const payments=reservedPayments(action,values,local),seen=new Set();
 for(const payment of payments){
  if(seen.has(payment.account_id))throw Error('راجع حسابات الدفع. الحساب مكرر.');
  seen.add(payment.account_id);
  const account=accounts.find(row=>isCurrentAccount(row,payment.account_id));
  const balance=account?.balance??(account?decimalSum([account.opening_balance,account.movement_net]):0);
  if(!account||!positive(payment.amount)||Number(payment.amount)>Number(balance))throw Error('المبلغ أكبر من الرصيد المتاح بعد العمليات المعلّقة.');
 }
}

function checkDebtPayment(state,rows,values,action,snapshot){
 const {key,kind}=debtPayment[action],id=values[key];
 const contact=normalizeDebtSnapshot(snapshot,kind).rows.find(row=>row.id===id&&row.active!==false);
 if(!contact)throw Error('افتح حساب هذا الشخص وأنت متصل لتحديث بياناته قبل تسجيل الدفعة.');
 if(rows.some(row=>row.action===action&&row.values[key]===id))throw Error('في دفعة محفوظة لهذا الشخص. زامنها قبل تسجيل دفعة ثانية.');
 const amount=offlinePaymentAmount(action,values);
 if(!positive(amount)||contact.calculated_debt<=.009||purchaseAmountExceeds(amount,contact.calculated_debt))
  throw Error('راجع مبلغ الدفعة. لازم يكون أكبر من صفر ولا يتجاوز الدين المؤكد.');
 if(action==='collect_customer'&&!state.money?.accounts?.some(row=>isCurrentAccount(row,values.account_id)))
  throw Error('حساب الاستلام غير متاح.');
}

function anchorOf(state,actor){
 return {revision:state.revision,generation:state.offline_generation,source_token:state.source_token,actor_id:actor};
}

export function offlineTradeError(error){
 const raw=String(error?.message||error);
 if(/AMOUNT_EXCEEDS_(SUPPLIER_|CUSTOMER_)?DEBT|NO_OUTSTANDING_(SUPPLIER_|CUSTOMER_)?DEBT/.test(raw))
  return 'الدين المتبقي أقل من الدفعة أو مسدّد. راجع كشف الحساب قبل إعادة المحاولة.';
 if(/INVALID_SUPPLIER|INVALID_CUSTOMER|INVALID_PAYMENT_ACCOUNT|INVALID_PAYMENT_SOURCE/.test(raw))
  return 'الزبون أو المورد أو حساب الدفع غير متاح. راجع بيانات الدفعة المحفوظة.';
 if(/PRODUCT_METADATA_CHANGED|PRODUCT_NOT_AVAILABLE/.test(raw))return 'تغيّرت بيانات الصنف أو لم يعد متاحًا. العملية محفوظة للمراجعة.';
 if(/PRODUCT_HAS_STOCK/.test(raw))return 'ظهر رصيد لهذا الصنف على الخادم. الأرشفة محفوظة للمراجعة.';
 if(/DUPLICATE_BARCODE|sharikx2_products.*barcode/.test(raw))return 'الباركود مسجل لصنف آخر على الخادم. الإضافة محفوظة للمراجعة.';
 if(/OFFLINE_SHARES_CHANGED/.test(raw))return 'تغيّرت نسب الربح أو قائمة الشركاء. الاتفاق محفوظ للمراجعة.';
 if(/OFFLINE_(PARTNER_(CAPITAL|LOAN|DEBT)|APPROVED_PROFIT|EXIT_BALANCE)_CHANGED/.test(raw))return 'تغيّر رصيد الشريك. الحركة محفوظة للمراجعة قبل المزامنة.';
 if(/OFFLINE_ACCOUNT_NAME_CHANGED|ACCOUNT_NAME_ALREADY_EXISTS|INVALID_ACCOUNT_NAME/.test(raw))return 'تغيّر اسم الحساب أو صار الاسم مستخدمًا. التعديل محفوظ للمراجعة.';
 if(/OFFLINE_SUPPLIER_DISCOUNT_(CHANGED|CHECKPOINT)/.test(raw))
  return 'تغيّر دين المورد أو تكلفة الأصناف. خصم التكلفة محفوظ للمراجعة ولم يُعتمد.';
 if(/OFFLINE_CONTEXT_CHANGED|REQUEST_CHANGED/.test(raw))return 'تغيّرت بيانات المحل أثناء الانقطاع. العمليات محفوظة محليًا وتحتاج مراجعة قبل المزامنة.';
 if(/DEVICE_CONTROL_CHANGED|DEVICE_NOT_ACTIVE|DEVICE_CONTROL_REQUIRED|OWNER_REQUIRED/.test(raw))return 'تغيّر التحكم بالمحل أو حساب المالك. العمليات ما زالت محفوظة على هذا المتصفح.';
 if(/INSUFFICIENT|FREE_MONTHLY_SALE_LIMIT/.test(raw))return 'رفض الخادم المزامنة بسبب الرصيد أو المخزون أو حد المبيعات. العمليات ما زالت محفوظة للمراجعة.';
 return invoiceAdjustmentMessage(error)||'تعذّرت المزامنة. العمليات محفوظة على هذا المتصفح ويمكن إعادة المحاولة.';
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

 function review(){
  const batch=read().offline_trade;
  return scoped(batch)?batch.review||'':'';
 }

 function rows(){
  const batch=read().offline_trade;
  return scoped(batch)?batch.payload.sales:[];
 }

 function cacheDebts(state,snapshot){
  const actor=ownerSessionActor(api);
  if(!actor||state?.project_id!==project||state.offline_actor_id!==actor||state.opening_locked!==true||Number(state.offline_operations_bridge)!==1)return;
  const saved=read();
  const summary={};
  for(const kind of ['customers','suppliers']){
   const model=normalizeDebtSnapshot(snapshot,kind);
   summary[kind]=model.rows.map(row=>({
    id:row.id,name:row.name,phone:row.phone,active:row.active,created_at:row.created_at,
    calculated_debt:row.calculated_debt,available_supplier_credit:row.available_supplier_credit
   }));
   summary[kind==='customers'?'customer_debt':'supplier_debt']=model.total;
  }
  saved.offline_debts={device,anchor:anchorOf(state,actor),snapshot:summary};
  write(saved);
 }

 function cachedDebts(){
  const entry=read().offline_debts,actor=ownerSessionActor(api);
  return actor&&entry?.device===device&&entry.anchor.actor_id===actor?entry.snapshot:null;
 }

 function pendingDebt(kind,id){
  return rows().filter(row=>{
   const payment=debtPayment[row.action];
   if(payment)return payment.kind===kind&&row.values[payment.key]===id;
   if(!correctionProtocols[row.action])return false;
   const supplier=!!row.values.supplier_id;
   return kind===(supplier?'suppliers':'customers')&&offlineCorrectionParties(row.action,{...row.values,...row.local}).includes(id);
  });
 }

 function cacheDetail(state,kind,id,data){
  const actor=ownerSessionActor(api);
  if(!actor||state?.project_id!==project||state.offline_actor_id!==actor||Number(state.offline_operations_bridge)!==1||!data)return;
  const saved=read(),anchor=anchorOf(state,actor);
  const list=(saved.offline_details||[]).filter(row=>row.device===device&&row.anchor.actor_id===actor&&(row.kind!==kind||row.id!==id));
  saved.offline_details=[...list.slice(-11),{device,anchor,kind,id,data}];
  write(saved);
 }
 function details(state,kind,{allowStale=false}={}){
  const actor=ownerSessionActor(api);
  if(!actor||!state)return [];
  const anchor=anchorOf(state,actor);
  return (read().offline_details||[]).filter(row=>row.kind===kind&&row.device===device&&row.anchor.actor_id===actor&&row.anchor.generation===anchor.generation&&(allowStale||Object.entries(anchor).every(([key,value])=>row.anchor[key]===value)));
 }

 function enqueue(state,action,values,drafts={},basis){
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
   if(!offlineTradeLabel(action))throw Error('هذه العملية تحتاج اتصالًا بالخادم.');
   const anchor=anchorOf(state,actor);
   const batch=saved.offline_trade??{device,payload:{...anchor,request_id:crypto.randomUUID(),sales:[]}};
   if(!scoped(batch)||batch.sealed||Object.entries(anchor).some(([name,value])=>value!==batch.payload[name]))throw Error(offlineTradePendingMessage);
   if(action==='sale'&&JSON.stringify(saved['draft:cart']?.items)!==JSON.stringify(values.items))
    throw Error('تغيّرت مسودة المبيعة. افتح السلة وراجعها.');
   if(action==='purchase'&&(!saved['draft:purchase']?.items?.length||
      JSON.stringify(saved['draft:purchase'].items)!==JSON.stringify(values.items)))
    throw Error('تغيّرت مسودة فاتورة الشراء. افتح الفاتورة وراجعها.');
   const entries=batch.payload.sales;
   if(entries.some(row=>row.action===OFFLINE_SHARES))throw Error('زامن اتفاق نسب الربح المحفوظ قبل تسجيل عمليات جديدة.');
   const protocol=protocolFor(action);
   if(protocol&&Number(state[protocol.capability])!==1)throw Error('هذه الحركة تحتاج اتصالًا بالخادم.');
   if(entries.length&&(action===INVOICE_DISCOUNT||entries.some(row=>row.action===INVOICE_DISCOUNT)))
    throw Error('زامن العمليات المحفوظة قبل إضافة خصم الفاتورة؛ يُرسل الخصم وحده.');
   let local;
   if(catalogProtocols[action]){
    values=catalogIntent(action,values,(state.stock?.products||[]).map(row=>row.product),entries,saved['draft:inventory_product']?.values);
   }
   if(action==='purchase'){
    values=ownerPurchasePlan({draft:values,projectId:project,products:offlinePurchaseProducts(state.stock?.products||[],entries),
     suppliers:state.operating_suppliers??(state.debts||[]).filter(row=>row.confirmed&&row.kind==='supplier'),
     accounts:ownerPurchaseAccounts(paymentAccounts(state,entries),project),settlementSupported:ownerPurchaseSettlementSupported(state)});
   }
   if(action==='expense'){
    const {fields}=ownerExpenseSettlement(values.amount,state);
    values={...values,...fields};
    if(!fields.fraction_settlement_version)delete values.fraction_settlement_version;
    if(!state.money?.accounts?.some(row=>isCurrentAccount(row,values.account_id)))throw Error('حساب الدفع غير متاح.');
   }
   if(action===OFFLINE_SHARES){
    values=offlineSharesIntent(state,values.shares);
    local={protocolVersion:Number(state.offline_account_names_bridge)===1?18:protocol.version};
   }
   if(accountProtocols[action]){
    if(storage.getItem(`sharikx2-pending-transfer:${project}`)!==null)throw Error('تحقق من التحويل السابق قبل حفظ حركة جديدة.');
    const accounts=state.money?.accounts||[];
    if(action==='account_transfer'){
     if(values.from_account_id===values.to_account_id||!accounts.some(row=>isCurrentAccount(row,values.to_account_id))||
        !/^\d+(?:\.\d{1,2})?$/.test(String(values.amount))||Number(values.amount)>=1e12)
      throw Error('راجع الحساب المستلِم ومبلغ التحويل.');
    }else{
     const account=accounts.find(row=>isCurrentAccount(row,values.account_id)),name=String(values.name??'').trim();
     if(!account||account.name!==values.expected_name)throw Error('اسم الحساب تغيّر. حدّث القائمة وراجع الاسم.');
     if(!name||[...name].length>60||name===account.name)throw Error('اكتب اسمًا مختلفًا من 1 إلى 60 حرفًا.');
     const renames=entries.filter(row=>row.action==='account_rename');
     if(renames.some(row=>row.values.account_id===account.id))throw Error('في تعديل محفوظ لهذا الحساب بانتظار المزامنة.');
     const otherNames=[...accounts.filter(row=>row.id!==account.id&&row.active!==false).map(row=>row.name),...renames.map(row=>row.values.name)];
     if(otherNames.some(other=>String(other).toLowerCase()===name.toLowerCase()))throw Error('اسم الحساب مستخدم مسبقًا.');
     values={account_id:account.id,expected_name:account.name,name};
    }
   }
   if(offlinePartnerProtocols[action]){
    const intent=offlinePartnerIntent(state,entries,action,values);
    values=intent.wire;
    local={...intent.local,protocolVersion:Number(state.offline_account_names_bridge)===1?18:protocol.version};
   }
   if(correctionProtocols[action]){
    const cached=saved.offline_debts;
    const debts=cached?.device===device&&Object.entries(anchor).every(([key,value])=>cached.anchor[key]===value)?cached.snapshot:null;
    const intent=correctionIntent(action,values,{state,basis,products:saleProducts(state,entries),accounts:paymentAccounts(state,entries),debts});
    values=intent.wire;local=intent.local;
   }
   checkCorrectionConflicts(action,{...values,...local},entries);
   if(entries.length>=100)throw Error('وصلت الحد الأقصى للعمليات المحفوظة. زامنها أولاً.');
   if(debtPayment[action]){
    const capability=action==='collect_customer'?'collection_bridge':'supplier_payment_bridge';
    const cached=saved.offline_debts;
    if(Number(state[capability])!==1||!cached||cached.device!==device||
       Object.entries(anchor).some(([name,value])=>value!==cached.anchor[name]))
     throw Error('اتصل بالإنترنت وافتح حساب الزبون أو المورد لتحديث الدين قبل حفظ الدفعة.');
    checkDebtPayment(state,entries,values,action,cached.snapshot);
   }
   if(action==='sale')checkSale(state,entries,values);
   else checkOutgoing(state,entries,values,action,local);
   entries.push({request_id:crypto.randomUUID(),action,values:structuredClone(values),...local&&{local},recorded_at:new Date().toISOString()});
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
    const version=Math.max(1,...payload.sales.map(row=>row.local?.protocolVersion??protocolFor(row.action)?.version??(row.action==='expense'?2:1)));
    batch.action=version===1?'offline_operations':`offline_operations_v${version}`;
    write(saved);
   }
   let receipt;
   try{
    receipt=await api.rpc('sharikx2_owner_path_v1',{p_project:project,p_device:device,p_action:batch.action,p_payload:{...payload,sales:payload.sales.map(({local,...row})=>row)}});
   }catch(error){
    if(error?.status===400&&payload.sales.some(row=>debtPayment[row.action]||protocolFor(row.action))){
     const latest=read();
     if(latest.offline_trade?.payload.request_id===payload.request_id){
      latest.offline_trade.review=offlineTradeError(error);
      write(latest);
     }
    }
    throw error;
   }
   if(receipt?.project_id!==project||Number(receipt.accounting_version)!==2||receipt.request_id!==payload.request_id||
      receipt.action!==batch.action||receipt.status!=='confirmed'||receipt.revision==null||
      receipt.receipts?.length!==payload.sales.length||!payload.sales.every((row,index)=>{
       const posted=receipt.receipts[index];
       return posted?.project_id===project&&posted.request_id===row.request_id&&posted.action===row.action&&posted.status==='confirmed'&&
      (!row.values.product_id||!catalogProtocols[row.action]||posted.id===row.values.product_id)&&
      (row.action!==PURCHASE_RETURN||(Number(posted.return_total)===row.local.amount&&Number(posted.debt_reduction)===row.local.amount&&
       Number(posted.credit_added)===0&&Number(posted.discount_reversal)===0));
      }))throw Error('INVALID_OWNER_RECEIPT');
   if(payload.sales[0].action===INVOICE_DISCOUNT)verifyInvoiceAdjustment({action:INVOICE_DISCOUNT,payload:{values:payload.sales[0].values}},receipt.receipts[0]);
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

 return {rows,review,enqueue,sync,cacheDebts,cachedDebts,pendingDebt,cacheDetail,details,hasPending:()=>!!read().offline_trade,
  catalog:products=>projectOfflineCatalog(products,rows()),
  products:state=>saleProducts(state,rows()),
  purchaseProducts:state=>offlinePurchaseProducts(state.stock?.products||[],rows()),
  accounts:state=>paymentAccounts(state,rows()),
  pendingPurchases:()=>quantities(rows(),'purchase','quantity_pieces'),
  pendingPurchaseReturns:()=>quantities(rows(),PURCHASE_RETURN,'quantity_pieces')};
}
