import {escape,money} from './ui.js';
import {icon} from './icons.js';

const sections=[['money','الفلوس','accounts'],['goods','البضاعة الموجودة','inventory'],['debts','ديون قديمة','debt']];
const statusLabels={done:'مكتمل',in_progress:'قيد الاستكمال',not_started:'لم يبدأ'};
const value=amount=>amount==null||amount===''||!Number.isFinite(Number(amount))?'—':escape(money(amount,7));

export function openingSetupStatus(state,id){
 const status=state.sections?.[id]?.status||'not_started';
 if(id==='goods'&&state.stock?.goods_review_supported&&!state.opening_locked)
  return state.stock.goods_reviewed?'done':status==='done'?'in_progress':status;
 return status;
}

export const canOpenSetupPartners=state=>sections.every(([id])=>openingSetupStatus(state,id)==='done');

export function openingProgress(step,label){
 return `<div class="opening-step-progress"><small>الخطوة ${step} من 3: ${escape(label)}</small><div class="op-progress" aria-hidden="true">${[1,2,3].map(index=>`<i class="${index<=step?'ok':''}"></i>`).join('')}</div></div>`;
}

export function openingSetupMarkup(state){
 return `${openingProgress(2,'الموجود عندك')}<h2>ماذا يوجد في محلك اليوم؟</h2><p class="muted">سجّل ما تعرفه الآن وأكمل الباقي لاحقًا. تقدر تبدأ البيع من الأصناف المؤكدة والمتاحة.</p>
 <div class="opening-setup-sections">${sections.map(([id,label,symbol])=>{
  const status=openingSetupStatus(state,id),amount=state.sections?.[id]?.confirmed_opening_value;
  return `<button type="button" class="op-card opening-setup-card" data-open="${id}"><span class="opening-setup-icon">${icon(symbol,22)}</span><span><b>${label}</b><small>${statusLabels[status]||statusLabels.not_started}${id!=='debts'&&amount!=null?' · '+value(amount):''}</small></span><span class="opening-setup-arrow">${icon('back',18)}</span></button>`;
 }).join('')}</div>
 <section class="op-card opening-setup-value"><small class="muted">قيمة ما سجّلته حتى الآن</small><strong>${value(state.value_recorded_so_far)}</strong><p class="muted small">فلوس + بضاعة بسعر الشراء + ديون لك − ديون عليك. لا يشمل الأثاث والمعدات، ويبقى مبدئيًا حتى تكمل التسجيل.</p></section>`;
}

export function openingLockedMarkup(snapshot){
 if(!snapshot||snapshot.opening_value==null)return '<h2>أرقام البداية المثبّتة</h2><p class="muted">تفاصيل التثبيت غير متاحة في القراءة الحالية.</p>';
 const rows=(snapshot.opening_breakdown||{});
 const row=(label,amount)=>`<div class="op-row"><span>${escape(label)}</span><b>${value(amount)}</b></div>`;
 return `<h2>أرقام البداية المثبّتة</h2><p class="muted small">القيم كما اعتمدت عند تثبيت البداية.</p><section class="op-card opening-setup-value"><small class="muted">رأس المال عند التثبيت</small><strong>${value(snapshot.opening_value)}</strong>
 ${[['money','الفلوس'],['goods','البضاعة بسعر الشراء'],['customers','ديون زبائن لك'],['suppliers','ديون موردين عليك']].filter(([id])=>rows[id]!=null).map(([id,label])=>row(label,rows[id])).join('')}</section>
 ${Array.isArray(snapshot.partners)&&snapshot.partners.length?`<section class="op-card"><h3>أرصدة الشركاء عند التثبيت</h3>${snapshot.partners.map(person=>row(`${person.name||'شريك'} · ربح ${person.share??'—'}%`,person.capital)).join('')}</section>`:''}`;
}
