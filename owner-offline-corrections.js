import {decimalProduct,decimalSum} from './decimal-sum.js';
import {ownerReturnModel,ownerReturnValues,ownerReturnPreview} from './owner-sale-return.js';
import {returnCeilingRefund} from './return-arithmetic.js';
import {roundedDecimalDisplay} from './money-display.js';
import {INVOICE_DISCOUNT,invoiceAdjustmentDraft} from './owner-invoice-adjustment.js';
import {purchaseReturnSnapshot,purchaseReturnDraft} from './purchase-return.js';

export const PURCHASE_RETURN='purchase_return';
export const SUPPLIER_COST_DISCOUNT='supplier_cost_discount';
export const correctionProtocols=Object.freeze({
 sale_return:{version:6,capability:'offline_corrections_bridge'},
 debt_action:{version:6,capability:'offline_corrections_bridge'},
 [SUPPLIER_COST_DISCOUNT]:{version:8,capability:'offline_supplier_discounts_bridge'},
 [PURCHASE_RETURN]:{version:9,capability:'offline_purchase_returns_bridge'},
 [INVOICE_DISCOUNT]:{version:19,capability:'offline_invoice_discount_bridge'}
});
const customerActions=['collect_customer','debt_action','sale_return'];
const supplierActions=[PURCHASE_RETURN,INVOICE_DISCOUNT,SUPPLIER_COST_DISCOUNT];
const invalid=()=>Error('بيانات العملية تحتاج مراجعة. افتح السجل وأنت متصل لتحديثها.');
const money=value=>/^\d+(?:\.\d{1,2})?$/.test(String(value))&&Number(value)<1e12;
const quantity=value=>/^\d+(?:\.\d{1,3})?$/.test(String(value))&&Number(value)<1e11;

export function offlineCorrectionParties(action,values){
 if(customerActions.includes(action))return [values.customer_id,values.target_id].filter(Boolean);
 if(values.supplier_id)return [values.supplier_id];
 return [];
}

export function checkCorrectionConflicts(action,values,rows){
 if(customerActions.includes(action)){
  const parties=offlineCorrectionParties(action,values);
  if(rows.some(row=>customerActions.includes(row.action)&&(
   (action==='sale_return'&&row.action==='sale_return'&&row.values.sale_id===values.sale_id)||
   (action!=='collect_customer'||row.action!=='collect_customer')&&offlineCorrectionParties(row.action,{...row.values,...row.local}).some(id=>parties.includes(id)))))
   throw Error('زامن الحركة المحفوظة لهذا الزبون أو لهذه المبيعة قبل متابعة التعديل.');
 }
 if(action===SUPPLIER_COST_DISCOUNT){
  const ids=new Set(costParts(values).map(row=>row.product_id));
  if(rows.some(row=>[...(row.values.items??[]),...(row.action===SUPPLIER_COST_DISCOUNT?costParts(row.values):[])].some(line=>ids.has(line.product_id))))
   throw Error('زامن عمليات الأصناف المختارة قبل حفظ خصم التكلفة.');
 }
 if(values.supplier_id&&rows.some(row=>row.values.supplier_id===values.supplier_id&&
   (supplierActions.includes(action)||supplierActions.includes(row.action))))
  throw Error('زامن الحركة المحفوظة لهذا المورد قبل متابعة التعديل.');
}

export function offlinePurchaseReturnEligible(purchase,invoice){
 return ['unpaid','partially_returned'].includes(purchase?.status)&&Number(purchase.paid_amount)===0&&
  Number(purchase.total)>0&&Number(purchase.total)===Number(purchase.debt_amount)&&
  Number(purchase.total)===Number(invoice?.remaining)&&purchase.items?.length>0&&!invoice.discounts?.length;
}

const costParts=values=>values.product_allocations??[{product_id:values.product_id,amount:values.amount}];
export function supplierCostProducts(history,products){
 const ids=new Set((history?.purchases??[]).filter(row=>!['draft','cancelled'].includes(row.status)).flatMap(row=>(row.items??[]).map(item=>item.product_id)));
 return products.map(row=>row.product).filter(row=>ids.has(row.id)&&row.active!==false&&Number(row.quantity_pieces)>0&&Number(row.weighted_unit_cost)>0);
}
export function supplierCostIntent(values,{state,basis,products}){
 const {history,debt}=basis,supplier=history.supplier,parts=costParts(values);
 if(supplier.id!==values.supplier_id||supplier.project_id!==state.project_id||supplier.active!==true||
    values.kind!==SUPPLIER_COST_DISCOUNT||values.partners_agreed!==true||!money(values.amount)||Number(values.amount)<=0||
    !Number.isFinite(Number(debt))||Number(values.amount)>roundedDecimalDisplay(Number(debt),2)||
    String(values.reason||'').trim().length<3||values.reason.length>500||!parts.length||
    (parts.length>1&&Number(state.supplier_multi_product_discount)!==1))throw invalid();
 const choices=new Map(supplierCostProducts(history,products).map(product=>[product.id,product])),used=new Set();
 const expected_stock=parts.map(part=>{
  const item=choices.get(part.product_id);
  if(!item||used.has(item.id)||!money(part.amount)||Number(part.amount)<=0||
     Number(part.amount)>decimalProduct(item.quantity_pieces,item.weighted_unit_cost))throw invalid();
  used.add(item.id);
  return {product_id:item.id,quantity:String(item.quantity_pieces),unit_cost:String(item.weighted_unit_cost)};
 });
 if(decimalSum(parts.map(row=>row.amount))!==Number(values.amount))throw Error('مجموع خصومات الأصناف لازم يساوي مبلغ الخصم.');
 return {...values,expected_debt:roundedDecimalDisplay(Number(debt),2).toFixed(2),expected_stock};
}
export function correctionIntent(action,values,{state,products,accounts,basis,debts}){
 const project=state.project_id;
 if(action==='sale_return'){
  const model=ownerReturnModel(basis,project,values.sale_id);
  if(values.items.some(row=>!quantity(row.quantity)))throw Error('كمية المرتجع تدعم ثلاث منازل عشرية.');
  const wire=ownerReturnValues(model,values.items,values.account_id,accounts,values.reason);
  const prices=new Map(model.items.map(row=>[row.id,row.unit_price]));
  const items=wire.items.map(row=>({quantity:row.quantity,unit_price:prices.get(row.sale_item_id)}));
  const amount=ownerReturnPreview(model,wire.items).refund,reserve=model.unpaid?0:returnCeilingRefund(items);
  return {wire,local:{customer_id:basis.customer_id,amount,reserve}};
 }
 if(action==='debt_action'){
  const customer=debts?.customers?.find(row=>row.id===values.customer_id&&row.active!==false);
  if(!customer||!money(values.amount)||Number(values.amount)<=0||Number(values.amount)>customer.calculated_debt||!String(values.reason||'').trim())throw invalid();
  if(values.kind==='transfer'){
   const target=debts.customers.find(row=>row.id===values.target_id&&row.active!==false&&row.id!==customer.id);
   if(!target||basis?.id!==values.sale_id||basis.project_id!==project||basis.customer_id!==customer.id||
      ['draft','pending','cancelled','returned','written_off'].includes(basis.status)||Number(basis.paid_amount)!==0||
      Math.abs(decimalSum([basis.total,-Number(basis.debt_amount)]))>=.005||Number(values.amount)!==Number(basis.debt_amount))throw invalid();
  }else if(values.kind!=='writeoff')throw invalid();
  return {wire:values,local:{}};
 }
 if(action===INVOICE_DISCOUNT){
  const {values:wire}=invoiceAdjustmentDraft({...basis,action,amount:values.amount,reason:values.reason});
  if(wire.purchase_id!==values.purchase_id||wire.supplier_id!==values.supplier_id||
     wire.expected_total!==values.expected_total||wire.expected_due!==values.expected_due)throw invalid();
  return {wire,local:{}};
 }
 if(action===SUPPLIER_COST_DISCOUNT)return {wire:supplierCostIntent(values,{state,basis,products:state.stock.products}),local:{}};
 const {invoice,purchase,history}=basis;
 if(purchase.project_id!==project||purchase.id!==values.purchase_id||purchase.supplier_id!==values.supplier_id||
    Number(purchase.total)!==Number(values.expected_total)||!offlinePurchaseReturnEligible(purchase,invoice))throw invalid();
 const currentProducts=new Map(products.map(({product})=>[product.id,product]));
 const snapshot=purchaseReturnSnapshot(history,project,values.supplier_id,values.purchase_id);
 const lines=new Map(values.items.map(row=>[row.purchase_item_id,row]));
 if(!lines.size||lines.size!==values.items.length||lines.size>100)throw invalid();
 const draft=purchaseReturnDraft({...snapshot,lines:snapshot.lines.map(line=>{
  const product=currentProducts.get(line.productId),selected=lines.get(line.id);
  if(selected&&(selected.product_id!==line.productId||!quantity(selected.quantity_pieces)||!product||product.active===false||
     line.unitCost<=0||Number(product.weighted_unit_cost)!==line.unitCost))throw invalid();
  return {...line,stock:product?.active===false?0:Number(product?.quantity_pieces??0)};
 })},snapshot.lines.map(line=>lines.get(line.id)?.quantity_pieces??''));
 if(draft.payload.p_items.length!==lines.size||draft.expectedTotal>Number(invoice.remaining))throw invalid();
 return {wire:{purchase_id:values.purchase_id,supplier_id:values.supplier_id,expected_total:values.expected_total,items:draft.payload.p_items},
  local:{amount:draft.expectedTotal}};
}
