import {escape} from './ui.js';
import {icon} from './owner-path-icons.js';
import {subscriptionStatus} from './subscription-details.js';
import {MAIN_PAGES,cashierHeading,cashierPlan,primaryHeading,primaryNavigation} from './primary-page-ui.js';
export {MAIN_PAGES};

// Shared application chrome only. No reads, financial state or event handlers.
export function appShellMarkup({project,mode,screen}){
 let plan=null;try{plan=subscriptionStatus(project);}catch{}
 const label=!plan?'تعذر التحقق من الخطة':plan.active?'حساب مفعل':'الخطة المجانية';
 const viewer=mode==='viewer';
 const title=({products:'البضاعة الحالية',settings:'الإعدادات',faq:'الأسئلة الشائعة',plans:'الاشتراك'})[screen]||MAIN_PAGES.find(([id])=>id===screen)?.[1]||'';
 const heading=screen==='cashier'
  ?cashierHeading({project,plan:viewer?'<div class="cashier-plan plan-line"><span class="badge">مشاهدة فقط</span></div>':cashierPlan({label,active:plan?.active,canSubscribe:!!plan&&!plan.active})})
  :primaryHeading(title,'app-header',viewer?`<button type="button" class="op-icon" data-menu aria-label="قائمة المشروع">${icon('menu')}</button><div data-viewer-page-actions></div>`:'');
 return '<div class="workspace native-app" data-screen="'+escape(screen)+'">'+heading+'<section id="content"></section>'+primaryNavigation({screen,viewer})+'</div>';
}
