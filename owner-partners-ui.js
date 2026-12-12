import {PARTNER_AMENDMENT,partnerMovementAmendable} from './owner-amendment.js';
import {showPartnerBalance,partnerEventMatches} from './owner-partner-statement.js';
import {escape,money} from './ui.js';
import {decimalSum} from './decimal-sum.js';
import {auditTimestamp} from './date-display.js';
import {ownerApprovalAvailability} from './owner-approval-availability.js';
import {offlinePartnerSupported,offlinePartnerProtocols,OFFLINE_SHARES,offlineSharesSupported,offlineSharesProtocol} from './owner-offline-partners.js';
import {approvedWithdrawal,exitBalance} from './owner-partner-movements.js';

const amount=value=>!['string','number'].includes(typeof value)||String(value).trim()===''||!Number.isFinite(Number(value))?'غير محسوب':escape(money(value,2));
const button=(label,attribute)=>`<button type="button" class="outline" ${attribute}>${label}</button>`;
const row=(label,value,tone='',hint='')=>`<div class="partner-detail-row"><span>${label}${hint?`<small class="muted">${hint}</small>`:''}</span><b class="${tone}">${value}</b></div>`;
const nameOf=(state,id)=>(state.profit?.partners||[]).find(person=>person.id===id)?.name||
 (state.partners||[]).find(person=>person.id===id)?.name||'شريك';
const titleOf=kind=>({partner_movement_amendment:'تصحيح حركة شريك',partner_entry:'دخول شريك',shares:'تغيير نسب الشركاء',retained_terms:'تغيير حصة المحل والسقف',exit:'خروج شريك',exit_payment:'دفعة من رصيد شريك خرج',approve:'اعتماد حسابات فترة',capital_increase:'زيادة رأس مال',partner_loan:'ذمة للشريك على المحل',cash_borrowing:'ذمة على الشريك للمحل',profit_withdrawal:'سحب أرباح',capital_return:'رد رأس مال',loan_repayment:'سداد قرض شريك',debt_repayment:'تحصيل ذمة شريك'}[kind]||'حركة شريك');
const filterOf=kind=>({partner_entry:'entries',shares:'shares',retained_terms:'retained',exit:'exits',exit_payment:'exits',approve:'approvals'}[kind]||'balances');
const personalFilter={
 capital_increase:'capital',capital_return:'capital',partner_entry:'capital',profit_withdrawal:'profits',
 partner_loan:'loans',loan_repayment:'loans',cash_borrowing:'loans',debt_repayment:'loans',
 exit:'settlements',exit_payment:'settlements',opening_correction:'settlements',partner_movement_amendment:'settlements'
};
const searchText=value=>String(value??'').normalize('NFKC').replace(/[٠-٩]/g,digit=>String(digit.charCodeAt(0)-1632)).replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآ]/g,'ا').trim().toLowerCase();

function historyAmount(event,values){
 if(event.kind===PARTNER_AMENDMENT){
  const change=event.snapshot;
  return change?`<p>${titleOf(change.original_kind)}</p>${row('المبلغ قبل التصحيح',amount(change.old_amount))}
    ${change.mode==='cancel'?'':row('المبلغ بعد التصحيح',amount(change.new_amount))}<p class="muted small">${escape(change.reason||'')}</p>`:'';
 }
 if(values?.amount==null)return '';
 const amendment=event.latest_amendment;
 if(!amendment)return `<strong>${amount(values.amount)}</strong>`;
 return row('المبلغ الأصلي',amount(values.amount))+
  (amendment.mode==='cancel'?'<p class="muted small">ملغاة</p>':row('المبلغ بعد التصحيح',amount(amendment.new_amount)));
}

export function ownerPartnersMarkup(state,partnerId=null,expanded=false,entryDraft={},offline=false,exitDrafts=new Map()){
 const people=(state.profit?.partners||[]).filter(person=>!person.exited);
 const bridge=state.finance_bridge===1&&state.opening_locked&&!state.local_only&&!offline;
 let body=partnerId?'':'<p class="op-warn small owner-partner-note">ربح الفترة تقديري حتى الاعتماد. سحب الربح يكون من الرصيد المعتمد فقط.</p>';
 if(!partnerId&&bridge&&entryDraft.review_ready)body+=`<section class="op-card"><b>مسودة دخول ${escape(entryDraft.name)}</b>${button('متابعة مراجعة الدخول','data-resume-partner')}</section>`;
 if(state.profit?.allocation_complete!==true)body+='<p class="op-warn small">توجد عمليات قبل تحديد نسب الشركاء أو تحتاج توزيعاً. لا نوزّعها بالنسب الحالية تلقائياً.</p>';
 if(!partnerId&&people.length)body+='<section class="owner-partner-cards" aria-label="حسابات الشركاء">';
 for(const partner of people){
  if(partnerId&&partner.id!==partnerId)continue;
  body+=`<article class="op-card owner-partner-card"><div class="op-row"><h2>${partnerId?'حساب ':''}${escape(partner.name)}</h2><span class="op-pill">ربح <bdi>${escape(partner.share)}%</bdi></span></div><div class="op-row"><small class="muted">${partnerId?'صافي حساب الشريك':'حسابه اليوم'}</small>${partnerId?'<button type="button" class="ghost" data-partner-total-info aria-label="ما معنى صافي حساب الشريك؟">ⓘ</button>':''}</div><strong class="partner-account-total">${partner.total==null?'بانتظار اكتمال المراجعة':amount(partner.total)}</strong>`;
  if(partnerId){
   const optional=(label,key,tone='')=>showPartnerBalance(partner,key,expanded)?row(label,amount(partner[key]),Number(partner[key])>0?tone:''):'';
   const debts=optional('دين خسارة عليه للمحل','debt','negative')+optional('قرض له على المحل','loan_payable')+optional('مبلغ أخذه كدين','cash_debt','negative');
   body+=`<p class="muted small">المبلغ المتاح للسحب يظهر ضمن الأرباح المعتمدة.</p></article><section class="op-card partner-balance-section"><h2>رأس المال</h2>${row('رأس المال المسجّل',amount(partner.capital))}</section>
    <section class="op-card partner-balance-section"><h2>الأرباح</h2><div class="partner-withdrawable">${row('أرباح معتمدة متاحة للسحب',partner.prior_profit==null?'غير محسوب':amount(approvedWithdrawal(partner)),'positive')}
    ${(bridge||offline&&offlinePartnerSupported(state,'profit_withdrawal'))&&approvedWithdrawal(partner)>0?button('سحب ربح معتمد','data-partner-withdraw'):''}</div>
    ${row('ربح الفترة الحالية',amount(partner.period_profit),Number(partner.period_profit)<0?'negative':'positive','تقديري حتى الاعتماد')}
    ${showPartnerBalance(partner,'retained_share',expanded)?row('حصته من رصيد المحل المحتجز',amount(partner.retained_share),'','محسوبة ضمن رصيد الشريك الإجمالي') :''}${optional('ربح محجوز غير متاح للسحب','reserved_profit')}</section>
    ${debts?`<section class="op-card partner-balance-section"><h2>القروض والديون</h2>${debts}${(bridge||offline&&offlinePartnerSupported(state,'loss_debt_repayment'))&&Number(partner.debt)>0?button('تفاصيل دين الخسارة','data-partner-loss'):''}</section>`:''}`;
   if(['retained_share','debt','loan_payable','cash_debt','reserved_profit'].some(key=>!showPartnerBalance(partner,key)))body+=button(expanded?'إخفاء الأرصدة الصفرية':'عرض جميع الأرصدة','data-expand-partner');
   continue;
  }else{
   const debt=decimalSum([partner.debt??'0',partner.cash_debt??'0']);
   if(debt>0)body+=row('دين عليه للمحل',amount(debt),'negative');
   body+=`<div class="partner-card-actions">${button('تفاصيل الشريك',`data-statement="${escape(partner.id)}"`)}${exitDrafts.has(partner.id)?`<small class="muted">مسودة خروج محفوظة</small>${button('متابعة مراجعة الخروج',`data-resume-exit="${escape(partner.id)}"`)}`:''}</div>`;
  }
  body+='</article>';
 }
 if(partnerId){
  const exit=state.profit?.exit_balances?.find(item=>item.partner_id===partnerId);
  if(exit&&!people.some(person=>person.id===partnerId))body+=exitMarkup(state,exit,bridge||offline&&offlinePartnerSupported(state,'exit_payment'));
  return body+((bridge||offline&&exitDrafts.has(partnerId))&&people.length>1&&people.some(person=>person.id===partnerId)?button(exitDrafts.has(partnerId)?'متابعة مراجعة الخروج':'مراجعة خروج الشريك',`data-exit="${escape(partnerId)}"`):'')+'<section data-partner-history></section><button class="primary" data-backp>الرجوع للشركاء</button>';
 }
 if(people.length)body+='</section>';
 if(people.length&&people.every(person=>person.total!=null)){
  const total=decimalSum(people.map(person=>person.total));
  const equal=state.profit?.summary?.net_project_value!=null&&decimalSum([total,-Number(state.profit.summary.net_project_value)])===0;
  body+=`<article class="partner-accounts-sum ${equal?'balanced':''}"><span><b>مجموع حسابات الشركاء</b>${equal?'<small>يساوي قيمة محلك اليوم ✓</small>':''}</span><strong>${amount(total)}</strong></article>`;
 }
 body+=`<div class="owner-partner-terms"><section class="op-card"><h2>حصة المحل من الأرباح</h2>${row('النسبة',`<bdi>${escape(state.retained_rate??'0')}%</bdi>`)}${row('السقف',amount(state.retained_cap??'0'),'','عندما يصل المتجمّع إلى السقف يتوقف الاقتطاع')}${bridge?button('تعديل حصة المحل والسقف','data-retained-terms'):''}</section>
 <section class="op-card"><h2>نسب الربح</h2>${people.map(person=>row(escape(person.name),`<span class="partner-share"><bdi>${escape(person.share)}%</bdi></span>`)).join('')}${bridge||offline&&offlineSharesSupported(state)?button('تغيير نسب الربح باتفاق جديد','data-shares'):''}</section></div>`;
 if(offline&&!bridge)body+='<section data-partner-history></section>';
 if(!people.length)body+='<p class="muted">أكمل الشركاء من قائمة تجهيز محلك.</p>';
 if(bridge){
  const approval=ownerApprovalAvailability(state);
  body+=`<button type="button" class="primary" data-approve ${approval.available?'':'disabled'}>${approval.label}</button><p class="muted small">${escape(approval.status)}</p><section data-partner-history></section>`;
 }
 return body;
}

function exitMarkup(state,exit,canPay,link=false){
 const remaining=exitBalance(exit),id=escape(exit.partner_id);
 return `<article class="op-card partner-exit-card"><h3>${escape(nameOf(state,exit.partner_id))}</h3>
 ${row('استحقاق الخروج',amount(exit.entitlement))}${row(Number(exit.entitlement)<0?'المحصّل من الشريك':'المدفوع للشريك',amount(exit.paid==null?null:Math.abs(Number(exit.paid))))}
 ${row(remaining===null?'الرصيد المتبقي':remaining<0?'المتبقي للمحل على الشريك':remaining>0?'المتبقي للشريك على المحل':'تمت التسوية',remaining===null?'غير محسوب':amount(Math.abs(remaining)))}
 ${link?button('حساب الشريك السابق',`data-exited-statement="${id}"`):''}
 ${remaining&&canPay?button(remaining<0?'تسجيل تحصيل من الشريك':'تسجيل دفعة للشريك',`data-exit-pay="${id}"`):''}</article>`;
}

export function renderOwnerPartnerHistory(container,state,{partnerId=null,filter='all',onFilter,onExitPayment,onExitedStatement,onAmend,pending=[],offline=false,review='' }={}){
 const filters=partnerId?[['all','الكل'],['capital','رأس المال'],['profits','الأرباح'],['loans','القروض والديون'],['settlements','التسويات']]:
  [['all','الكل'],['entries','دخول شريك'],['shares','نسب الشركاء'],['retained','حصة المحل'],['balances','الذمم والحركات'],['exits','خروج الشركاء'],['approvals','الاعتمادات']];
 const events=(state.finance_events||[]).filter(event=>partnerEventMatches(event,partnerId));
 const queued=pending.filter(row=>row.action===OFFLINE_SHARES?!partnerId||row.values.shares.some(share=>share.id===partnerId):offlinePartnerProtocols[row.action]&&(!partnerId||row.values.partner_id===partnerId));
 if(partnerId&&!events.length&&!queued.length){container.innerHTML='<h2>سجل الشريك</h2><p class="muted">لم تُسجّل حركات لهذا الشريك بعد.</p>';return;}
 container.innerHTML=`<h2>${partnerId?'سجل الشريك':'سجل الشركاء'}</h2>${partnerId?'<input type="search" data-partner-event-search placeholder="ابحث بنوع الحركة أو المبلغ أو التاريخ" aria-label="ابحث بنوع الحركة أو المبلغ أو التاريخ">':''}<div class="op-chips scroll">${filters.map(([id,title])=>`<button type="button" class="op-chip ${id===filter?'on':''}" data-partner-filter="${id}" aria-pressed="${id===filter}">${title}</button>`).join('')}</div><div data-partner-events></div>`;
 const results=container.querySelector('[data-partner-events]');
 const search=container.querySelector('[data-partner-event-search]');
 function draw(value){
  const cards=[];
  const query=searchText(search?.value);
  for(const {action,values,recorded_at} of queued){
   if(action===OFFLINE_SHARES){
    if(value!=='all'&&value!=='shares'&&!(partnerId&&value==='profits'))continue;
    const shares=values.shares.filter(share=>!partnerId||share.id===partnerId);
    const changes=shares.map(share=>nameOf(state,share.id)+' '+values.expected_shares[share.id]+'% ← '+share.share+'%');
    if(query&&!searchText([offlineSharesProtocol.label,...changes,auditTimestamp(recorded_at)].join(' ')).includes(query))continue;
    cards.push(`<article class="op-card" data-pending-partner-movement><b>${offlineSharesProtocol.label}</b>
     ${changes.map(change=>`<small>${escape(change)}</small>`).join('')}<small class="muted">${escape(auditTimestamp(recorded_at))} · ${review?'تحتاج مراجعة':'بانتظار المزامنة'}</small></article>`);
    continue;
   }
   const title=offlinePartnerProtocols[action].label,name=nameOf(state,values.partner_id);
   const type=action.endsWith('_debt_repayment')||action==='cash_borrowing'?'loans':personalFilter[action];
   if(value!=='all'&&(partnerId?type:filterOf(action))!==value)continue;
   if(query&&!searchText([title,name,values.amount,auditTimestamp(recorded_at)].join(' ')).includes(query))continue;
   cards.push(`<article class="op-card" data-pending-partner-movement><b>${escape(title)}</b><span>${escape(name)}</span><strong>${amount(values.amount)}</strong>
    <small class="muted">${escape(auditTimestamp(recorded_at))} · ${review?'تحتاج مراجعة':'بانتظار المزامنة'}</small></article>`);
  }
  if(!partnerId&&(value==='all'||value==='exits'))for(const exit of state.profit?.exit_balances||[]){
   cards.push(exitMarkup(state,exit,(!offline&&state.finance_bridge===1&&state.opening_locked&&!state.local_only)||offline&&offlinePartnerSupported(state,'exit_payment'),true));
  }
  for(const event of events){
   if(value!=='all'&&(partnerId?personalFilter[event.kind]:filterOf(event.kind))!==value)continue;
   const values=event.snapshot?.review?.values;
   const title=event.kind===PARTNER_AMENDMENT&&event.snapshot?.mode==='cancel'?'إلغاء حركة شريك':titleOf(event.kind);
   const amendment=event.latest_amendment;
   const terms=[title,event.occurred_at,auditTimestamp(event.occurred_at),values?.amount,amendment?.new_amount,
    amendment?.mode==='cancel'?'ملغاة':'',event.kind===PARTNER_AMENDMENT?event.snapshot?.reason:''];
   if(query&&!searchText(terms.join(' ')).includes(query))continue;
   cards.push(`<article class="op-card"><b>${title}</b>${event.partner_id?`<span>${escape(nameOf(state,event.partner_id))}</span>`:''}<small class="muted">${escape(auditTimestamp(event.occurred_at))}</small>
    ${event.kind==='partner_entry'&&values?`<p>${values.entry_mode==='shop_contribution'?'ضخ مال للمحل':'شراء حصة بدفع شخصي خارج حسابات المحل'}</p>${(event.snapshot?.review?.plan?.partners||[]).filter(person=>!partnerId||person.id===partnerId).map(person=>`<p>${escape(person.name)} · رأس المال <bdi>${amount(person.capital_before)} ← ${amount(person.capital_after)}</bdi></p>`).join('')}`:''}
    ${historyAmount(event,values)}${partnerId&&!offline&&state.partner_movement_amendment_bridge===1&&partnerMovementAmendable(event)?button('تصحيح أو إلغاء الحركة',`data-partner-amend="${escape(event.request_id)}"`):''}
    ${event.kind==='shares'&&values?.shares?`<small class="muted">${values.shares.map(person=>`${escape(nameOf(state,person.id))} <bdi>${escape(person.share)}%</bdi>`).join(' · ')}</small>`:''}
    ${event.kind==='retained_terms'&&values?`<small class="muted">النسبة ${escape(values.retained_rate)}% · السقف ${amount(values.retained_cap)}</small>`:''}</article>`);
  }
  results.style.minHeight=`${results.getBoundingClientRect().height}px`;
  results.innerHTML=cards.join('')||'<p class="muted">لا توجد حركات ضمن هذا التصنيف بعد.</p>';
 }
 draw(filter);
 if(search)search.oninput=()=>draw(filter);
 container.addEventListener('click',event=>{
  const amend=event.target.closest('[data-partner-amend]');if(amend){const source=(state.finance_events||[]).find(row=>row.request_id===amend.dataset.partnerAmend);if(source)onAmend?.(source);return;}
  const exit=event.target.closest('[data-exit-pay]');
  if(exit){onExitPayment?.(exit.dataset.exitPay);return;}
  const statement=event.target.closest('[data-exited-statement]');
  if(statement){onExitedStatement?.(statement.dataset.exitedStatement);return;}
  const button=event.target.closest('[data-partner-filter]');
  if(!button||button.dataset.partnerFilter===filter)return;
  filter=button.dataset.partnerFilter;
  container.querySelectorAll('[data-partner-filter]').forEach(tab=>{
   const active=tab===button;tab.classList.toggle('on',active);tab.setAttribute('aria-pressed',String(active));
  });
  draw(filter);onFilter?.(filter);
 });
}
