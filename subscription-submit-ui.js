import {escape} from './ui.js';
import {subscriptionPrice} from './subscription-details.js';
import {mountReceiptPicker} from './receipt-picker-ui.js';
import {createSubscriptionSubmission} from './subscription-submit.js';
import {subscriptionSubmissionGateway} from './subscription-submit-api.js';

export function openSubscriptionSubmission({api,owner,projectId,settings,cards=[],ownerPathDevice,isCurrent,onSent}){
 if(!owner?.isConnected||!isCurrent()||owner.querySelector('.subscription-submit-dialog'))return;
 const dialog=owner.ownerDocument.createElement('dialog');
 dialog.className='subscription-submit-dialog';
 dialog.setAttribute('aria-label','إرسال إثبات الدفع');
 dialog.innerHTML=`<h2>إرسال إثبات الدفع</h2><form>
  <fieldset><legend>طريقة الدفع</legend>${cards.map((card,index)=>`<label class="choice">
  <input type="radio" name="method" value="${index}" required><span>${escape(card.name)}</span></label>`).join('')}</fieldset>
  <section data-selected-payment></section><div data-proof-picker></div>
  <p data-proof-status role="status"></p><p role="alert"></p>
  <div class="actions"><button type="submit" class="primary" data-submit-proof>إرسال طلب الاشتراك</button><button type="button" class="outline" data-close-proof>رجوع</button></div>
 </form>`;
 owner.append(dialog);dialog.showModal();
 let ended=false,busy=false,confirmed=false,operation,picker;
 const current=()=>!ended&&dialog.open&&dialog.isConnected&&isCurrent();
 const form=dialog.querySelector('form'),fields=form.querySelector('fieldset'),status=form.querySelector('[role=status]'),alert=form.querySelector('[role=alert]');
 const submit=form.querySelector('[data-submit-proof]'),back=form.querySelector('[data-close-proof]');
 function close(){
  if(busy||ended)return;
  ended=true;observer.disconnect();picker?.dispose();dialog.remove();
 }
 const observer=new MutationObserver(()=>{if(!current()&&!busy)close();});
 observer.observe(dialog.ownerDocument.documentElement,{subtree:true,childList:true});
 back.onclick=close;
 dialog.oncancel=event=>{event.preventDefault();close();};
 try{
  operation=createSubscriptionSubmission({gateway:subscriptionSubmissionGateway(api,projectId,ownerPathDevice,current),projectId,storage:window.localStorage,isCurrent:current});
 }catch(error){alert.textContent=error.message;submit.hidden=true;return dialog;}
 const sync=()=>{
  try{
   const saved=operation.pending();
   fields.hidden=!!saved||!cards.length;
   submit.textContent=saved?'التحقق من الطلب المحفوظ':'إرسال طلب الاشتراك';
   submit.disabled=busy||confirmed||picker?.processing||!saved&&(!form.elements.method?.value||!picker?.file);
   if(saved&&!busy&&!confirmed)status.textContent='في طلب محفوظ. يمكنك التحقق منه أو اختيار نفس الصورة لاستكماله.';
  }catch{alert.textContent='تعذر الوصول إلى سجل طلب الاشتراك في هذا المتصفح.';submit.disabled=true;}
 };
 picker=mountReceiptPicker({container:form.querySelector('[data-proof-picker]'),isCurrent:current,canEdit:()=>!busy&&!confirmed,onChange:sync,
  hint:'اختر صورة الإثبات أو التقطها بالكاميرا. JPEG أو PNG أو WebP حتى 6 ميجابايت.'});
 form.onchange=event=>{
  if(event.target.name!=='method')return;
  const card=cards[Number(form.elements.method.value)];
  form.querySelector('[data-selected-payment]').innerHTML=`<div class="panel"><bdi>${escape(subscriptionPrice(settings))}</bdi>${card.fields.filter(([,value])=>value).map(([label,value])=>`<div class="row"><span>${escape(label)}</span><bdi dir="ltr">${escape(value)}</bdi></div>`).join('')}</div>`;
  sync();
 };
 form.noValidate=true;
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!current()||busy||confirmed||submit.disabled)return;
  busy=true;back.disabled=true;fields.disabled=true;alert.textContent='';status.textContent='جارٍ رفع الإثبات والتحقق من الطلب…';sync();
  try{
   const row=await operation.run(picker.file,settings);
   if(!current())return;
   confirmed=true;picker.clear();
   status.textContent=row.status==='pending'?'تم إرسال طلب الاشتراك، وهو الآن قيد المراجعة.':row.label;
   back.textContent='تم';
   onSent?.(row);
  }catch(error){if(current())alert.textContent=error.message||'تعذر تأكيد إرسال طلب الاشتراك.';}
  finally{busy=false;back.disabled=false;fields.disabled=false;if(current())sync();else close();}
 };
 sync();
 return dialog;
}
