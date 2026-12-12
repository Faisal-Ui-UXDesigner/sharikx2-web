import {escape,money} from './ui.js';
import {ownerPurchaseAccounts} from './owner-purchase.js';
import {ownerSupplierPayment} from './owner-supplier-payment.js';
import {openSupplierPaymentReview} from './supplier-payment-review.js';

export function openOwnerSupplierPayment({person,accounts,projectId,sheet,sheetError,isCurrent,onSubmit,onBack}){
 const catalog=ownerPurchaseAccounts(accounts,projectId);let reviewDialog=null;
 if(!catalog.length)throw Error('لا يوجد حساب متاح لتسجيل خروج الدفعة');
 const d=sheet('تسديد دفعة للمورد',`<div class="transaction-fields"><section class="op-card"><b>${escape(person.name)}</b><div class="op-row"><span>الدين قبل الدفعة</span><strong>${escape(money(person.calculated_debt,2))}</strong></div></section>
 <h3>توزيع الدفعة على الحسابات</h3><div class="debt-payment-accounts">${catalog.map((row,index)=>`<article class="op-card"><div class="op-row"><b>${escape(row.name)}</b><small class="muted">المتاح الآن: ${escape(money(row.balance,2))}</small></div><label class="op-field">المبلغ المدفوع<input name="source-${index}" inputmode="decimal" dir="ltr" autocomplete="off"></label><small class="muted" data-source-remaining>المتبقي بعد الدفعة: ${escape(money(row.balance,2))}</small></article>`).join('')}</div>
 <label class="op-field">ملاحظة (اختياري)<input name="note"></label><p class="op-note" data-owner-payment-preview aria-live="polite" hidden></p></div>`,[
  ['مراجعة الدفعة',()=>{if(!current()||reviewDialog?.isConnected)return;try{const review=prepare();reviewDialog=openSupplierPaymentReview({review,mode:'owner',isCurrent:current,onClose:()=>{reviewDialog=null;},onConfirm:values=>{if(current())onSubmit(values);}});}catch(error){sheetError(d,error.message);}}],['رجوع',()=>{if(onBack)onBack();else d.close();}]
 ]);
 const current=()=>d.isConnected&&d.open&&isCurrent();
 function prepare(){return ownerSupplierPayment(person,catalog.flatMap((row,index)=>{const amount=d.querySelector(`[name="source-${index}"]`).value.trim();return amount?[{account_id:row.id,amount}]:[];}),accounts,projectId,d.querySelector('[name=note]').value);}
 const preview=d.querySelector('[data-owner-payment-preview]'),remainingRows=d.querySelectorAll('[data-source-remaining]');
 d.querySelectorAll('input').forEach(input=>input.oninput=()=>{
  if(!current())return;
  const hasAmounts=catalog.some((row,index)=>d.querySelector(`[name="source-${index}"]`).value.trim());
  preview.hidden=!hasAmounts;
  d.querySelector('[data-sheet-error]').hidden=true;
  catalog.forEach((row,index)=>{remainingRows[index].textContent='المتبقي بعد الدفعة: '+money(row.balance,2);});
  if(!hasAmounts)return;
  try{
   const result=prepare();
   const sources=new Map(result.sources.map(source=>[source.id,source.remaining]));
   catalog.forEach((row,index)=>{if(sources.has(row.id))remainingRows[index].textContent='المتبقي بعد الدفعة: '+money(sources.get(row.id),2);});
   preview.textContent=`إجمالي الدفعة: ${money(result.amount,2)} · المتبقي من الدين: ${money(result.remaining,2)}`;
  }catch(error){preview.textContent=error.message;}
 });
 const observer=new MutationObserver(()=>{if(!current()){observer.disconnect();reviewDialog?.remove();}});observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});return d;
}
