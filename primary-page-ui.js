import {escape} from './ui.js';
import {icon} from './owner-path-icons.js';
import {icon as commonIcon} from './icons.js';

const pages=[
 ['accounts','الحسابات','accounts'],['products','البضاعة','inventory'],['cashier','الكاشير','cashier'],
 ['partners','الشركاء','partners'],['reports','التقارير','reports']
];
export const MAIN_PAGES=Object.freeze(pages.map(Object.freeze));

export function primaryHeading(title,headerClass,actions=''){
 return `<header class="${headerClass} primary-heading"><h1 class="primary-page-title" tabindex="-1">${escape(title)}</h1><div class="primary-heading-actions" data-heading-actions>${actions}</div></header>`;
}

export function primaryNavigation({screen,owner=false,viewer=false}){
 const routes=owner?{products:'goods',partners:'profits'}:{};
 return `<nav class="primary-navigation${owner?' op-nav':''}" aria-label="التنقل الرئيسي">${MAIN_PAGES.filter(([id])=>!viewer||id!=='cashier').map(([id,title,symbol])=>{
  const route=routes[id]||id,active=route===screen||owner&&id==='products'&&screen==='inventory';
  return `<button type="button" ${owner?'data-nav':'data-page'}="${route}" class="${active?(owner?'on':'selected'):''}${id==='cashier'?' cashier-nav':''}" aria-label="${title}" aria-current="${active?'page':'false'}"><span class="nav-icon">${icon(symbol)}</span>${id==='cashier'?'':`<span class="nav-label">${title}</span>`}</button>`;
 }).join('')}</nav>`;
}

export function cashierHeading({project,owner=false,plan=''}){
 return `<header class="${owner?'op-head':'app-header'} cashier-heading">
  <div class="${owner?'op-id':'project-heading'}"><h1>${escape(project.name||'محلي')}</h1>${project.owner_phone?`<small dir="ltr">${escape(project.owner_phone)}</small>`:''}</div>
  <div class="header-tools"><button type="button" class="op-icon" ${owner?'data-bell':'data-notifications'} aria-label="الإشعارات">${icon('bell')}${owner?'<i class="op-dot"></i>':''}</button><button type="button" class="op-icon" data-menu aria-label="الإعدادات">${icon('menu')}</button></div>${plan}
 </header>`;
}

export function cashierPlan({label,active=false,owner=false,canSubscribe=false}){
 const [plan,expiry]=active?String(label).split(' · حتى '):[label];
 const details=`<button type="button" class="cashier-plan-details${active?' positive':''}" ${owner?'data-plans':'data-plan'} aria-label="اشتراكي، ${escape(label)}، عرض التفاصيل">${commonIcon('info',18)}<span>${escape(plan)}${expiry?`<small class="cashier-plan-expiry">ينتهي في <bdi>${escape(expiry)}</bdi></small>`:''}</span>${icon('back')}</button>`;
 const subscribe=canSubscribe?`<button type="button" class="subscription-cta" ${owner?'data-owner-subscribe':'data-subscribe'}>${subscribeLabel('اشترك الآن')}</button>`:'';
 return `<div class="cashier-plan plan-line">${details}${subscribe}</div>`;
}

export function subscriptionCrown(size=16){
 return `<svg viewBox="0 0 24 24" aria-hidden="true" width="${size}" height="${size}"><path fill="currentColor" d="M3 7.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm9-3.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm9 3.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM3.8 8.2 6 17h12l2.2-8.8-4.6 3.3L12 5.2l-3.6 6.3zM6.2 19h11.6v2H6.2z"/></svg>`;
}
export function subscribeLabel(title){return `${subscriptionCrown()}<span>${escape(title)}</span>`;}

export function cashierActions({sale='data-sale',customers='data-customers',suppliers='data-suppliers',purchase='data-purchase',saleDraft=false,purchaseDraft=false}={}){
 const tile=(title,symbol,attribute)=>`<button type="button" ${attribute}><i>${icon(symbol)}</i><span>${title}</span></button>`;
 return `<section class="cashier-actions"><button type="button" class="op-hero" ${sale}><span><b>${saleDraft?'متابعة المبيعة الحالية':'مبيعة جديدة'}</b><small>امسح باركود أو اختر صنف متاح للبيع</small></span>${icon('scan')}</button>
 <div class="op-tiles">${tile('ديون الزبائن','customers',customers)}${tile('حسابات الموردين','supplier',suppliers)}${tile(purchaseDraft?'متابعة فاتورة الشراء':'فاتورة شراء','receipt',purchase)}${tile('مصروف جديد','wallet','data-expense')}</div></section>`;
}

export function listSkeleton(label='جارٍ التحميل',rows=5){
 return `<div class="list-loading" role="status" aria-label="${escape(label)}">${'<div class="list-loading-card" aria-hidden="true"><i></i><span><i></i><i></i></span></div>'.repeat(rows)}</div>`;
}
