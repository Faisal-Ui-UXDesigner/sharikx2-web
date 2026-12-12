import {number} from './owner-path-store.js';
import {purchaseLineTotal,purchaseRoundedTotal,purchaseRemaining,purchaseAmountExceeds} from './purchase-arithmetic.js';
import {decimalSum} from './decimal-sum.js';

const invalid=()=>Error('تعذر قراءة بيانات فاتورة الشراء؛ أعد تحميل المحل');
function scopedRows(rows,projectId,idOf=row=>row.id){
 if(!Array.isArray(rows))throw invalid();const seen=new Set();
 for(const row of rows){const id=row&&idOf(row);if(!id||seen.has(id)||row.project_id!==undefined&&row.project_id!==projectId)throw invalid();seen.add(id);}
 return rows;
}
function amount(value){if(!['number','string'].includes(typeof value)||String(value).trim()===''||!Number.isFinite(Number(value)))throw invalid();return value;}
/** Prefer the confirmed balance when the owner snapshot includes it. */
export function ownerPurchaseAccounts(rows,projectId){
 return scopedRows(rows,projectId).map(row=>({
  ...row,
  balance:row.balance==null?decimalSum([amount(row.opening_balance),amount(row.movement_net)]):Number(amount(row.balance))
 }));
}
export function prefillOwnerPurchaseDraft(draft,productId){
 const entry=draft.entry??{product_id:draft.product_id||'',quantity:draft.quantity??'',unit_cost:draft.unit_cost??''};
 const unfinished=[entry.quantity,entry.unit_cost].some(value=>String(value??'').trim()!=='');
 return {...draft,version:2,step:0,entry:unfinished?entry:{product_id:productId,quantity:'',unit_cost:''}};
}
export function ownerPurchaseSettlementSupported(state){
 const version=state?.fraction_settlement_bridge;
 return (version===1||version==='1')&&Array.isArray(state.fraction_settlement_actions)&&state.fraction_settlement_actions.includes('purchase');
}
export function ownerPurchaseBreakdown(items,settlementSupported){
 const gross=purchaseRoundedTotal(items.map(item=>({quantity:item.quantity_pieces,cost:item.unit_cost})));
 const total=settlementSupported?Math.floor(gross):gross;
 return {gross,total,discount:purchaseRemaining(gross,total)};
}
export function ownerPurchaseAmounts(draft,settlementSupported=false){
 if(Array.isArray(draft.items)){
  const {total}=ownerPurchaseBreakdown(draft.items,settlementSupported),paid=decimalSum((draft.payments||[]).map(row=>row.amount));
  if(purchaseAmountExceeds(paid,total))throw Error('المبلغ المدفوع أكبر من قيمة الفاتورة');
  return {total,paid,debt:purchaseRemaining(total,paid)};
 }
 const parse=(value,scale,cap,label)=>{try{return number(value,scale,cap);}catch{throw Error(`راجع ${label}؛ الحد ${scale} منازل عشرية`);}};
 const quantity=parse(draft.quantity,3,'100000000000','الكمية'),cost=parse(draft.unit_cost,4,'10000000000','تكلفة الوحدة'),paid=parse(draft.paid||'0',2,'1000000000000','المبلغ المدفوع');
 if(Number(quantity)<=0)throw Error('اكتب كمية أكبر من صفر');
 const total=purchaseLineTotal(quantity,cost);
 if(purchaseAmountExceeds(paid,total))throw Error('المبلغ المدفوع أكبر من قيمة الفاتورة');
 return {quantity,cost,paid,total,debt:purchaseRemaining(total,paid)};
}
export function ownerPurchaseLine(entry,products,projectId){
 scopedRows(products,projectId,row=>row.product?.id);
 const row=products.find(item=>item.product.id===entry.product_id);
 if(!row||row.product.active===false||row.product.project_id!==undefined&&row.product.project_id!==projectId)throw Error('اختر صنفًا متاحًا');
 if(typeof row.source_token!=='string'||!row.source_token)throw invalid();
 const {quantity,cost}=ownerPurchaseAmounts({...entry,paid:'0'});
 return {product_id:row.product.id,quantity_pieces:quantity,unit_cost:cost,source_token:row.source_token};
}
/** Multiple distinct products use the existing items[] contract and request journal. */
export function ownerPurchasePlan({draft,products,suppliers,accounts,projectId,settlementSupported=false}){
 scopedRows(products,projectId,row=>row.product?.id);scopedRows(suppliers,projectId);scopedRows(accounts,projectId);
 const savedItems=Array.isArray(draft.items)?draft.items:[ownerPurchaseLine(draft,products,projectId)];
 if(!savedItems.length)throw Error('أضف صنفًا واحدًا على الأقل');
 const ids=new Set(),items=savedItems.map(item=>{
   if(ids.has(item.product_id))throw Error('الصنف مضاف؛ عدّل كميته وسعره من الفاتورة');ids.add(item.product_id);
   const line=ownerPurchaseLine({product_id:item.product_id,quantity:item.quantity_pieces,unit_cost:item.unit_cost},products,projectId);
   if(item.source_token!==line.source_token)throw Error('تغيّر رصيد صنف في الفاتورة؛ راجعه قبل الحفظ');return {...line,source_token:item.source_token};
 });
 const {gross}=ownerPurchaseBreakdown(items,settlementSupported);
 if(!settlementSupported&&!Number.isInteger(gross))throw Error('تسوية الكسور تحتاج تحديث الخادم أولًا؛ لم يتم تسجيل الفاتورة');
 const legacyPaid=Array.isArray(draft.items)?'0':number(draft.paid||'0',2,'1000000000000');
 const paymentRows=Array.isArray(draft.items)?draft.payments||[]:Number(legacyPaid)>0?[{account_id:draft.account_id,amount:legacyPaid}]:[];
 const seen=new Set(),payments=paymentRows.map(row=>{
   if(seen.has(row.account_id))throw Error('حساب الدفع مكرر');seen.add(row.account_id);
   const account=accounts.find(account=>account.id===row.account_id&&account.active!==false),paid=number(row.amount,2,'1000000000000');
   if(!account||Number(paid)<=0)throw Error('راجع حسابات الدفع');
   if(!Number.isInteger(Number(paid)))throw Error('أدخل مبلغًا صحيحًا لكل حساب');
   if(Number(amount(account.balance))<0||purchaseAmountExceeds(paid,account.balance))throw Error('المبلغ المدفوع أكبر من الرصيد المتاح');
   return {account_id:row.account_id,amount:paid};
 });
 const amounts=ownerPurchaseAmounts({items,payments},settlementSupported),supplier=draft.supplier_id||'';
 if(supplier&&!suppliers.some(row=>row.id===supplier&&row.active!==false))throw Error('اختر موردًا متاحًا');
 if(amounts.debt>0&&!supplier)throw Error('اختر المورد لتسجيل الباقي عليه');
 const values={items,payments,supplier_id:supplier};
 // The owner RPC applies the settlement to inventory cost and records its audit.
 return settlementSupported?{...values,fraction_settlement_version:1}:values;
}
