import {escape,money} from './ui.js';
export function openOwnerPurchaseReview({owner,values,amounts,supplierName,isCurrent,onConfirm,onClose}){
 if(!owner.isConnected||!isCurrent()||document.querySelector('.owner-purchase-debt'))return;
 const captured=structuredClone(values),dialog=document.createElement('dialog');dialog.className='owner-purchase-debt';
 const hasDebt=amounts.debt>0,title=hasDebt?'تسجيل الباقي دينًا للمورد؟':'مراجعة تسوية فاتورة الشراء';
 const row=(label,value)=>`<p>${label}: <b>${escape(money(value,2))}</b></p>`;
 dialog.setAttribute('aria-label',title);
 dialog.innerHTML=`<h2>${title}</h2>${supplierName?`<p>${escape(supplierName)}</p>`:''}
 <div class="panel">${row('إجمالي الفاتورة',amounts.gross)}
 ${amounts.discount>0?row('تسوية الكسور من تكلفة البضاعة',amounts.discount)+row('صافي الفاتورة',amounts.total):''}
 ${row('المدفوع الآن',amounts.paid)}${hasDebt?row('المتبقي قبل أي رصيد دائن',amounts.debt):''}</div>
 ${hasDebt?'<p>هل توافق على تسجيل الباقي دينًا للمورد؟</p>':''}
 <button type="button" class="primary" data-confirm-owner-debt>${hasDebt?'نعم، سجّل الدين واعتمد الفاتورة':'اعتماد الفاتورة'}</button>
 <button type="button" class="outline" data-back-owner-debt>رجوع للتعديل</button>`;
 let ended=false;const current=()=>!ended&&owner.isConnected&&dialog.isConnected&&isCurrent();
 const finish=(confirm=false)=>{if(ended)return;const valid=current();ended=true;observer.disconnect();dialog.remove();onClose?.();if(confirm&&valid)onConfirm(captured);};
 const observer=new MutationObserver(()=>{if(!current())finish();});
 dialog.querySelector('[data-confirm-owner-debt]').onclick=()=>finish(true);dialog.querySelector('[data-back-owner-debt]').onclick=()=>finish();
 dialog.oncancel=event=>{event.preventDefault();finish();};dialog.onclose=()=>finish();
 document.body.append(dialog);dialog.showModal();observer.observe(document.documentElement,{childList:true,subtree:true});return dialog;
}
