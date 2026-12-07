import {escape} from './ui.js';
import {monthlyPlan,planDate} from './monthly-plan.js';
import {listSkeleton,subscriptionCrown} from './primary-page-ui.js';
const tokens=new WeakMap();
import {subscriptionStatus,subscriptionLimits} from './subscription-details.js';
const row=(label,value)=>`<div class="subscription-limit"><span>${escape(label)}</span><b>${escape(value)}</b></div>`;
function planContent(data){
 const benefits=`<section class="panel"><h2>مزايا متاحة في خطتك</h2>${subscriptionLimits(data.paid).filter(([name])=>name!=='المبيعات الشهرية').map(([name,value])=>row(name,value)).join('')}</section>`;
 if(data.paid){
  return `<section class="panel monthly-plan-hero is-paid"><span>${subscriptionCrown(32)}</span><span class="badge">اشتراكك فعّال</span><h2>شكرًا لاشتراكك</h2><p>بيع بلا حدود، وأضف شركاءك دون قيود</p><small>الاشتراك الشهري</small></section>
   <section class="panel"><h2>${data.daysLeft===null?'مدة الاشتراك غير متاحة':'باقي '+data.daysLeft+' يومًا'}</h2><p>ينتهي الاشتراك في <bdi>${escape(planDate(data.expiry))}</bdi></p>${data.nearExpiry?'<p class="op-warn">اشتراكك على وشك الانتهاء.</p>':''}</section>
   ${benefits}<button type="button" class="${data.nearExpiry?'primary':'outline'}" data-plan-upgrade>${data.nearExpiry?'تجديد الاشتراك':'تجديد مبكر'}</button>`;
 }
 const warning=data.remaining<100?`<p role="status" class="op-warn">${data.remaining===0?'نفد رصيد المبيعات المجانية. تبقى الحسابات والتقارير والمشاركة متاحة.':'رصيد المبيعات المجانية على وشك النفاد.'}</p>`:'';
 return `<div class="row"><div><small class="muted">الخطة الحالية</small><h2>الخطة المجانية</h2></div><span class="badge">مجانية</span></div>
 <section class="panel monthly-plan-hero"><span>باقي لك</span><strong data-plan-remaining>${data.remaining} مبيعة متبقية</strong><progress max="600" value="${data.remaining}" aria-label="المبيعات المتبقية"></progress>${row('من أصل 600 عملية بيع مجانية','استخدمت '+data.used)}</section>${warning}
 <section class="panel"><h2>تفاصيل الدورة</h2>${row('يتجدد رصيدك',planDate(data.end))}<p class="muted small">${data.cycleDays===null?'تتجدد الدورة حسب تاريخ تسجيل المشروع.':'باقي '+data.cycleDays+' يوم'}</p></section>
 ${benefits}<button type="button" class="primary" data-plan-upgrade>${data.expired?'جدّد اشتراكك':'اشترك الآن'}</button>`;
}
export async function renderMonthlyPlan({api,projectId,project,container,isCurrent=()=>true,onPlans}){
 const token=Symbol();tokens.set(container,token);let loading=false;
 const current=()=>container.isConnected&&tokens.get(container)===token&&isCurrent();
 async function load(){
  if(!current()||loading)return;loading=true;container.innerHTML=listSkeleton('جارٍ تحميل اشتراكي');
  try{
   const data=monthlyPlan(await api.planUsage(projectId),projectId);if(!current())return;
   if(!data.currentPolicy)throw Error('تعذر تأكيد سياسة الخطة الحالية؛ أعد تحميل البيانات');
   container.innerHTML=planContent(data);
   container.querySelector('[data-plan-upgrade]').onclick=()=>{if(current())onPlans?.();};
  }catch(error){
   if(!current())return;
   let cached;try{if(project?.id===projectId)cached=subscriptionStatus(project);}catch{/* Only valid stored plan metadata is displayable. */}
   container.innerHTML=`${cached?`<section class="panel"><small class="muted">الخطة المحفوظة لهذا المحل</small><h2>${cached.active?'الاشتراك الشهري':'الخطة المجانية'}</h2><button type="button" class="outline" data-plan-upgrade>${cached.active?'تجديد الاشتراك':'اشترك الآن'}</button></section>`:''}<section class="panel"><p role="alert"></p><button type="button" class="outline" data-plan-retry>إعادة المحاولة</button></section>`;
   container.querySelector('[role=alert]').textContent=error.message||'تعذر تحميل تفاصيل الاستخدام';
   container.querySelector('[data-plan-retry]').onclick=load;
   container.querySelector('[data-plan-upgrade]')?.addEventListener('click',()=>{if(current())onPlans?.();});
  }
  finally{loading=false;}
 }
 await load();
}
