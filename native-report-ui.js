import {escape,money,timestamp} from './ui.js';
import {openDebtDetails} from './debt-details-ui.js';
import {normalizeDebtSnapshot} from './debt-model.js';
import {openOwnerOperationDetails} from './owner-operation-details-ui.js';
import {icon} from './icons.js';
import {reportPeriod} from './reports.js';
import {loadNativeReport,NATIVE_REPORT_FILTERS} from './native-report.js';
import {nativeReportState,reportPreset,shiftReportDay} from './native-report-state.js';
import {palestineDate} from './financial.js';
import {listSkeleton} from './primary-page-ui.js';
const tokens=new WeakMap();
const PAGE_SIZE=50;

function bindReportExport(host,{report,project,current}){
 const {from,to}=report.period;
 const title='تقرير '+(project.name||'SharikX2');
 const metrics=[...host.parentElement.querySelectorAll('.report-metric')].map(metric=>
  [metric.querySelector('small').textContent,metric.querySelector('strong').textContent].join(' · '));
 const lines=[title,`${from} — ${to} · ${report.filter==='الجميع'?'كل العمليات':report.filter}`,'',...metrics,'','سجل العمليات'];
 for(const row of report.rows)lines.push(`${row.at} · ${String(row.title).replace(/[\r\n]+/g,' ')} · ${money(row.amount,2)}`);
 const text=lines.join('\n'),filename=`SharikX2-report-${from}-${to}.txt`;
 const file=typeof File==='function'?new File(['\uFEFF',text],filename,{type:'text/plain'}):new Blob(['\uFEFF',text],{type:'text/plain'});
 const share=host.querySelector('[data-report-share]'),download=host.querySelector('[data-report-download]'),status=host.querySelector('[data-export-status]');
 let fileSupported=false;
 try{fileSupported=typeof File==='function'&&navigator.canShare?.({files:[file]})===true;}catch{}
 share.hidden=typeof navigator.share!=='function';
 share.onclick=async()=>{
  if(!current()||share.disabled)return;
  status.textContent='';share.disabled=true;
  try{await navigator.share(fileSupported?{title,files:[file]}:{title,text});}
  catch(error){if(current()&&error?.name!=='AbortError')status.textContent='تعذرت المشاركة. يمكنك تنزيل التقرير.';}
  finally{if(current())share.disabled=false;}
 };
 download.onclick=()=>{
  if(!current())return;
  const url=URL.createObjectURL(file),link=document.createElement('a');
  link.href=url;link.download=filename;host.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 };
}
const metric=(title,value,tone='')=>`<div class="report-metric ${tone}"><small>${escape(title)}</small><strong>${escape(money(value,2))}</strong></div>`;

export function openReportMovement({api,projectId,container,row,showImpact=false,isCurrent}){
 if(!row||!isCurrent()||container.querySelector('dialog[open]'))return;
 const dialog=container.ownerDocument.createElement('dialog');
 dialog.className='native-report-movement-dialog';
 dialog.setAttribute('aria-label','تفاصيل الحركة');
 dialog.innerHTML=`<h2>تفاصيل الحركة</h2><h3>${escape(row.title)}</h3><div class="report-metrics">
 <div class="report-metric"><small>التاريخ والوقت</small><bdi>${escape(row.at)}</bdi></div>
 ${row.kind?`<div class="report-metric"><small>نوع الحركة</small><b>${escape(row.kind)}</b></div>`:''}
 ${metric('المبلغ في التقرير',row.amount,row.amount<0?'negative':'')}
 ${showImpact?metric('الأثر في صافي الربح',row.impact,row.impact<0?'negative':'positive'):''}
 </div><div class="actions">${row.operation?`<button type="button" class="primary" data-open-record>${row.operation.returnId?'عرض المرتجع':'عرض تفاصيل العملية'}</button>`:''}${row.ledger?'<button type="button" class="outline" data-open-ledger>عرض كشف الحساب</button>':''}<button type="button" class="outline" data-close-movement>إغلاق</button></div>`;
 const current=()=>container.isConnected&&dialog.isConnected&&dialog.open&&isCurrent();
 const previous=document.activeElement;
 const close=()=>{observer.disconnect();dialog.remove();if(previous?.isConnected&&isCurrent())previous.focus();};
 const observer=new MutationObserver(()=>{if(!current())close();});
 dialog.querySelector('[data-close-movement]').onclick=close;
 dialog.querySelector('[data-open-record]')?.addEventListener('click',()=>{
  if(current())openOwnerOperationDetails({api,projectId,owner:dialog,...row.operation,isCurrent:current});
 });
 const ledgerButton=dialog.querySelector('[data-open-ledger]');
 if(ledgerButton){
  const alert=document.createElement('p');alert.setAttribute('role','alert');dialog.append(alert);
  ledgerButton.onclick=async()=>{
   if(!current()||ledgerButton.disabled)return;
   ledgerButton.disabled=true;alert.textContent='';
   try{
    const {kind,id}=row.ledger;
    const snapshot=await api.debts(projectId);
    if(!current())return;
    const person=normalizeDebtSnapshot(snapshot,kind).rows.find(person=>person.id===id);
    if(!person)throw Error();
    await openDebtDetails({api,container:dialog,projectId,kind,person,mode:'viewer',isCurrent:current});
   }catch{if(current())alert.textContent='تعذر فتح كشف الحساب المرتبط.';}
   finally{if(current())ledgerButton.disabled=false;}
  };
 }
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 container.append(dialog);dialog.showModal();
 observer.observe(container.ownerDocument.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
}

function reportControls(tab,range){
 const today=palestineDate(),yesterday=shiftReportDay(today,-1);
 const title=range?'تقرير الفترة':tab.start===today?'تقرير اليوم':tab.start===yesterday?'تقرير أمس':'تقرير يوم محدد';
 const presets=range?[['week','آخر 7 أيام'],['month','هذا الشهر'],['custom','فترة مخصصة']]:[['today','اليوم',tab.start===today],['yesterday','أمس',tab.start===yesterday]];
 const date=(name,label,value)=>`<label class="native-report-date" aria-label="${label}"><span aria-hidden="true">${range?label:''}</span><bdi dir="ltr" aria-hidden="true">${escape(value)}</bdi>${icon('calendar',20)}<input type="date" aria-label="${label}" ${name} value="${escape(value)}" required></label>`;
 return `<div class="tabs report-tabs"><button type="button" data-mode="day" class="${range?'':'primary'}" aria-pressed="${!range}">${icon('calendar',20)} يوم واحد</button><button type="button" data-mode="range" class="${range?'primary':''}" aria-pressed="${range}">${icon('calendar',20)} فترة</button></div>
 <section class="panel report-date-panel"><h3>${title}</h3><div class="op-chips report-presets">${presets.map(([id,label,selected])=>`<button type="button" class="op-chip${selected?' on':''}" data-preset="${id}"${range?'':` aria-pressed="${!!selected}"`}>${label}</button>`).join('')}</div>
 <div class="native-report-dates ${range?'is-range':''}">${date('data-start',range?'من':'التاريخ',tab.start)}${range?date('data-end','إلى',tab.end):''}</div>
 <div class="report-filter"><span>نوع العمليات</span><button type="button" class="outline native-report-filter" data-report-filter>${icon('filter',20)}<span>${tab.type==='الجميع'?'كل العمليات':escape(tab.type)}</span></button></div>
 <p class="muted small">يطبّق الاختيار على الإحصائيات والسجل معًا.</p></section>`;
}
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
export async function renderNativeReports({api,project,container,state,isCurrent=()=>true,headingActions,pendingCount=0,onPending}){
 const token=Symbol();tokens.set(container,token);let generation=0;
 const mounted=()=>container.isConnected&&tokens.get(container)===token&&isCurrent();
 if(headingActions)headingActions.replaceChildren();
 async function draw(){
  if(!mounted())return;const revision=++generation,current=()=>mounted()&&revision===generation,tab=nativeReportState(state);
  container.classList.add('native-report-page');
  container.innerHTML=`${reportControls(tab,!!state.range)}${pendingCount&&onPending?`<section class="panel report-pending"><p class="muted small">في ${pendingCount} حركة بانتظار المزامنة خارج التقرير المؤكّد.</p><button type="button" class="outline" data-report-pending>عرض العمليات المنتظرة</button></section>`:''}<div data-summary aria-live="polite">${listSkeleton('جارٍ تحميل التقرير',3)}</div><h2 data-report-heading hidden>سجل العمليات</h2><section data-days></section>`;
  container.querySelector('[data-report-pending]')?.addEventListener('click',()=>{if(current())onPending();});
  container.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{if(current()){state.range=button.dataset.mode==='range';void draw();}});
  container.querySelectorAll('[data-preset]').forEach(button=>button.onclick=()=>{
   if(!current())return;
   if(button.dataset.preset==='custom'){
    const start=container.querySelector('[data-start]');
    start.focus();
    try{start.showPicker?.();}catch{/* The focused native date field remains available. */}
    return;
   }
   reportPreset(state,button.dataset.preset);void draw();
  });
  for(const [selector,key] of [['[data-start]','start'],['[data-end]','end']])container.querySelector(selector)?.addEventListener('change',event=>{if(current()&&event.target.value){tab[key]=event.target.value;if(!state.range)tab.end=tab.start;void draw();}});
  container.querySelector('[data-report-filter]').onclick=()=>{
   if(!current()||container.querySelector('dialog[open]'))return;const dialog=document.createElement('dialog');dialog.className='native-report-filter-dialog';
   dialog.innerHTML=`<h2>تصفية حسب نوع العملية</h2><div role="group">${NATIVE_REPORT_FILTERS.map(type=>`<button type="button" class="outline" data-filter="${type}" aria-pressed="${type===tab.type}">${type==='الجميع'?'كل العمليات':type}</button>`).join('')}</div><button type="button" class="outline" data-close>إلغاء</button>`;
   container.append(dialog);dialog.showModal();dialog.querySelector('[data-close]').onclick=()=>dialog.remove();dialog.addEventListener('cancel',event=>{event.preventDefault();dialog.remove();});
   dialog.querySelectorAll('[data-filter]').forEach(button=>button.onclick=()=>{if(current()){tab.type=button.dataset.filter;dialog.remove();void draw();}});
  };
  try{
   const report=await loadNativeReport(api,project.id,reportPeriod(tab.start,tab.end,!!state.range),tab.type);if(!current())return;
   const {from,to,range}=report.period;
   const period=`<bdi dir="ltr">${escape(from)}</bdi>${range?` إلى <bdi dir="ltr">${escape(to)}</bdi>`:''}`;
   container.querySelector('[data-summary]').innerHTML=`<div class="report-read-status muted small"><span>بيانات مؤكدة · ${period}</span><span>آخر تحميل <bdi>${escape(timestamp(new Date().toISOString()))}</bdi></span></div>`+nativeReportSummary(report)+`<div class="actions report-export"><button type="button" class="outline" data-report-download>تنزيل التقرير</button><button type="button" class="outline" data-report-share hidden>مشاركة التقرير</button><p role="status" data-export-status></p></div>`;
   bindReportExport(container.querySelector('.report-export'),{report,project,current});
   const heading=container.querySelector('[data-report-heading]');heading.hidden=false;heading.textContent=tab.type==='صافي الربح'?'الحركات المؤثرة في صافي الربح':tab.type==='الجميع'?'سجل العمليات':'سجل · '+tab.type;
   const days=container.querySelector('[data-days]');
   days.innerHTML='<div data-report-rows></div><button class="outline" data-report-more>عرض المزيد من العمليات</button>';
   const list=days.querySelector('div'),more=days.querySelector('button'),showImpact=tab.type==='صافي الربح';
   let offset=0;
   list.onclick=event=>{
    const button=event.target.closest('[data-report-operation]');
    if(button&&current())openReportMovement({api,projectId:project.id,container,row:report.rows[Number(button.dataset.reportOperation)],showImpact,isCurrent:current});
   };
   const append=limit=>{
    if(!current())return;
    const until=Math.min(report.rows.length,limit);
    list.insertAdjacentHTML('beforeend',report.rows.slice(offset,until).map((row,index)=>`<button type="button" class="panel report-operation" data-report-operation="${offset+index}">
     <span class="report-operation-name"><b>${escape(row.title)}</b><small class="muted"><bdi>${escape(row.at)}</bdi></small></span>
     <strong class="${row.amount<0?'negative':''}">${escape(money(row.amount,2))}</strong>
     ${showImpact?`<span class="op-row report-operation-impact"><span>الأثر في صافي الربح</span><b class="${row.impact<0?'negative':'positive'}">${escape(money(row.impact,2))}</b></span>`:''}
    </button>`).join(''));
    offset=until;more.hidden=offset>=report.rows.length;
   };
   const browseKey=JSON.stringify([project.id,from,to,range,tab.type]);
   if(state.browse?.key!==browseKey)state.browse={key:browseKey,limit:PAGE_SIZE};
   more.onclick=()=>{if(current()){state.browse.limit=offset+PAGE_SIZE;append(state.browse.limit);}};
   append(state.browse.limit);
   if(!report.rows.length)list.innerHTML='<p class="muted">لا توجد عمليات مؤكدة.</p>';
  }catch(error){if(current()){container.querySelector('[data-summary]').innerHTML='<section class="panel"><p role="alert"></p><button class="outline" data-retry-report>إعادة المحاولة</button></section>';container.querySelector('[role=alert]').textContent=error?.message||'تعذر تحميل التقرير؛ أعد المحاولة';container.querySelector('[data-retry-report]').onclick=draw;}}
 }
 await draw();
}
