import {returnItems,returnTotals,unpaidCreditSale,canReturnSale,stepReturnQuantity} from './return.js';
import {returnNumber,returnNetTotals} from './return-arithmetic.js';
import {decimalSum} from './decimal-sum.js';

const returnRejections={
 INVALID_RETURN_QUANTITY:'الكمية تتجاوز المتاح للإرجاع. حدّث تفاصيل المبيعة وراجع الكمية.',
 SALE_NOT_FOUND:'المبيعة لم تعد متاحة للإرجاع. حدّث السجل.',
 INVALID_PAYMENT_ACCOUNT:'اختر حسابًا متاحًا لرد المبلغ.',
 INSUFFICIENT_ACCOUNT_BALANCE:'رصيد الحساب لا يكفي لرد المبلغ. اختر حسابًا آخر.',
 REVISION_CHANGED:'تغيّرت بيانات المحل. حدّث المبيعة وراجع المرتجع.',
 RETURN_EXCEEDS_REMAINING_SALE:'قيمة المرتجع تتجاوز القيمة المتبقية للمبيعة.',
 RETURN_ROUNDING_REVIEW_REQUIRED:'راجع كمية المرتجع. تقريب المبلغ يتجاوز الرصيد المتبقي من الصنف.',
 RETURN_DISCOUNT_REVIEW_REQUIRED:'تحديث الخادم مطلوب لإرجاع مبيعة عليها خصم.'
};
export function ownerReturnRejection(error){
 if(error?.status!==400||typeof error.message!=='string')return null;
 const code=error.message.split(':',1)[0];
 return Object.hasOwn(returnRejections,code)?returnRejections[code]:null;
}

export function ownerReturnQuantity(raw){
 const value=String(raw).trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace('٫','.');
 if(!value)return 0;
 if(!/^\d+(?:\.\d{1,3})?$/.test(value)||Number(value)>=1e11)throw Error('أدخل كمية صحيحة حتى 3 منازل عشرية');
 return returnNumber(value);
}

// Keep old recorded quantities intact. Only offer quantities the current input can submit.
function selectableQuantity(max){
 if(max<.001)return 0;
 const [whole,fraction='']=String(max).split('.');
 return Number(whole+'.'+fraction.slice(0,3));
}

// The owner bridge has its own request journal. Reuse return arithmetic and
// native unpaid-credit rules, without invoking the legacy mutation wrapper.
export function ownerReturnModel(sale,projectId,saleId){
 if(!sale||sale.project_id!==projectId||sale.id!==saleId||!canReturnSale(sale)||sale.status==='written_off')throw Error('هذه المبيعة غير متاحة للإرجاع');
 for(const item of sale.items||[])if(item.project_id!==undefined&&item.project_id!==projectId||item.sale_id!==undefined&&item.sale_id!==saleId)throw Error('أصناف المبيعة غير متطابقة');
 for(const entry of sale.returns||[]){
  if(entry.project_id!==undefined&&entry.project_id!==projectId||entry.sale_id!==undefined&&entry.sale_id!==saleId)throw Error('المرتجعات لا تخص المبيعة');
 }
 // Missing paid/debt values must not silently classify a sale as paid.
 returnNumber(sale.paid_amount);returnNumber(sale.debt_amount);
 return {saleId:sale.id,total:returnNumber(sale.total),unpaid:unpaidCreditSale(sale),sale,items:returnItems(sale).map(item=>({...item,selectable:selectableQuantity(item.max),name:item.product_name||item.name||'صنف'}))};
}
export function ownerReturnValues(model,selection,accountId,accounts,reason=''){
 const known=new Map(model.items.map(item=>[item.id,item])),seen=new Set();
 const items=selection.map(row=>{
  const item=known.get(row.sale_item_id),quantity=ownerReturnQuantity(row.quantity);
  if(!item||seen.has(item.id)||quantity<=0||quantity>item.max)throw Error('الكمية أكثر من المتاح للإرجاع');
  seen.add(item.id);return {sale_item_id:item.id,quantity};
 });
 if(!items.length)throw Error('اكتب كمية صنف واحد على الأقل');
 if(!model.unpaid&&!accounts.some(account=>account.id===accountId&&account.active!==false))throw Error('اختر حساب رد المبلغ');
 return {sale_id:model.saleId,items,account_id:model.unpaid?'':accountId,reason:String(reason).trim()};
}
export const ownerReturnPreview=(model,selection)=>returnNetTotals(model.sale,model.items,selection);
export function ownerReturnEffect(model,selection){
 const totals=ownerReturnPreview(model,selection);
 const debtReduction=Math.min(totals.refund,returnNumber(model.sale.debt_amount));
 return {...totals,debtReduction,cashRefund:decimalSum([totals.refund,-debtReduction])};
}
export {returnTotals as ownerReturnTotals,stepReturnQuantity as ownerReturnStep};
