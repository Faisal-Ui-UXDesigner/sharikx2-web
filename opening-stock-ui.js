import {escape,money} from './ui.js';
import {icon} from './icons.js';
import {openingStockView,openingStockMatches} from './opening-stock-view.js';
const amount=value=>value===null||value===undefined?'—':escape(money(value,2));
export function openingStockMarkup(state){
 const view=openingStockView(state),saving=Object.keys(state.saves||{}).length;
 const body=`<section class="op-card opening-stock-totals"><h2>قيمة البضاعة بسعر الشراء</h2><div><span><small>المؤكد · ${view.confirmedCount} أصناف</small><b>${amount(view.confirmedValue)}</b></span><span><small>بانتظار التأكيد · ${view.pendingIds.length} أصناف</small><b>${amount(view.pendingValue)}</b></span></div></section>
 <div class="op-row opening-stock-list-heading"><h2>البضاعة الموجودة</h2>${!state.opening_locked||state.omitted_stock_supported===true?`<button type="button" class="op-icon" data-add aria-label="إضافة صنف">${icon('plus')}</button>`:''}</div>
 <p class="muted small">بضاعة كانت موجودة قبل البداية. ما تشتريه لاحقًا يدخل كفاتورة شراء.</p>
 <label class="opening-stock-search">بحث باسم الصنف أو الباركود<input type="search" data-opening-search placeholder="ابحث باسم الصنف أو الباركود"></label><div class="op-chips scroll" data-opening-categories></div>
 ${saving?`<p class="op-warn">${saving} صنف لم يكتمل حفظه. <button type="button" class="outline" data-resave>التحقق واستكمال الحفظ</button></p>`:''}<div data-opening-items></div>`;
 const footer=`${view.pendingIds.length||state.pending?`<p class="muted small">بانتظار التأكيد: ${view.pendingIds.length} · القيمة ${amount(view.pendingValue)}</p>${view.pendingIds.length>1000?'<p class="op-warn">تراجع أول 1000 صنف في هذه الدفعة، ثم تراجع الباقي.</p>':''}<button type="button" class="primary" data-confirm ${saving?'disabled':''}>${state.pending?'استكمال مراجعة الرصيد':`مراجعة وتأكيد الأصناف (${view.pendingIds.length})`}</button>${state.pending?'<button class="outline" data-reset-review>إلغاء المراجعة المعلقة</button>':''}`:''}
 ${!view.pendingIds.length&&!state.pending&&!saving&&!state.opening_locked?`<button class="primary" data-finish ${state.goods_review_ready===true&&state.goods_review_supported===true?'':'disabled'}>انتهيت من تسجيل البضاعة الموجودة</button>`:''}<button class="ghost" data-later>حفظ والمتابعة لاحقًا</button>`;
 return {body,footer,view};
}
export function bindOpeningStockList(container,view,filter,onItem){
 const list=container.querySelector('[data-opening-items]'),search=container.querySelector('[data-opening-search]'),categories=container.querySelector('[data-opening-categories]');
 const choices=['',...new Set(view.rows.map(row=>row.category).filter(Boolean))];if(!choices.includes(filter.category))filter.category='';
 search.value=filter.query||'';
 const draw=()=>{
  categories.innerHTML=choices.map(category=>`<button type="button" class="op-chip ${category===filter.category?'on':''}" data-category="${escape(category)}" aria-pressed="${category===filter.category}">${escape(category||'كل التصنيفات')}</button>`).join('');
  const visible=view.rows.filter(row=>openingStockMatches(row,filter.query,filter.category));
  list.innerHTML=visible.map(row=>`<button type="button" class="op-card opening-stock-item" data-opening-item="${escape(row.id)}"><div class="op-row"><b>${escape(row.name)}</b><span class="op-pill ${row.confirmed?'ok':''}">${row.confirmed?'مؤكد':'بانتظار التأكيد'}</span></div><small class="muted">${escape(row.category||'بدون تصنيف')}</small><div class="op-row"><span>${escape(row.quantity??'—')} ${escape(row.unit)} × ${amount(row.cost)}</span><strong>${amount(row.value)}</strong></div></button>`).join('')||'<p class="op-empty">لا توجد أصناف تطابق البحث والفلاتر.</p>';
 };
 search.oninput=()=>{filter.query=search.value;draw();};
 categories.onclick=event=>{const button=event.target.closest('[data-category]');if(button){filter.category=button.dataset.category;draw();}};
 list.onclick=event=>{const button=event.target.closest('[data-opening-item]');if(button)onItem(view.rows.find(row=>row.id===button.dataset.openingItem));};draw();
}
export function openingReviewMarkup(preview){
 return `<h2>مراجعة رصيد البضاعة</h2><p class="muted">راجع الأرقام قبل التأكيد. لا نسجّل شراء أو حركة فلوس.</p>${preview.lines.map(line=>`<section class="op-card"><h3>${escape(line.name)}</h3><p class="muted small">المعدود: ${escape(line.counted_quantity)} · المسجّل: ${escape(line.registered_quantity)}<br>الفرق الذي نضيفه: ${escape(line.opening_quantity)} ${escape(line.unit||'')}</p><div class="op-row"><span>قيمة البضاعة السابقة</span><b>${amount(line.opening_value)}</b></div><button class="outline" data-review-edit="${escape(line.product_id)}">تعديل البيانات</button></section>`).join('')}`;
}
