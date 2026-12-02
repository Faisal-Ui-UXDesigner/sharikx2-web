import {escape,money} from './ui.js';
import {icon} from './icons.js';
import {reportPeriod} from './reports.js';
import {loadNativeReport,NATIVE_REPORT_FILTERS} from './native-report.js';
import {nativeReportState,reportPreset} from './native-report-state.js';
import {listSkeleton} from './primary-page-ui.js';
const tokens=new WeakMap();
const metric=(title,value,tone='')=>`<div class="report-metric ${tone}"><small>${escape(title)}</small><strong>${escape(money(value,2))}</strong></div>`;
export function nativeReportSummary(report){
 const {summary:s,filter:f,debt:d}=report,all=f==='الجميع',net=f==='صافي الربح';let body='';
 if(['ديون الزبائن','ديون الموردين'].includes(f))body=metric('ديون مضافة خلال الفترة',d.newDebt)+metric('تسديدات الديون',d.settled,'positive')+metric('صافي التسويات والمرتجعات',d.adjustments,d.adjustments>0?'negative':'')+metric('صافي تغيّر الدين',d.change,d.change>0?'negative':'')+'<p class="muted small">حركات الفترة المختارة، وليست إجمالي الدين الحالي. القيمة السالبة في السجل تعني تخفيض الدين.</p>';
 else{
  if(all||net||f==='المبيعات')body+=metric('المبيعات بعد المرتجعات',s.sales);
  if(net)body+=metric('تكلفة البضاعة المباعة بعد المرتجعات',s.cost,'negative');
  if(all)body+=metric('المشتريات بعد المرتجعات',s.purchases);
  if(all||net||f==='المصاريف')body+=metric('مصاريف',s.expenses,'negative');
  if(all||net||f==='اليوميات')body+=metric('اليوميات',s.wages,'negative');
  if(all)body+=metric('ديون زبائن جديدة',s.customerDebt,'negative')+metric('ديون موردين جديدة',s.supplierDebt,'negative');
  if(all||net){if(s.writeoffs>0)body+=metric('خسائر شطب الديون',s.writeoffs,'negative');if(s.supplierDiscounts!==0)body+=metric('صافي خصومات الموردين',s.supplierDiscounts,'positive');body+=metric('صافي الربح',s.net,`report-net ${s.net<0?'negative':'positive'}`);}
  if(net)body+='<p class="muted small">المبيعات − تكلفة المباع − المصاريف − اليوميات − شطب الديون + صافي خصومات الموردين. شراء البضاعة وتسديد الديون ليسا مصروف ربح جديدًا.</p>';
 }
 return `<section class="panel report-summary"><h2>${all?'إحصائيات التقرير':'إحصائيات · '+escape(f)}</h2><div class="report-metrics">${body}</div></section>`;
}
export async function renderNativeReports({api,project,container,state,isCurrent=()=>true,headingActions}){
 const token=Symbol();tokens.set(container,token);let generation=0;
 const mounted=()=>container.isConnected&&tokens.get(container)===token&&isCurrent();
 if(headingActions)headingActions.replaceChildren();
 async function draw(){
  if(!mounted())return;const revision=++generation,current=()=>mounted()&&revision===generation,tab=nativeReportState(state);
  const date=(name,title,value)=>`<label>${title}<input type="date" ${name} value="${escape(value)}" required></label>`;
  container.innerHTML=`<div class="tabs report-tabs"><button type="button" data-mode="day" class="${!state.range?'primary':''}" aria-pressed="${!state.range}">اليوم</button><button type="button" data-mode="range" class="${state.range?'primary':''}" aria-pressed="${!!state.range}">الفترة</button></div><section class="panel report-date-panel"><h3>${state.range?'تقرير الفترة':'تقرير يوم واحد'}</h3><div class="op-chips report-presets">${(state.range?[['week','آخر 7 أيام'],['month','هذا الشهر']]:[['today','اليوم'],['yesterday','أمس']]).map(([id,label])=>`<button type="button" class="op-chip" data-preset="${id}">${label}</button>`).join('')}</div><div class="native-report-dates ${state.range?'is-range':''}">${date('data-start',state.range?'من':'التاريخ',tab.start)}${state.range?date('data-end','إلى',tab.end):''}</div><label class="report-filter">نوع العمليات<button type="button" class="outline native-report-filter" data-report-filter>${icon('filter',20)}<span>${tab.type==='الجميع'?'كل العمليات':escape(tab.type)}</span></button></label><p class="muted small">يطبّق الاختيار على الإحصائيات والسجل معًا.</p></section><div data-summary>${listSkeleton('جارٍ تحميل التقرير')}</div><h2 data-report-heading hidden>سجل العمليات</h2><section data-days></section>`;
  container.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{if(current()){state.range=button.dataset.mode==='range';void draw();}});
  container.querySelectorAll('[data-preset]').forEach(button=>button.onclick=()=>{if(current()){reportPreset(state,button.dataset.preset);void draw();}});
  for(const [selector,key] of [['[data-start]','start'],['[data-end]','end']])container.querySelector(selector)?.addEventListener('change',event=>{if(current()&&event.target.value){tab[key]=event.target.value;if(!state.range)tab.end=tab.start;void draw();}});
  container.querySelector('[data-report-filter]').onclick=()=>{
   if(!current()||container.querySelector('dialog[open]'))return;const dialog=document.createElement('dialog');dialog.className='native-report-filter-dialog';
   dialog.innerHTML=`<h2>تصفية حسب نوع العملية</h2><div role="group">${NATIVE_REPORT_FILTERS.map(type=>`<button type="button" class="outline" data-filter="${type}" aria-pressed="${type===tab.type}">${type==='الجميع'?'كل العمليات':type}</button>`).join('')}</div><button type="button" class="outline" data-close>إلغاء</button>`;
   container.append(dialog);dialog.showModal();dialog.querySelector('[data-close]').onclick=()=>dialog.remove();dialog.addEventListener('cancel',event=>{event.preventDefault();dialog.remove();});
   dialog.querySelectorAll('[data-filter]').forEach(button=>button.onclick=()=>{if(current()){tab.type=button.dataset.filter;dialog.remove();void draw();}});
  };
  try{
   const report=await loadNativeReport(api,project.id,reportPeriod(tab.start,tab.end,!!state.range),tab.type);if(!current())return;
   container.querySelector('[data-summary]').innerHTML=nativeReportSummary(report);const heading=container.querySelector('[data-report-heading]');heading.hidden=false;heading.textContent=tab.type==='صافي الربح'?'الحركات المؤثرة في صافي الربح':tab.type==='الجميع'?'سجل العمليات':'سجل · '+tab.type;
   const days=container.querySelector('[data-days]');days.innerHTML='<div data-report-rows></div><button class="outline" data-report-more>عرض المزيد من العمليات</button>';const list=days.querySelector('div'),more=days.querySelector('button');let offset=0;
   const append=()=>{if(!current())return;const until=Math.min(report.rows.length,offset+50);list.insertAdjacentHTML('beforeend',report.rows.slice(offset,until).map(row=>`<article class="panel report-operation" data-report-operation><h3>${escape(row.title)}</h3><p class="muted small"><bdi>${escape(row.at)}</bdi></p><strong class="${row.amount<0?'negative':''}">${escape(money(row.amount,2))}</strong>${tab.type==='صافي الربح'?`<div class="op-row"><span>الأثر في صافي الربح</span><b class="${row.impact<0?'negative':'positive'}">${escape(money(row.impact,2))}</b></div>`:''}</article>`).join(''));offset=until;more.hidden=offset>=report.rows.length;};more.onclick=append;append();if(!report.rows.length)list.innerHTML='<p class="muted">لا توجد عمليات مؤكدة.</p>';
  }catch(error){if(current()){container.querySelector('[data-summary]').innerHTML='<section class="panel"><p role="alert"></p><button class="outline" data-retry-report>إعادة المحاولة</button></section>';container.querySelector('[role=alert]').textContent=error?.message||'تعذر تحميل التقرير؛ أعد المحاولة';container.querySelector('[data-retry-report]').onclick=draw;}}
 }
 await draw();
}
