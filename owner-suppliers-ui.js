import {debtDirectory} from './debt-directory.js';
import {escape,money} from './ui.js';
import {openSupplierAccount} from './supplier-account-ui.js';
import {icon} from './owner-path-icons.js';

export function renderOwnerSuppliers({container,api,projectId,snapshot,view,isCurrent,onPay,onInvoiceAdjust,offline=false,pendingMarkup=()=>'',readHistory,saveHistory,canInvoiceAdjust,onCostDiscount,initialSupplierId,purchaseAttachments,supplierRefund}){
 const current=()=>container.isConnected&&isCurrent();
 container.innerHTML=`<div class="op-two"><button type="button" class="outline" data-supplier-archive="false">حسابات عالقة</button><button type="button" class="outline" data-supplier-archive="true">أرشيف السداد</button></div><div class="op-search debt-search">${icon('search')}<input type="search" data-supplier-search aria-label="ابحث باسم المورد أو رقم الجوال" placeholder="بحث باسم المورد أو رقم الجوال" autocomplete="off"></div><div class="debt-directory-summary" data-summary></div><div class="debt-directory-stack" data-supplier-list aria-live="polite"></div><button type="button" class="outline" data-supplier-more>تحميل المزيد</button>`;
 const search=container.querySelector('[data-supplier-search]');search.value=view.query;
 const fail=error=>{container.querySelector('[data-summary]').replaceChildren();container.querySelector('[data-supplier-list]').innerHTML='<p role="alert"></p>';container.querySelector('[role=alert]').textContent=error.message;container.querySelector('[data-supplier-more]').hidden=true;};
 let records=new Map();
 const open=id=>{if(current()&&records.has(id))void openSupplierAccount({api,container,projectId,person:records.get(id),offline,cachedHistory:readHistory?.(id),saveHistory,canInvoiceAdjust,pendingMarkup:pendingMarkup(id),mode:'owner',mutationPolicy:'owner-path',isCurrent:current,onCollect:onPay,onInvoiceAdjust,onCostDiscount,purchaseAttachments,supplierRefund});};
 function draw(){if(!current())return;try{
  const data=debtDirectory(snapshot,'suppliers',view);
  records=new Map(snapshot.suppliers.map(row=>[String(row.id),row]));
  const summary=container.querySelector('[data-summary]');
  summary.hidden=data.archived;
  summary.innerHTML=`<div class="op-card"><small>إجمالي ديون الموردين</small><b class="debt-balance">${escape(money(data.total,2))}</b></div><div class="op-card"><small>عدد الموردين</small><b>${data.count}</b></div>`;
  container.querySelectorAll('[data-supplier-archive]').forEach(button=>{const selected=(button.dataset.supplierArchive==='true')===view.archived;button.classList.toggle('primary',selected);button.setAttribute('aria-pressed',String(selected));});
  container.querySelector('[data-supplier-list]').innerHTML=data.rows.map(row=>`<article class="op-card debt-directory-card"><button type="button" class="debt-directory-open" data-owner-supplier="${escape(row.id)}" data-supplier-details><span><b>${escape(row.name)}</b>${row.phone&&!row.phone.startsWith('manual-')?`<small class="muted"><bdi>${escape(row.phone)}</bdi></small>`:''}${row.credit>.009?`<small class="debt-settled">رصيد لك لدى المورد: ${escape(money(row.credit,2))}</small>`:''}</span><strong class="${row.debt>.009?'debt-balance':'debt-settled'}">${data.archived?'مسدد بالكامل':row.debt>.009?escape(money(row.debt,2)):'رصيد دائن'}</strong>${icon('back')}</button>${row.debt>.009&&onPay?`<button type="button" class="outline" data-owner-supplier-pay="${escape(row.id)}">دفعة للمورد</button>`:''}</article>`).join('')||`<p class="muted">${escape(data.empty)}</p>`;
  container.querySelector('[data-supplier-more]').hidden=data.remaining===0;
  for(const button of container.querySelectorAll('[data-owner-supplier]'))button.onclick=()=>open(button.dataset.ownerSupplier);
  for(const button of container.querySelectorAll('[data-owner-supplier-pay]'))button.onclick=()=>{if(current())onPay?.(records.get(button.dataset.ownerSupplierPay));};
 }catch(error){fail(error);}}
 search.oninput=()=>{if(!current())return;view.query=search.value;view.limit=20;draw();};
 container.querySelectorAll('[data-supplier-archive]').forEach(button=>button.onclick=()=>{if(!current())return;view.archived=button.dataset.supplierArchive==='true';view.limit=20;draw();});
 container.querySelector('[data-supplier-more]').onclick=()=>{if(!current())return;view.limit+=20;draw();};draw();
 if(initialSupplierId)open(initialSupplierId);
}
