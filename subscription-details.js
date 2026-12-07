import {hasActiveSubscription} from './subscription.js';

export const SUBSCRIPTION_SETTINGS_PATH='/rest/v1/sharikx2_payment_settings?id=eq.1&select=subscription_price_ils,subscription_price_usd,bank_name,bank_account_number,bank_iban,bank_phone,wallet_name,wallet_phone&limit=1';
export const SUBSCRIPTION_FEATURES=Object.freeze([
 ['حفظ المعلومات والحسابات','دائم','دائم'],['عدد الشركاء','2','غير محدود'],
 ['المبيعات الشهرية','600','غير محدود'],['المشتريات','غير محدود','غير محدود'],
 ['أصناف البضاعة','غير محدود','غير محدود'],['عدد الموردين','غير محدود','غير محدود'],
 ['ديون الزبائن','غير محدود','غير محدود'],['تقارير اليوم والفترة','متاح','متاح'],['مشاركة المشروع','متاح','متاح']
].map(row=>Object.freeze(row)));
const invalid=()=>Error('تعذر التحقق من بيانات الاشتراك؛ أعد تحميلها قبل التحويل');
export function subscriptionPaymentSettings(rows){
 if(!Array.isArray(rows)||rows.length>1)throw invalid();
 const row=rows.length?rows[0]:{};if(!row||typeof row!=='object'||Array.isArray(row))throw invalid();
 const currency=Object.hasOwn(row,'subscription_price_ils')||!rows.length?'ILS':'USD';
 const value=currency==='ILS'?row.subscription_price_ils:row.subscription_price_usd;
 if(value!==undefined&&value!==null&&(!['number','string'].includes(typeof value)||String(value).trim()===''||!Number.isFinite(Number(value))))throw invalid();
 const price=Number(value)>0?Number(value):currency==='ILS'?30:10,settings={price,currency};
 for(const name of ['bank_name','bank_account_number','bank_iban','bank_phone','wallet_name','wallet_phone']){
  const text=row[name];if(text!==undefined&&text!==null&&typeof text!=='string')throw invalid();settings[name]=(text??'').trim();
 }
 return Object.freeze(settings);
}
// Payment currency comes from subscription settings, independently of the accounting currency.
export const subscriptionPrice=settings=>new Intl.NumberFormat('en-US',{useGrouping:false,maximumFractionDigits:2}).format(settings.price)+(settings.currency==='ILS'?' ₪':' $');
export function subscriptionStatus(project,now=Date.now()){
 if(!project||typeof project!=='object'||Array.isArray(project)||!Number.isFinite(now))throw invalid();
 const value=project.subscription_expires_at,expires=value===null||value===undefined||value===''?0:typeof value==='number'?value:Date.parse(value);
 if(!Number.isFinite(expires)||!Number.isFinite(new Date(expires).getTime()))throw invalid();
 const active=hasActiveSubscription(project,now),expired=project.subscription_status==='active'&&!active;
 const daysLeft=expires<=0?0:Math.max(0,Math.ceil((expires-now)/86400000)),nearExpiry=active&&daysLeft<=3;
 return Object.freeze({active,expired,daysLeft,nearExpiry,expires,showExpiry:active&&expires>0,
  title:expired?'انتهى الاشتراك وعاد الحساب مجانياً':nearExpiry?'اشتراكك أوشك على الانتهاء':active?'اشتراكك فعال حالياً':'الخطة المجانية فعالة',
  side:active?`متبقي ${daysLeft} يوم`:'استخدام مستمر',
  action:expired?'إعادة الاشتراك':active?(nearExpiry?'تجديد الاشتراك':''):'عرض المزايا والاشتراك'});
}
export function subscriptionLimits(active){
 return Object.freeze(SUBSCRIPTION_FEATURES.slice(1).map(([title,free,paid])=>Object.freeze([title,active?paid:free])));
}
