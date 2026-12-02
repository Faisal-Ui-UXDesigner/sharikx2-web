import {escape} from './ui.js';
import {monthlyPlan,planDate} from './monthly-plan.js';
import {listSkeleton,subscriptionCrown} from './primary-page-ui.js';
const tokens=new WeakMap();
const shared=['أصناف بضاعة غير محدودة','فواتير شراء غير محدودة','موردون وديون زبائن بلا حد','التقارير اليومية وتقارير الفترات','مشاركة المشروع مع الشركاء'];
export async function renderMonthlyPlan({api,projectId,container,isCurrent=()=>true,onPlans}){
 const token=Symbol();tokens.set(container,token);let loading=false;
 const current=()=>container.isConnected&&tokens.get(container)===token&&isCurrent();
 async function load(){
  if(!current()||loading)return;loading=true;container.innerHTML=listSkeleton('جارٍ تحميل اشتراكي');
  try{
   const data=monthlyPlan(await api.planUsage(projectId),projectId);if(!current())return;
   if(!data.currentPolicy)throw Error('تعذر تأكيد سياسة الخطة الحالية؛ أعد تحميل البيانات');
   container.innerHTML=`<section class="panel monthly-plan-hero ${data.paid?'is-paid':''}"><span>${subscriptionCrown(32)}</span><h2>${data.paid?'اشتراكك فعّال':'الخطة المجانية'}</h2><p>${data.paid?'مبيعات وشركاء بلا حدود':'600 مبيعة في كل دورة شهرية · شريكان'}</p>${data.paid?`<p>ينتهي في <bdi>${escape(planDate(data.expiry))}</bdi></p><strong>${data.daysLeft===null?'تعذر تحديد المدة المتبقية':`متبقي ${data.daysLeft} يوم`}</strong>`:`<strong data-plan-remaining>${data.remaining} مبيعة متبقية</strong><progress max="600" value="${Math.min(600,data.used)}" aria-label="المبيعات المستخدمة"></progress><p>${data.used} من 600 مبيعة</p><p class="small">الدورة من <bdi>${escape(planDate(data.start))}</bdi> إلى <bdi>${escape(planDate(data.end))}</bdi></p><p class="small">تتجدد الدورة حسب تاريخ إنشاء المشروع، وفق الخادم.</p>`}</section><section class="monthly-plan-benefits"><div class="panel"><b>المبيعات</b><strong>${data.paid?'غير محدودة':'600 شهريًا'}</strong></div><div class="panel"><b>الشركاء</b><strong>${data.paid?'غير محدودين':'شريكان'}</strong></div></section><section class="panel"><h2>مزايا متاحة في الخطتين</h2>${shared.map(text=>`<p class="monthly-plan-feature"><span aria-hidden="true">✓</span>${text}</p>`).join('')}<p class="muted small">معلوماتك وحساباتك محفوظة دائمًا.</p></section><button type="button" class="${!data.paid||data.nearExpiry?'primary':'outline'}" data-plan-upgrade>${data.paid?'تجديد الاشتراك':'عرض المزايا والاشتراك'}</button>`;
   container.querySelector('[data-plan-upgrade]').onclick=()=>{if(current())onPlans?.();};
  }catch(error){if(current()){container.innerHTML='<section class="panel"><p role="alert"></p><button class="outline" data-plan-retry>إعادة المحاولة</button></section>';container.querySelector('[role=alert]').textContent=error.message||'تعذر تحميل الاشتراك';container.querySelector('[data-plan-retry]').onclick=load;}}
  finally{loading=false;}
 }
 await load();
}
