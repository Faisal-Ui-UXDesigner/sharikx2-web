import {escape,money} from './ui.js';
import {purchaseReturnSnapshot} from './purchase-return.js';
import {INVOICE_DISCOUNT,invoiceAdjustmentDraft} from './owner-invoice-adjustment.js';

const row=(label,value)=>`<div class="op-row"><span>${escape(label)}</span><b>${escape(money(value,2))}</b></div>`;

export function openOwnerInvoiceAdjustment({context,action,sheet,error,onSubmit,onCancel,offline=false}){
 const {purchase,invoice,history,projectId,supplierId}=context;
 const discount=action===INVOICE_DISCOUNT;
 const title=discount?'خصم على فاتورة':'إرجاع أصناف من الفاتورة';
 const heading=`<p><b>فاتورة ${escape(purchase.invoice_number||'')}</b></p>${row('الدين المتبقي على الفاتورة',invoice.remaining)}`;
 let draftInputs={amount:'',reason:'',quantities:[]};
 const lines=discount?[]:purchaseReturnSnapshot(history,projectId,supplierId,purchase.id).lines;
 if(!discount&&!lines.some(line=>line.stock>0&&line.remainingQuantity>0))throw Error('ما في كميات متاحة للإرجاع من هذه الفاتورة');

 function form(){
  const fields=discount
   ? `<label>قيمة الخصم<input name="amount" inputmode="decimal" dir="ltr" value="${escape(draftInputs.amount)}"></label><label>سبب الخصم<textarea name="reason" maxlength="500">${escape(draftInputs.reason)}</textarea></label>`
   : lines.map((line,index)=>{
      const available=Math.min(line.stock,line.remainingQuantity);
      return `<label>${escape(line.name)} · المتاح ${escape(available)}<input data-invoice-quantity="${index}" inputmode="decimal" dir="ltr" value="${escape(draftInputs.quantities[index]||'')}" ${available?'':'disabled'}></label>`;
     }).join('');
  sheet(title,heading+fields,[['مراجعة الأثر',dialog=>{
   draftInputs={amount:dialog.querySelector('[name=amount]')?.value,reason:dialog.querySelector('[name=reason]')?.value,quantities:[...dialog.querySelectorAll('[data-invoice-quantity]')].map(input=>input.value)};
   try{review(invoiceAdjustmentDraft({...context,...draftInputs,action}));}catch(failure){error(dialog,failure.message);}
  }],...(onCancel?[['رجوع لحساب المورد',onCancel]]:[])]);
 }

 function review(draft){
  const selected=discount?'':draft.values.items.map(item=>{
   const line=lines.find(entry=>entry.id===item.purchase_item_id);
   return `<div class="op-row"><span>${escape(line.name)}</span><b>${escape(item.quantity_pieces)}</b></div>`;
  }).join('');
  const effect=discount?row('قيمة الخصم',draft.debtReduction)+`<p>${escape(draft.values.reason)}</p>`:
   `<h3>الكميات التي ستخرج من المخزون</h3>${selected}`+row('قيمة المرتجع المتوقعة',draft.returnTotal)+row('تخفيض دين المورد',draft.debtReduction)+row('رصيد دائن يضاف لدى المورد',draft.credit);
  sheet('راجع أثر التعديل',(offline?'<p class="muted small">يُحفظ الطلب بانتظار المزامنة وتأكيد الخادم.</p>':'')+heading+effect+row('المتبقي بعد التعديل',draft.remaining)+row('التغير في حسابات الدفع',0)+
   (discount?'<p class="muted small">يسجّل الخصم على دين هذه الفاتورة، وتبقى تكلفة المخزون كما هي.</p>':'<p class="muted small">يُخصم المرتجع من الدين أولًا. يتحقق الخادم من الكميات والتكلفة قبل الحفظ.</p>'),
   [[discount?'تأكيد الخصم':'تأكيد المرتجع',()=>onSubmit(draft.values)],['رجوع لتعديل المدخلات',form]]);
 }
 form();
}
