import {escape} from './ui.js';
import {subscriptionStatus} from './subscription-details.js';
import {MAIN_PAGES,cashierHeading,cashierPlan,primaryHeading,primaryNavigation} from './primary-page-ui.js';
export {MAIN_PAGES};

// Shared application chrome only. No reads, financial state or event handlers.
export function appShellMarkup({project,mode,screen}){
 let plan=null;try{plan=subscriptionStatus(project);}catch{}
 const label=mode==='viewer'?'مشاهدة فقط':!plan?'تعذر التحقق من الخطة':plan.active?'حساب مفعل':'الخطة المجانية';
 const title=({products:'البضاعة الحالية',settings:'الإعدادات',faq:'الأسئلة الشائعة',plans:'الاشتراك'})[screen]||MAIN_PAGES.find(([id])=>id===screen)?.[1]||'';
 const heading=screen==='cashier'
  ?cashierHeading({project,plan:cashierPlan({label,active:plan?.active,canSubscribe:mode==='owner'&&!!plan&&!plan.active})})
  :primaryHeading(title,'app-header');
 return '<div class="workspace native-app" data-screen="'+escape(screen)+'">'+heading+'<section id="content"></section>'+primaryNavigation({screen})+'</div>';
}
