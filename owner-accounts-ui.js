import {openOwnerAccountStatement} from './owner-account-statement-ui.js';
import {escape,money} from './ui.js';
import {homeStatistics} from './home-statistics.js';
import {REPORT_SOURCE,sharedReport} from './shared-report.js';
import {decimalProduct,decimalSum} from './decimal-sum.js';
import {ownerApprovalAvailability} from './owner-approval-availability.js';
import {palestineDate} from './financial.js';
import {icon} from './icons.js';
import {listSkeleton} from './primary-page-ui.js';

const versions=new WeakMap();
const amount=value=>{if(!['string','number'].includes(typeof value)||String(value).trim()===''||!Number.isFinite(Number(value)))throw Error('بيانات الحسابات غير مكتملة');return money(value,2);};
const tile=(label,value,tone='',action='')=>{
 const formatted=amount(value),tag=action?'button':'article';
 const attributes=action?` type="button" ${action}`:'';
 return `<${tag}${attributes} class="op-card owner-account-tile"><small class="muted">${escape(label)}</small><strong class="${tone} ${formatted.length>14?'owner-amount-compact':''}">${escape(formatted)}</strong></${tag}>`;
};
const formula=[
 ['liquidity','السيولة',''],['customers','ديون الزبائن','+'],
 ['inventory','قيمة البضاعة','+'],['suppliers','ديون الموردين','−']
];
const formulaMarkup=()=>`<div class="account-formula" role="group" aria-label="مكوّنات صافي قيمة المشروع">${formula.map(([section,label,sign])=>`${sign?`<span aria-hidden="true">${sign}</span>`:''}<button type="button" data-account-section-link="${section}">${label}</button>`).join('')}</div>`;
export async function renderOwnerAccounts({container,api,project,state,isCurrent=()=>true,onApprove,onHistory,onCustomers,onSuppliers,onManage,onTransfer,onEditAccount,localMode=false,pendingAccounts}){
 const token=Symbol();versions.set(container,token);
 const current=()=>container.isConnected&&versions.get(container)===token&&isCurrent();if(!current())return;
 try{
  if(state.project_id!==project.id)throw Error('الحسابات لا تخص المحل الحالي');
  const s=state.profit?.summary;
  if(!s){container.innerHTML='<p class="muted">أرقام الحسابات تظهر بعد تجهيز محلك.</p>';return;}
  if(!Array.isArray(s.accounts))throw Error('بيانات الحسابات غير مكتملة');
  const pendingNames=new Map((pendingAccounts||[]).filter(row=>row.action==='account_rename').map(row=>[row.values.account_id,row.values.name]));
  const approval=ownerApprovalAvailability(state);
  const ready=approval.available&&!localMode;
  const day=palestineDate(),from=day.slice(0,8)+'01';
  let saleValue=s.inventory_sale_value??null;
  if(saleValue===null&&Array.isArray(state.stock?.products))try{saleValue=decimalSum(state.stock.products.map(({product})=>decimalProduct(product.quantity_pieces,product.default_sale_price)));}catch{}
  const net=amount(s.net_project_value);
  const retained=state.profit?.approval_plan;
  const retainedMarkup=state.retained_rate!=null&&state.retained_cap!=null
   ?`<section class="op-card owner-retained"><div class="op-row"><span>النسبة</span><b><bdi>${escape(state.retained_rate)}%</bdi></b></div><div class="op-row"><span>السقف</span><b>${escape(amount(state.retained_cap))}</b></div>${retained?.retained!=null?`<div class="op-row"><span>المتجمع للمحل</span><b class="positive">${escape(amount(retained.retained))}</b></div>`:''}</section>`
   :'<p class="muted small">تفاصيل حصة المحل غير متاحة في هذه القراءة</p>';
  container.innerHTML=`<article class="op-card owner-value"><small class="muted">صافي قيمة المشروع</small><strong class="${Number(s.net_project_value)<0?'negative':''} ${net.length>14?'owner-value-compact':''}">${escape(net)}</strong>${formulaMarkup()}${Number(s.supplier_credit)>0?`<p class="muted small">ويُضاف رصيدك الدائن عند الموردين: ${escape(amount(s.supplier_credit))}</p>`:''}</article>
    <section data-owner-daily><h2>ملخص اليوم</h2>${listSkeleton('جارٍ تحميل ملخص اليوم',2)}</section>
    <section class="owner-account-section"><h2>الديون الحالية</h2><div class="owner-account-grid">${tile('ديون لك على الزبائن',s.customer_debt,'','data-owner-customers data-account-section="customers"')}${tile('ديون عليك للموردين',s.supplier_debt,'negative','data-owner-suppliers data-account-section="suppliers"')}</div></section>
    <section class="op-card owner-liquidity" data-account-section="liquidity" tabindex="-1">
     <h2>السيولة</h2>
     <div class="op-row owner-liquidity-total"><span class="muted">إجمالي السيولة</span><strong>${escape(amount(s.liquidity))}</strong></div>
     <div class="owner-liquidity-list">${s.accounts.map(account=>`<article class="owner-liquidity-entry">
       <button type="button" class="owner-liquidity-row" data-account-statement="${escape(account.id)}" aria-label="حركات حساب ${escape(account.name)}"><b>${escape(account.name)}</b><span class="${Number(account.balance)<0?'negative':''}">${localMode?'الرصيد المحفوظ':'الرصيد الحالي'}: <bdi>${escape(amount(account.balance))}</bdi></span>${pendingNames.has(account.id)?`<small class="muted">اسم بانتظار المزامنة: ${escape(pendingNames.get(account.id))}</small>`:''} </button>
       <div class="owner-liquidity-actions">${onEditAccount?`<button type="button" class="outline" data-owner-edit-account="${escape(account.id)}" aria-label="تعديل اسم ${escape(account.name)}">${icon('edit',20)}</button>`:''}
       ${onTransfer&&s.accounts.length>1?`<button type="button" class="outline" data-owner-transfer="${escape(account.id)}" aria-label="تحويل من ${escape(account.name)}">${icon('transfer',20)}</button>`:''}</div></article>`).join('')}</div>
     <div class="owner-liquidity-footer">${onManage?'<button type="button" class="outline" data-owner-manage-accounts>إدارة حسابات الدفع</button>':''}
     <button type="button" class="outline" data-owner-statement>كشف الحساب وحركة الحسابات</button></div>
    </section>
    <section class="owner-account-section" data-account-section="inventory" tabindex="-1"><h2>البضاعة الحالية</h2><div class="owner-account-grid">${tile('بسعر الشراء',s.inventory_cost)}${saleValue===null?'<article class="op-card owner-account-tile"><small class="muted">بسعر البيع</small><strong>—</strong></article>':tile('بسعر البيع',saleValue)}</div></section>
    <section data-owner-month><h2>الأرباح والخسائر للشهر الحالي</h2><p class="muted small">الفترة <bdi>${from}</bdi> إلى <bdi>${day}</bdi></p><p role="status">جارٍ تحميل ملخص الشهر…</p></section>
    <h2>حصة المحل من الأرباح</h2>${retainedMarkup}
    <section class="op-card owner-approval-section"><h2>اعتماد حسابات الفترة</h2><p class="muted small">${escape(approval.status)}</p><button type="button" class="primary" data-owner-approve ${ready?'':'disabled'}>${escape(approval.label)}</button><button type="button" class="outline" data-owner-approvals>سجل الاعتمادات وتصدير التقرير</button></section>`;
  for(const [selector,action] of [['[data-owner-customers]',onCustomers],['[data-owner-suppliers]',onSuppliers],['[data-owner-approve]',onApprove],['[data-owner-approvals]',onHistory]])container.querySelector(selector).onclick=()=>{if(current())action?.();};
  container.querySelectorAll('[data-account-section-link]').forEach(button=>button.onclick=()=>{
   if(!current())return;
   const target=container.querySelector(`[data-account-section="${button.dataset.accountSectionLink}"]`);
   target?.focus({preventScroll:true});
   target?.scrollIntoView({block:'start'});
  });
  container.querySelector('[data-owner-manage-accounts]')?.addEventListener('click',()=>{if(current())onManage?.();});
  container.querySelectorAll('[data-owner-transfer]').forEach(button=>button.onclick=()=>{if(current())onTransfer?.(button.dataset.ownerTransfer);});
  container.querySelectorAll('[data-owner-edit-account]').forEach(button=>button.onclick=()=>{if(current())onEditAccount?.(button.dataset.ownerEditAccount);});
  const showStatement=accountId=>{if(current())openOwnerAccountStatement({owner:container,api,project,state,accountId,isCurrent:current,localMode,pendingAccounts});};
  container.querySelector('[data-owner-statement]').onclick=()=>showStatement('');
  container.querySelectorAll('[data-account-statement]').forEach(button=>button.onclick=()=>showStatement(button.dataset.accountStatement));
  const daily=container.querySelector('[data-owner-daily]'),monthly=container.querySelector('[data-owner-month]');
  try{
   if(localMode){
    daily.innerHTML='<h2>ملخص اليوم</h2><p class="muted">اتصل بالإنترنت لتحديث ملخص اليوم.</p>';
    monthly.innerHTML='<h2>الأرباح والخسائر للشهر الحالي</h2><p class="muted">اتصل بالإنترنت لتحميل ملخص الشهر.</p>';
    return;
   }
   // Share the six native reads across daily and monthly summaries.
   const entries=await Promise.all(REPORT_SOURCE.map(async([key,table,select])=>[key,await api.allRows(table,project.id,select)]));
   if(!current())return;
   const source=Object.fromEntries(entries),totals=homeStatistics(source,s,day);
   const month=sharedReport(source,{from,to:day,range:true},'الجميع').summary;
   daily.innerHTML=`<h2>ملخص اليوم</h2><div class="owner-account-grid">${tile('مبيعات اليوم',totals.sales)}${tile('مصاريف اليوم',totals.expenses,'negative')}${tile('تكلفة البضاعة المباعة',totals.cost)}${tile('صافي ربح اليوم',totals.net,totals.net<0?'negative':'positive')}</div><p class="muted small">صافي ربح اليوم = المبيعات بعد المرتجعات − تكلفة المباع − المصاريف، وتشمل المصاريف اليوميات وخسائر شطب الديون.${totals.supplierDiscounts?' يشمل الصافي خصومات الموردين وعكسها.':''}</p>`;
   monthly.innerHTML=`<h2>الأرباح والخسائر للشهر الحالي</h2><p class="muted small">الفترة <bdi>${from}</bdi> إلى <bdi>${day}</bdi></p><div class="owner-account-grid">${tile('صافي ربح أو خسارة الشهر',month.net,month.net<0?'negative':'positive')}${tile('مصاريف الشهر',month.expenses,'negative')}</div>`;
  }catch(error){if(current()){
   daily.innerHTML='<h2>ملخص اليوم</h2><p role="alert"></p><p class="muted small">ربح اليوم غير متاح؛ لا نعتبر المبيعات ناقص المصاريف ربحًا دون تكلفة البضاعة والمرتجعات.</p><button class="outline" data-retry-owner-daily>إعادة تحميل ملخص اليوم</button>';
   monthly.innerHTML='<h2>الأرباح والخسائر للشهر الحالي</h2><p class="muted">ملخص الشهر غير متاح حاليًا.</p>';
   daily.querySelector('[role=alert]').textContent=error?.message||'تعذر تحميل ملخص اليوم';
   daily.querySelector('button').onclick=()=>{if(current())void renderOwnerAccounts({container,api,project,state,isCurrent,onApprove,onHistory,onCustomers,onSuppliers,onManage,onTransfer,onEditAccount,localMode,pendingAccounts});};
  }}
 }catch(error){if(current()){container.innerHTML='<p role="alert"></p>';container.querySelector('p').textContent=error.message||'تعذر قراءة الحسابات';}}
}
