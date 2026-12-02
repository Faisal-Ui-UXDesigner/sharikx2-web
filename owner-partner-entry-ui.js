import {escape,money} from './ui.js';
import {entryPartners,partnerEntryPayload} from './owner-partner-entry.js';
import {number} from './owner-path-store.js';
const field=(label,key,value='',extra='')=>`<label class="op-field">${escape(label)}<input data-entry-field="${escape(key)}" value="${escape(value)}" ${extra}></label>`;
export const entryProgress=stage=>`<p class="muted small">الخطوة ${stage+1} من 4 · ${['الشريك وطريقة الدخول','المبلغ ورأس المال','نسب الربح','مراجعة الدخول'][stage]}</p><div class="partner-entry-progress" aria-hidden="true">${[0,1,2,3].map(i=>`<i class="${i<=stage?'on':''}"></i>`).join('')}</div>`;
export function renderPartnerEntry({container,state,draft,stage,onSave,onStage,onReview,onBack}){
 const people=entryPartners(state),contribution=draft.entry_mode==='shop_contribution';let body=entryProgress(stage);
 if(stage===0)body+=`<h2>من الشريك الجديد؟</h2>${field('اسم الشريك','name',draft.name,'maxlength="100" autocomplete="off"')}<h3>أين سيذهب المبلغ الذي يدفعه؟</h3>${[['shop_contribution','إلى المحل — زيادة رأس مال','يدخل المال في حساب المحل ويزيد رأس مال الشريك الجديد.'],['personal_purchase','إلى الشركاء — شراء حصة منهم','دفع شخصي للشركاء. تنقلون له جزءًا من رأس مالهم باتفاقكم.']].map(([mode,title,hint])=>`<button type="button" class="op-choice ${draft.entry_mode===mode?'on':''}" data-entry-mode="${mode}" aria-pressed="${draft.entry_mode===mode}"><span><b>${title}</b><small>${hint}</small></span></button>`).join('')}`;
 if(stage===1){
  body+=`<h2>${contribution?'المبلغ الذي سيدخل المحل':'ثمن الحصة ورأس المال المنقول'}</h2>${field(contribution?'المبلغ المدفوع للمحل':'الثمن المدفوع للشركاء شخصيًا','amount',draft.amount,'inputmode="numeric" dir="ltr"')}`;
  if(contribution)body+=`<label>الحساب الذي يستقبل المبلغ<select data-entry-account><option value="">اختر الحساب</option>${(state.profit?.summary?.accounts||[]).map(account=>`<option value="${escape(account.id)}" ${draft.account_id===account.id?'selected':''}>${escape(account.name)} · ${escape(money(account.balance,2))}</option>`).join('')}</select></label><p class="muted small">تظهر أرصدة الحساب قبل وبعد في مراجعة الخادم. لا ينقص رأس مال الشركاء الحاليين.</p>`;
  else body+=`<p class="muted">الثمن الشخصي قد يختلف عن مجموع رأس المال المنقول. الأرباح والقروض والديون السابقة لا تنتقل.</p>${people.map(person=>`<section class="op-card"><b>${escape(person.name)} · رأس ماله ${escape(money(person.capital,2))}</b>${field('رأس المال المنقول منه','capital_transfers.'+person.id,draft.capital_transfers?.[person.id],'inputmode="decimal" dir="ltr" placeholder="0 إذا لم يبع حصة"')}</section>`).join('')}`;
 }
 if(stage===2)body+=`<h2>نسب الربح بعد دخول الشريك</h2><p class="muted">حددوا النسب باتفاقكم ومجموعها 100%. تبدأ مع التأكيد، ولا تغير أرباح العمليات السابقة.</p>${[...people,{id:draft.partner_id,name:draft.name}].map(person=>field(person.name+' (%)','profit_shares.'+person.id,draft.profit_shares?.[person.id],'inputmode="decimal" dir="ltr"')).join('')}`;
 container.innerHTML=body+`<p role="alert" data-entry-error></p><button class="primary" data-entry-next>${stage===2?'مراجعة أثر الدخول':'متابعة'}</button><button class="ghost" data-entry-back>${stage?'الخطوة السابقة':'حفظ والرجوع'}</button>`;
 const error=container.querySelector('[data-entry-error]');
 const persist=()=>{try{onSave(draft);error.textContent='';return true;}catch(value){error.textContent=value.message;return false;}};
 container.querySelectorAll('[data-entry-field]').forEach(input=>input.oninput=()=>{const key=input.dataset.entryField,index=key.indexOf('.'),group=index<0?key:key.slice(0,index),id=index<0?'':key.slice(index+1);if(id){draft[group]??={};draft[group][id]=input.value;}else draft[group]=input.value;persist();});
 container.querySelectorAll('[data-entry-mode]').forEach(button=>button.onclick=()=>{draft.entry_mode=button.dataset.entryMode;if(persist())onStage(stage);});
 const account=container.querySelector('[data-entry-account]');if(account)account.onchange=()=>{draft.account_id=account.value;persist();};
 container.querySelector('[data-entry-back]').onclick=()=>{if(persist())onBack();};
 container.querySelector('[data-entry-next]').onclick=()=>{try{
  if(!persist())return;
  if(stage===0&&(!draft.name?.trim()||!draft.entry_mode))throw Error('اكتب اسم الشريك واختر طريقة دخوله');
  if(stage===1){if(Number(number(draft.amount,0,'1000000000000'))<=0)throw Error('أدخل مبلغًا موجبًا دون كسور');if(contribution&&!draft.account_id)throw Error('اختر الحساب');}
  if(stage<2)onStage(stage+1);else{const values=partnerEntryPayload(draft,state);draft.review_ready=true;if(persist())onReview(values);}
 }catch(value){error.textContent=value.message;}};
}
export function partnerEntryReviewMarkup(preview){
 const {plan,values}=preview,contribution=plan.entry_mode==='shop_contribution';
 const row=(title,value)=>`<div class="op-row"><span>${title}</span><b>${escape(money(value,2))}</b></div>`;
 return `${entryProgress(3)}<h2>راجع دخول ${escape(values.name)}</h2><section class="op-card"><h3>${contribution?'المال يدخل المحل':'شراء حصة بدفع شخصي'}</h3>${row(contribution?'المبلغ المدفوع للمحل':'الثمن المدفوع للشركاء خارج المحل',plan.amount)}${row('التغير في فلوس المحل',plan.cash_change)}${contribution?row('رصيد الحساب قبل',plan.account_balance_before)+row('رصيد الحساب بعد',plan.account_balance_after):'<p class="muted">لا نسجل دفعًا أو تحصيلًا في حسابات المحل. ثمن الاتفاق للتوثيق فقط.</p>'}</section>${plan.partners.map(person=>`<section class="op-card"><h3>${escape(person.name)}</h3><p>رأس المال قبل ← بعد: <bdi>${escape(money(person.capital_before,2))} ← ${escape(money(person.capital_after,2))}</bdi></p><p>نسبة الربح قبل ← بعد: <bdi>${escape(person.share_before)}% ← ${escape(person.share_after)}%</bdi></p></section>`).join('')}<p class="muted">أرباح وديون وقروض الشركاء السابقة لا تتغير. النسب الجديدة تخص العمليات بعد التأكيد فقط، ولا نعيد تسجيل أرقام البداية.</p><section class="op-card"><h3>حصة المحل المتجمعة</h3>${row('رصيدها الحالي',plan.retained_balance)}${row('نصيب الداخل لو خرج بالنسب الجديدة الآن',plan.new_partner_retained_entitlement_at_current_shares)}<p class="muted small">استحقاق حصة المحل عند الخروج يعتمد النسبة وقت الخروج، وليس مبلغًا إضافيًا فوق موجودات المحل.</p></section>`;
}
