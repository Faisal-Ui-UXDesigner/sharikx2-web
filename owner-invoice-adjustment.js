import {setupNumber} from './owner-partner-setup.js';
import {decimalSum} from './decimal-sum.js';
import {purchaseReturnDraft,purchaseReturnSnapshot} from './purchase-return.js';

export const INVOICE_DISCOUNT='supplier_invoice_discount';
export const INVOICE_RETURN='purchase_return_online';
export const isInvoiceAdjustment=action=>action===INVOICE_DISCOUNT||action===INVOICE_RETURN;
export const invoiceAdjustable=status=>!['draft','cancelled','returned'].includes(status);

export function invoiceAdjustmentDraft({history,invoice,purchase,projectId,supplierId,action,amount,reason,quantities}){
 if(!isInvoiceAdjustment(action)||!purchase?.id||history.supplier?.id!==supplierId||
  history.supplier.project_id!==projectId||history.supplier.active!==true||
  purchase.project_id!==projectId||purchase.supplier_id!==supplierId||!invoiceAdjustable(purchase.status))throw Error('الفاتورة غير متاحة لهذا الإجراء');
 const due=setupNumber(invoice.remaining,2);
 const base={purchase_id:purchase.id,supplier_id:supplierId,expected_total:setupNumber(purchase.total,2),expected_due:due};
 if(action===INVOICE_DISCOUNT){
  const discount=setupNumber(amount,2),note=String(reason??'').trim();
  if(Number(discount)<=0||Number(discount)>Number(due))throw Error('أدخل خصمًا موجبًا لا يتجاوز متبقي الفاتورة');
  if(note.length<3||note.length>500)throw Error('اكتب سبب الخصم من 3 إلى 500 حرف');
  return {values:{...base,amount:discount,reason:note},debtReduction:Number(discount),remaining:decimalSum([due,-Number(discount)]),credit:0};
 }
 if(invoice.discounts.length)throw Error('يوجد خصم مرتبط بهذه الفاتورة ويحتاج تسوية قبل الإرجاع');
 const snapshot=purchaseReturnSnapshot(history,projectId,supplierId,purchase.id);
 const draft=purchaseReturnDraft(snapshot,quantities.map(value=>String(value).trim()===''?'':setupNumber(value,3,'100000000000')));
 if(draft.payload.p_items.length>100)throw Error('الحد الأقصى 100 صنف في طلب المرتجع');
 const debtReduction=Math.min(Number(due),draft.expectedTotal);
 return {
  values:{...base,items:draft.payload.p_items.map(line=>({...line,quantity_pieces:String(line.quantity_pieces)}))},
  returnTotal:draft.expectedTotal,debtReduction,remaining:decimalSum([due,-debtReduction]),credit:decimalSum([draft.expectedTotal,-debtReduction])
 };
}

const errors={
 INVALID_SUPPLIER:'المورد غير متاح. حدّث حساب المورد.',
 PURCHASE_NOT_RETURNABLE:'الفاتورة لم تعد متاحة لهذا الإجراء.',
 INVOICE_ADJUSTMENT_CHANGED:'تغيّر إجمالي الفاتورة أو دينها. افتح الفاتورة وراجع المبالغ مجددًا.',
 REVISION_CHANGED:'تغيّرت بيانات المحل. حدّث حساب المورد وراجع الفاتورة.',
 INVALID_INVOICE_ADJUSTMENT:'راجع بيانات الفاتورة.',
 INVALID_INVOICE_DISCOUNT:'راجع مبلغ الخصم وسببه.',
 INVOICE_DISCOUNT_EXCEEDS_DEBT:'الخصم أكبر من دين الفاتورة المتبقي.',
 AMOUNT_EXCEEDS_SUPPLIER_DEBT:'المبلغ أكبر من دين المورد.',
 OPENING_LOCK_REQUIRED:'ثبّت أرقام البداية قبل تسجيل خصم الفاتورة.',
 SHARES_MUST_TOTAL_100:'راجع نسب الشركاء ليكون مجموعها 100%.',
 INVALID_RETURN_ITEMS:'راجع الأصناف المطلوبة للإرجاع.',
 INVALID_RETURN_LINE:'راجع كمية الصنف المرتجع.',
 RETURN_EXCEEDS_INVOICE_QUANTITY:'الكمية تتجاوز متبقي الفاتورة.',
 INSUFFICIENT_CURRENT_STOCK:'المخزون الحالي لا يكفي للإرجاع.',
 ZERO_VALUE_RETURN_NOT_SUPPORTED:'قيمة المرتجع يجب أن تكون موجبة.',
 PURCHASE_RETURN_REVIEW_REQUIRED:'تغيّرت تكلفة البضاعة أو توجد تسوية خصم تحتاج مراجعة. لم يُسجّل المرتجع.'
};
export function invoiceAdjustmentRejected(action,error){return isInvoiceAdjustment(action)&&error?.status===400&&Object.hasOwn(errors,error.message);}
export function invoiceAdjustmentMessage(error){return Object.hasOwn(errors,error?.message)?errors[error.message]:null;}

export function verifyInvoiceAdjustment(pending,receipt){
 const action=pending?.action;
 if(!isInvoiceAdjustment(action))return;
 const values=pending.payload.values;
 const invalid=()=>Error('لم يتأكد أثر تعديل الفاتورة. تحقق من الطلب السابق.');
 const amount=value=>Number(setupNumber(value,2));
 if(receipt.action!==action||receipt.purchase_id!==values.purchase_id||typeof receipt.id!=='string'||!receipt.id)throw invalid();
 const due=amount(values.expected_due),remaining=amount(receipt.remaining_due);
 if(action===INVOICE_DISCOUNT){
  const discount=amount(values.amount);
  if(amount(receipt.amount)!==discount||remaining!==decimalSum([due,-discount]))throw invalid();
 }else{
  const total=amount(receipt.return_total),reduction=amount(receipt.debt_reduction),credit=amount(receipt.credit_added);
  if(total<=0||reduction!==Math.min(due,total)||credit!==decimalSum([total,-reduction])||remaining!==decimalSum([due,-reduction]))throw invalid();
 }
}
