import {escape} from './ui.js';
import {icon} from './icons.js';

export function brandMark({wordmark=false}={}){
 return `<span class="brand-identity"><span class="brand-mark" aria-hidden="true"><img class="brand-light" src="./icon.svg" alt="" width="80" height="80"><img class="brand-dark" src="./assets/brand-mark-dark.svg" alt="" width="80" height="80"></span>${wordmark?'<span class="brand-wordmark" dir="ltr">Sharik<span>X2</span></span>':''}</span>`;
}
export function entryHeader(title){
 return `<header class="entry-header"><button type="button" class="back-link" data-back aria-label="رجوع">${icon('back',24)}</button><span>${escape(title)}</span></header>`;
}
export function entryFrame(body,page){
 return `<section class="entry onboarding native-entry" data-entry-page="${escape(page)}">${body}</section>`;
}
export function welcomeMarkup(){
 const benefits=[['sales','سجّل مبيعاتك ويومياتك من جوالك'],['inventory','تابع بضاعتك وديونك دون دفتر'],['partners','احسب حصة كل شريك بوضوح']];
 return `<div class="entry-welcome-content">${brandMark()}<h1>اعرف ربح محلك<br>وحصة كل شريك</h1><p class="entry-description">‏SharikX2 يرتّب حسابات محلك: مبيعاتك، فلوسك، بضاعتك، وأرباح كل شريك، من جوالك.</p><ul class="entry-benefits">${benefits.map(([asset,label])=>`<li><span class="entry-benefit-icon entry-benefit-${asset}" aria-hidden="true"></span><span>${label}</span></li>`).join('')}</ul></div><div class="welcome-actions"><button type="button" class="primary" data-create>سجّل محلك الآن</button><button type="button" class="outline" data-login>محلي مسجّل · تسجيل الدخول</button><button type="button" class="entry-share-link" data-viewer>عندي رمز مشاركة</button><p class="muted small">رمز المشاركة يفتح حسابات محل للاطلاع فقط</p></div><p role="alert" aria-live="polite"></p>`;
}
const pinField=(name,label,autocomplete)=>`<label>${label}<span class="entry-pin-field" data-entry-pin><input class="entry-pin" name="${name}" type="password" inputmode="numeric" pattern="[0-9]{4}" minlength="4" maxlength="4" required dir="ltr" autocomplete="${autocomplete}" aria-label="${label}، أربعة أرقام"><span class="entry-pin-cells" aria-hidden="true"><i></i><i></i><i></i><i></i></span></span></label>`;
const phoneField=(value='')=>`<label>رقم الجوال<input name="phone" type="tel" inputmode="numeric" dir="ltr" pattern="[0-9]{1,15}" minlength="1" maxlength="15" autocomplete="username" required placeholder="رقم الجوال المحلي" value="${escape(value)}"></label>`;
export function createEntryMarkup(previous){
 return `${entryHeader('تسجيل محل جديد')}<div class="entry-progress"><small>الخطوة 1 من 3 · بيانات المحل</small><div aria-hidden="true"><i></i><i></i><i></i></div></div><h1>لنبدأ بمعلومات محلك</h1><p class="entry-description">رقم جوالك ورمز الدخول هما طريقتك للدخول لاحقاً.</p><form class="entry-form" data-entry-form><div class="entry-fields"><label>اسم المحل<input name="name" minlength="2" required maxlength="200" autocomplete="organization" value="${escape(previous?.name||'')}"></label>${phoneField(previous?.phone)}${pinField('password','رمز الدخول (4 أرقام)','new-password')}${pinField('confirm','تأكيد رمز الدخول','new-password')}${previous?'<p class="muted small">لديك طلب إنشاء سابق. أكمله بنفس الاسم والرقم حتى لا يتكرر المحل.</p>':''}<p role="alert" aria-live="polite"></p></div><div class="entry-submit"><button class="primary" type="submit">متابعة</button></div></form>`;
}
export function loginEntryMarkup(){
 return `${entryHeader('تسجيل الدخول')}<h1>دخول صاحب المحل</h1><p class="entry-description">ادخل برقم جوالك ورمز الدخول الذي اخترته عند تسجيل محلك.</p><form class="entry-form" data-form><div class="entry-fields">${phoneField()}${pinField('password','رمز الدخول','current-password')}<p role="alert" aria-live="polite"></p></div><div class="entry-submit"><button class="primary" type="submit">دخول</button></div></form><button type="button" class="entry-share-link" data-owner-recovery>نسيت رمز الدخول؟ استخدم رمز الاسترداد</button>`;
}
export function recoveryEntryMarkup(phone){
 return `${entryHeader('استرداد المحل')}<h1>استرداد المحل برمز الاسترداد</h1><form class="entry-form"><div class="entry-fields">
 ${phoneField(phone)}<label>رمز الاسترداد الحالي<input name="recoveryCode" type="password" required maxlength="40" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
 <section class="panel" data-replacement hidden><h2>احفظ الرمز البديل</h2><p class="muted small">عند نجاح الاسترداد، يصبح هذا رمز الاسترداد الجديد للمحل وينتقل التحكم لهذا المتصفح.</p><output dir="ltr" data-new-recovery-code></output>
 <label class="choice"><input type="checkbox" name="savedReplacement">حفظت الرمز لاستخدامه لاحقًا</label></section><p role="alert" aria-live="polite"></p></div>
 <div class="entry-submit"><button class="primary" type="submit">متابعة</button></div></form>`;
}
export function viewerEntryMarkup(){
 return `${entryHeader('الدخول برمز المشاركة')}<h1>ادخل رمز المشاركة</h1><p class="entry-description">اطلب الرمز من صاحب المحل. ترى المبيعات والأرباح وحصة كل شريك، بدون تسجيل أو تعديل.</p><form class="entry-form"><div class="entry-fields">${pinField('pin','رمز المشاركة (4 أرقام)','off')}<p class="muted small">يجد صاحب المحل الرمز في صفحة «مشاركة المحل» داخل التطبيق.</p><p role="alert" aria-live="polite"></p></div><div class="entry-submit"><button class="primary" type="submit">دخول</button></div></form>`;
}
