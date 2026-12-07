import {escape,money} from './ui.js';
import {loadSharedReport} from './shared-report.js';
import {reportPeriod} from './reports.js';
import {palestineDate} from './financial.js';
import {decimalSum} from './decimal-sum.js';
import {partnerProfitSummary} from './partner-profit-summary.js';
import {openPartnerBalance} from './partner-balance-ui.js';

const row=(label,value)=>`<div class="row"><span>${escape(label)}</span><b>${escape(value)}</b></div>`;

export function renderViewerOverview({api,project,container,isCurrent,day=palestineDate()}){
 if(!isCurrent())return;
 const month=day.slice(0,7);
 const start=month+'-01';
 const end=new Date(Date.UTC(Number(day.slice(0,4)),Number(day.slice(5,7)),0)).toISOString().slice(0,10);
 const period=reportPeriod(start,end,true);
 container.innerHTML='<section class="panel viewer-overview"><h2>ملخص هذا الشهر</h2><div data-viewer-month></div></section><section class="panel viewer-overview"><h2>أرباح الشركاء</h2><div data-viewer-profits></div></section>';
 const current=host=>isCurrent()&&host.isConnected&&container.contains(host);
 async function load(host,read,render){
  if(!current(host))return;
  host.innerHTML='<p class="muted" role="status">جارٍ التحميل…</p>';
  try{
   const value=await read();
   if(current(host))render(value);
  }catch{
   if(!current(host))return;
   host.innerHTML='<p role="alert">تعذر تحميل البيانات المؤكدة.</p><button class="outline" type="button">إعادة المحاولة</button>';
   host.querySelector('button').onclick=()=>load(host,read,render);
  }
 }
 const monthly=container.querySelector('[data-viewer-month]');
 void load(monthly,()=>loadSharedReport(api,project.id,period),({summary})=>{
  monthly.innerHTML=`<details><summary class="row"><span>مبيعات هذا الشهر</span><b>${escape(money(summary.sales,2))}</b></summary>
   ${row('المصاريف واليوميات',money(decimalSum([summary.expenses,summary.wages]),2))}
   ${row('صافي ربح الشهر',money(summary.net,2))}</details>`;
 });
 const profits=container.querySelector('[data-viewer-profits]');
 void load(profits,async()=>{
  const snapshot=await api.financeState(project.id);
  if(!Number.isSafeInteger(snapshot?.revision)||snapshot.revision<0||!snapshot.state||!Array.isArray(snapshot.state.partners??[]))throw Error('INVALID_PARTNER_SNAPSHOT');
  return partnerProfitSummary(snapshot,project,day);
 },({rows,latestApproval})=>{
  profits.innerHTML=(rows.map(partner=>`<button class="outline row viewer-profit-row" type="button" data-viewer-profit="${escape(partner.id)}"><span>${escape(partner.name)}</span><b>${partner.awaitingApproval?'بانتظار اعتماد الحسابات':escape(money(partner.displayed))}</b></button>`).join('')||'<p class="muted">لا يوجد شركاء حاليون.</p>')
   +(latestApproval?`<p class="muted">آخر فترة معتمدة <bdi>${escape(latestApproval.start)}</bdi> إلى <bdi>${escape(latestApproval.end)}</bdi></p>`:'<p class="muted">لا توجد فترة معتمدة حتى الآن.</p>');
  profits.querySelectorAll('[data-viewer-profit]').forEach(button=>button.onclick=()=>{
   if(current(profits))openPartnerBalance({api,projectId:project.id,partnerId:button.dataset.viewerProfit,isCurrent:()=>current(profits)&&button.isConnected});
  });
 });
}
