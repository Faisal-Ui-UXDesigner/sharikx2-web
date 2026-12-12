import {sharedReport,REPORT_SOURCE,reportTimestamp} from './shared-report.js';
import {decimalSum} from './decimal-sum.js';
export const NATIVE_REPORT_FILTERS=Object.freeze(['الجميع','المبيعات','المصاريف','اليوميات','ديون الزبائن','ديون الموردين','صافي الربح']);
const number=value=>{if(!['string','number'].includes(typeof value)||String(value).trim()===''||!Number.isFinite(Number(value)))throw Error('بيانات التقرير غير مكتملة؛ لم تُعرض أرقام ناقصة');return Number(value);};
const rows=value=>{if(!Array.isArray(value)||value.some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw Error('مصادر التقرير غير مكتملة');return value;};
const id=row=>{if(typeof row.id!=='string'||!row.id)throw Error('معرّف حركة التقرير غير متاح');return row.id;};
const sum=(list,key)=>decimalSum(rows(list).map(row=>number(row[key])));
const sort=(a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id);
export function nativeReport(source,period,filter='الجميع'){
 if(!NATIVE_REPORT_FILTERS.includes(filter))throw Error('نوع التقرير غير صالح');
 const base=sharedReport(source,period,'الجميع'),customer=[],supplier=[],extra=[],impacts=new Map(),seen=new WeakMap(),extraIds=new Set();
 const inside=at=>at.slice(0,10)>=base.period.from&&at.slice(0,10)<=base.period.to;
 const add=(target,key,date,title,amount,settlement=false,operation=null)=>{const at=reportTimestamp(date);if(!seen.has(target))seen.set(target,new Set());const ids=seen.get(target);if(!inside(at)||ids.has(key)||amount===0)return;ids.add(key);target.push(Object.freeze({id:key,at,title,kind:target===customer?'ديون الزبائن':'ديون الموردين',amount,settlement,...(operation&&{operation:Object.freeze(operation)})}));};
 const aggregate=list=>{const values=new Map(),seen=new Set();for(const row of rows(list)){if(seen.has(id(row)))continue;seen.add(row.id);if(typeof row.reference_id!=='string'||!row.reference_id)throw Error('مرجع الدفعة غير متاح');values.set(row.reference_id,decimalSum([values.get(row.reference_id)||0,number(row.amount)]));}return values;};
 const paid=aggregate(source.sale_payments),refunds=aggregate(source.sale_refunds);
 const processedSales=new Set();
 for(const sale of rows(source.sales)){
  if(['pending','cancelled'].includes(sale.status)||processedSales.has(id(sale)))continue;processedSales.add(sale.id);
  const returned=rows(sale.returns??[]),total=decimalSum([number(sale.total),...returned.map(row=>number(row.total))]),cost=decimalSum([number(sale.cost_total),...returned.map(row=>sum(row.items,'cost_amount'))]);
  impacts.set('sale:'+sale.id,decimalSum([total,-cost]));
  for(const row of returned){impacts.set('sale_return:'+id(row),decimalSum([-number(row.total),sum(row.items,'cost_amount')]));
   if(sale.customer_id!=null){const reduction=decimalSum([number(row.total),-(refunds.get(row.id)||0)]);if(reduction<-.00001)throw Error('مبلغ رد النقد أكبر من المرتجع؛ تعذر تقرير الدين');add(customer,'return:'+row.id,row.created_at,'تخفيض دين الزبون بمرتجع',-Math.max(0,reduction),false,{kind:'sales',id:sale.id,returnId:row.id});}}
  if(sale.customer_id!=null)add(customer,'sale:'+sale.id,sale.completed_at&&sale.completed_at!=='null'?sale.completed_at:sale.created_at,'دين من مبيعة #'+String(sale.sale_number??''),Math.max(0,decimalSum([total,-(paid.get(sale.id)||0)])),false,{kind:'sales',id:sale.id});
 }
 const processedPurchases=new Set(),purchaseReturns=new Map();
 for(const purchase of rows(source.purchases)){
  if(['draft','cancelled'].includes(purchase.status)||processedPurchases.has(id(purchase)))continue;processedPurchases.add(purchase.id);
  const returned=rows(purchase.returns??[]);
  for(const row of returned)purchaseReturns.set(id(row),{kind:'purchases',id:purchase.id,returnId:row.id});
  const original=decimalSum([number(purchase.total),...returned.map(row=>number(row.total))]);
  add(supplier,'purchase:'+purchase.id,purchase.purchased_at,'دين من فاتورة شراء'+(purchase.invoice_number?' #'+purchase.invoice_number:''),Math.max(0,decimalSum([original,-sum(purchase.payments??[],'amount'),-sum(purchase.credits??[],'amount')])),false,{kind:'purchases',id:purchase.id});
 }
 const groups=[['customer_collections',customer,'تسديد دين زبون',-1,true],['supplier_discounts',supplier,'تسديد دين مورد',-1,true],['debt_purchase_returns',supplier,'تخفيض دين المورد بمرتجع',-1,false],['supplier_old_debts',supplier,'تسجيل دين مورد سابق',1,false],['writeoffs',customer,'شطب دين زبون',-1,false],['discount_reversals',supplier,'عكس خصم من دين المورد',1,false]];
 for(const [group,target,label,sign,settlement] of groups)for(const row of rows(source[group])){
  const discount=group==='supplier_discounts'&&row.payment_kind==='discount',value=number(row[group==='debt_purchase_returns'?'debt_reduction':group==='discount_reversals'?'discount_reversal':'amount']??(group==='discount_reversals'?0:undefined)),title=discount?'خصم من دين المورد':label;
  const at=row.paid_at&&row.paid_at!=='null'?row.paid_at:row.created_at,key=group+':'+id(row);
  const operation=group==='debt_purchase_returns'||group==='discount_reversals'?purchaseReturns.get(row.id):null;
  add(target,key,at,title,sign*value,settlement&&!discount,operation);
  if((group==='customer_collections'||group==='supplier_discounts'&&!discount||group==='supplier_old_debts')&&value!==0){const local=reportTimestamp(at);if(inside(local)&&!extraIds.has(key)){extraIds.add(key);extra.push({id:key,at:local,title,kind:target===customer?'ديون الزبائن':'ديون الموردين',amount:sign*value});}}
 }
 const expenseKinds=new Map(rows(source.expenses).map(row=>['expense:'+id(row),row.category==='daily_wage'?'اليوميات':'المصاريف']));
 const all=[...base.rows.map(row=>({...row,kind:expenseKinds.get(row.id)||row.kind,impact:impacts.has(row.id)?impacts.get(row.id):row.id.startsWith('expense:')||row.id.startsWith('writeoff:')?-row.amount:row.kind==='متفرقات'?row.amount:0})),...extra].sort(sort);
 const related=new Map();
 const link=(key,kind,id)=>{if(typeof id==='string'&&id)related.set(key,{kind,id});};
 for(const sale of source.sales){
  link('sale:'+sale.id,'customers',sale.customer_id);
  for(const item of sale.returns??[]){link('sale_return:'+item.id,'customers',sale.customer_id);link('return:'+item.id,'customers',sale.customer_id);}
 }
 for(const purchase of source.purchases){
  link('purchase:'+purchase.id,'suppliers',purchase.supplier_id);
  for(const item of purchase.returns??[]){for(const prefix of ['purchase_return:','debt_purchase_returns:','discount_reversals:'])link(prefix+item.id,'suppliers',purchase.supplier_id);}
 }
 for(const [group,kind,field] of [['customer_collections','customers','customer_id'],['writeoffs','customers','customer_id'],['supplier_discounts','suppliers','supplier_id'],['supplier_old_debts','suppliers','supplier_id']]){
  for(const item of source[group])link(group+':'+item.id,kind,item[field]);
 }
 const selected=filter==='ديون الزبائن'?customer.sort(sort):filter==='ديون الموردين'?supplier.sort(sort):all.filter(row=>{
  if(filter==='الجميع')return true;
  if(filter==='صافي الربح')return ['المبيعات','المصاريف','اليوميات','متفرقات'].includes(row.kind);
  return row.kind===filter;
 });
 const debtRows=filter==='ديون الزبائن'?customer:supplier;
 const newDebt=decimalSum(debtRows.filter(row=>/^(sale:|purchase:|supplier_old_debts:)/.test(row.id)).map(row=>row.amount));
 const settled=decimalSum(debtRows.filter(row=>row.settlement).map(row=>-row.amount)),change=decimalSum(debtRows.map(row=>row.amount));
 const summary={...base.summary,customerDebt:decimalSum(customer.filter(row=>row.id.startsWith('sale:')).map(row=>row.amount))};
 return Object.freeze({...base,filter,summary:Object.freeze(summary),rows:Object.freeze(selected.map(row=>Object.freeze(related.has(row.id)?{...row,ledger:Object.freeze(related.get(row.id))}:row))),debt:Object.freeze({newDebt,settled,adjustments:decimalSum([change,-newDebt,settled]),change})});
}
export async function loadNativeReportSource(api,projectId){
 if(typeof projectId!=='string'||!projectId.trim())throw Error('المشروع غير صالح');
 const extra=[['sale_payments','account_movements','id,reference_id,amount',{reference_type:'eq.sale',movement_type:'eq.sale',direction:'eq.in'}],['sale_refunds','account_movements','id,reference_id,amount',{reference_type:'eq.sale_return',movement_type:'eq.sale_refund',direction:'eq.out'}],['customer_collections','customer_payments','id,customer_id,amount,paid_at,created_at',{}],['debt_purchase_returns','purchase_returns','id,total,debt_reduction,created_at',{}],['supplier_old_debts','supplier_old_debts','id,supplier_id,amount,description,created_at',{}]];
 const requests=[...REPORT_SOURCE.map(([key,table,select])=>[key,table,key==='supplier_discounts'?'id,supplier_id,amount,paid_at,payment_kind':select,{}]),...extra];
 return Object.fromEntries(await Promise.all(requests.map(async([key,table,select,where])=>[key,await api.allRows(table,projectId,select,where)])));
}

export async function loadNativeReport(api,projectId,period,filter){
 return nativeReport(await loadNativeReportSource(api,projectId),period,filter);
}
