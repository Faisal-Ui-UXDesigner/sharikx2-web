import {businessCategoryOptions,readBusinessType,browserPreferenceStorage} from './shop-business-type.js';
import {normalizeProduct,filterProducts,inventorySummary,visibleInventoryRows} from './inventory.js';
import {renderInventoryDetails,updateInventoryPopularity} from './inventory-details-ui.js';
import {openProductEditor,assertProductArchiveAllowed} from './inventory-mutation.js';
import {renderInventoryHistory} from './inventory-history-ui.js';
import {visibleCategories,categorySettingsState} from './inventory-category.js';
import {openInventoryCategorySettings} from './inventory-category-ui.js';
import {inventoryCardMarkup} from './inventory-card-ui.js';
import {renderInventoryCategoryBar} from './inventory-category-bar-ui.js';
import {renderInventorySummary,openInventoryStatistics} from './inventory-statistics-ui.js';
import {readInventoryPopularity,refreshInventoryPopularity} from './inventory-popularity-cache.js';
import {pinnedIds,sortPinnedRows} from './inventory-pinned.js';
import {createInventoryPinOperation} from './inventory-pin-operation.js';
import {createInventoryViewStore} from './inventory-view-state.js';
import {openInventoryProductEntry} from './inventory-product-entry-ui.js';
import {icon} from './icons.js';
import {escape,money} from './ui.js';
import {listSkeleton} from './primary-page-ui.js';
import {ownerInventoryPreferences} from './owner-inventory-preferences.js';
const activeRenders=new WeakMap();

const formatQuantity=new Intl.NumberFormat('ar-u-nu-latn',{maximumFractionDigits:3});
function inventoryTableMarkup(rows,aliases,canEdit,pendingPurchases,pendingPurchaseReturns){
 const label=row=>aliases[row.category]||row.category||'بدون تصنيف';
 const pendingRow=row=>[[pendingPurchases,'شراء'],[pendingPurchaseReturns,'مرتجع شراء']].map(([pending,label])=>{
  const quantity=pending?.get(row.id);
  return quantity>0?`<tr class="inventory-pending-purchase"><td colspan="${canEdit?5:4}">${label} بانتظار المزامنة: <bdi>${escape(formatQuantity.format(quantity))} ${escape(row.base_unit||row.displayUnit)}</bdi></td></tr>`:'';
 }).join('')+(row.pending_sync?`<tr class="inventory-pending-purchase"><td colspan="${canEdit?5:4}">بيانات الصنف بانتظار المزامنة</td></tr>`:'');
 return `<table class="inventory-product-table"><colgroup><col class="inventory-name"><col class="inventory-category"><col class="inventory-quantity"><col class="inventory-price">${canEdit?'<col class="inventory-edit">':''}</colgroup><thead><tr><th scope="col">الاسم</th><th scope="col">التصنيف</th><th scope="col">الكمية</th><th scope="col">سعر البيع</th>${canEdit?'<th scope="col" aria-label="تعديل"></th>':''}</tr></thead>
 <tbody>${rows.map(row=>`<tr data-inventory-row="${escape(row.id)}"><th scope="row">${canEdit?`<button type="button" data-product-id="${escape(row.id)}" title="${escape(row.name)}">${escape(row.name)}</button>`:escape(row.name)}</th><td title="${escape(label(row))}">${escape(label(row))}</td><td><bdi>${escape(formatQuantity.format(row.quantity))} ${escape(row.displayUnit)}</bdi></td><td><bdi>${escape(money(row.saleUnitPrice,4))}</bdi></td>${canEdit?`<td><button type="button" data-edit-product="${escape(row.id)}" aria-label="تعديل ${escape(row.name)}">${icon('edit',18)}</button></td>`:''}</tr>${pendingRow(row)}`).join('')}</tbody></table>`;
}

function inventoryActions(container,{onAdd,onSettings}){
 container.innerHTML=(onAdd?`<button type="button" data-inventory-add aria-label="إضافة صنف">${icon('plus',22)}</button>`:'')+
  (onSettings?`<button type="button" data-category-settings aria-label="إعدادات البضاعة">${icon('settings',22)}</button>`:'');
 if(onSettings)container.querySelector('[data-category-settings]').onclick=onSettings;
 if(onAdd)container.querySelector('[data-inventory-add]').onclick=onAdd;
}

function chooseEntry(container,onSelect){
 if(container.querySelector('[data-inventory-entry-choice]'))return;
 const dialog=container.ownerDocument.createElement('dialog');
 dialog.dataset.inventoryEntryChoice='';
 dialog.setAttribute('aria-label','إضافة صنف');
 dialog.innerHTML=`<h2>إضافة صنف</h2><div class="actions"><button type="button" data-entry="scan" class="primary">${icon('scan',22)} مسح باركود</button><button type="button" data-entry="manual" class="outline">${icon('plus',22)} إضافة يدوياً</button></div><button type="button" data-close class="outline">إلغاء</button>`;
 container.append(dialog);
 dialog.addEventListener('close',()=>dialog.remove());
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 dialog.querySelectorAll('[data-entry]').forEach(button=>button.onclick=()=>{dialog.remove();onSelect(button.dataset.entry);});
 dialog.showModal();
}

export async function renderInventory(options){
 const {container,isCurrent}=options;
 if(!isCurrent()||!container.isConnected)return;
 const token={};activeRenders.set(container,token);
 const screenCurrent=()=>isCurrent()&&container.isConnected&&activeRenders.get(container)===token;
 const view=(options.viewStore||createInventoryViewStore()).forScope(options.projectId,options.mode);
 const compact=!!options.headingActions;
 container.classList.toggle('inventory-current-page',compact);
 container.innerHTML=(compact?'':'<div class="tabs"><button data-inventory-tab="current" class="primary" aria-pressed="true">البضاعة الحالية</button><button data-inventory-tab="history" aria-pressed="false">سجل الجرد</button></div>')+'<section data-inventory-body></section>';
 const body=container.querySelector('[data-inventory-body]');
 let generation=0;
 const show=async tab=>{
  if(!screenCurrent())return;
  view.dispatch({type:'tab',value:tab});
  const revision=++generation;
  const current=()=>screenCurrent()&&revision===generation;
  // Close an editor owned by the outgoing inventory screen.
  document.querySelectorAll('dialog.inventory-editor').forEach(dialog=>dialog.remove());
  options.headingActions?.replaceChildren();
  body.innerHTML=listSkeleton('جارٍ تحميل البضاعة');
  container.querySelectorAll('[data-inventory-tab]').forEach(button=>{
   const selected=button.dataset.inventoryTab===tab;
   button.classList.toggle('primary',selected);button.setAttribute('aria-pressed',String(selected));
  });
  const args={...options,container:body,isCurrent:current,view};
  try{
   if(tab==='history')await renderInventoryHistory(args);
   else await renderCurrentInventory(args);
  }catch(error){
   if(!current())return;
   body.innerHTML='<p role="alert"></p><button data-retry class="outline">إعادة المحاولة</button>';
   body.querySelector('[role=alert]').textContent=error.message;
   body.querySelector('[data-retry]').onclick=()=>show(tab);
  }
 };
 container.querySelectorAll('[data-inventory-tab]').forEach(button=>button.onclick=()=>show(button.dataset.inventoryTab));
 await show(compact?'current':view.getState().tab);
}

async function renderCurrentInventory({api,projectId,project,container,isCurrent,mode,onSaved,onPlans,view,headingActions,ownerPathDevice,saveNew,onCreated,beforeWrite,onCorrect,confirmedProducts,pendingPurchases,pendingPurchaseReturns,offlineCatalog}){
 const compact=!!headingActions,owner=mode==='owner',cached=Array.isArray(confirmedProducts);
 const preferences=ownerPathDevice?ownerInventoryPreferences(api,projectId,ownerPathDevice):null;
 const preferenceRead=cached?Promise.resolve(null):(preferences?preferences.load():api.financeState(projectId)).catch(error=>({error}));
 const source=cached?confirmedProducts:await api.allRows('products',projectId,'*',{active:'eq.true'});
 const confirmedRows=source.filter(row=>row.active!==false);
 const rows=(cached&&offlineCatalog?offlineCatalog.project(source).filter(row=>row.active!==false):confirmedRows).map(normalizeProduct);
 const canEdit=owner&&(!cached||!!offlineCatalog?.canEdit);
 const canAdd=owner&&(!cached||!!offlineCatalog?.canCreate);
 if(!isCurrent()||!container.isConnected)return;
 const productsById=new Map(rows.map(row=>[String(row.id),row]));
 let totals=inventorySummary(confirmedRows);
 const cachedPopularity=readInventoryPopularity(api,projectId);
 let popularity=cachedPopularity.counts||new Map(),popularityLoaded=cachedPopularity.counts!==null,popularityCached=cachedPopularity.cached;
 let settings={customCategories:[],hiddenCategories:[],aliases:{}},financeState={};
 const snapshot=await preferenceRead;
 if(snapshot?.error){if(owner&&!preferences)throw snapshot.error;}
 else if(snapshot){settings=categorySettingsState(snapshot);financeState=snapshot.state||{};}
 if(!isCurrent()||!container.isConnected)return;
 const inventoryCategories=rows.map(row=>String(row.category||'').trim()).filter(Boolean);
 let pinned= new Set(pinnedIds(financeState));
 const categories=visibleCategories({customCategories:settings.customCategories,hiddenCategories:settings.hiddenCategories,inventoryCategories,defaults:preferences?[]:undefined})
  .filter(category=>!compact||inventoryCategories.includes(category));
 container.innerHTML=(compact?'':'<h2>البضاعة</h2>')+'<div data-inventory-summary></div>'+(!compact&&owner?'<button type="button" class="outline inventory-category-settings" data-category-settings>'+icon('filter',20)+'إعدادات البضاعة</button>':'')+'<div class="inventory-sticky-controls" data-inventory-controls><div class="inventory-search-wrap">'+icon('search',23)+'<input data-inventory-search type="search" aria-label="ابحث باسم الصنف أو الباركود" placeholder="ابحث باسم الصنف أو الباركود" enterkeyhint="search"></div>'+(!compact&&owner?'<div class="actions inventory-add-actions"><button type="button" class="primary" data-scan-add-product>'+icon('scan',22)+'<span>مسح باركود</span></button><button type="button" class="outline" data-add-product>'+icon('plus',22)+'<span>إضافة يدوياً</span></button></div>':'')+'<div class="inventory-category-bar" data-inventory-category-bar></div></div><h2 class="inventory-results-title">الأصناف الحالية</h2><div data-inventory-list></div>';
 const summary=container.querySelector('[data-inventory-summary]'),list=container.querySelector('[data-inventory-list]'),search=container.querySelector('[data-inventory-search]'),categoryBar=container.querySelector('[data-inventory-category-bar]');
 if(pendingPurchases?.size||pendingPurchaseReturns?.size){
  const note=container.ownerDocument.createElement('p');
  note.className='muted small';
  note.textContent='كميات الشراء والمرتجعات المعلّقة معروضة تحت الصنف. الرصيد المعروض هو آخر رصيد مؤكّد.';
  summary.before(note);
 }
 if(cached){
  const status=container.ownerDocument.createElement('p');
  status.className='inventory-read-status muted small';
  status.textContent='آخر بضاعة مؤكدة محفوظة على هذا المتصفح.';
  container.prepend(status);
 }
 search.value=view.getState().query;
 let selectedCategory=view.getState().category;
 const current=()=>isCurrent()&&container.isConnected;
 const editorOptions=product=>({api,projectId,project,mode,product,rows,onSaved:product?onSaved:(onCreated??onSaved),onPlans,container,isCurrent:current,metadataOnly:!!preferences,saveNew,saveMetadata:offlineCatalog?.saveMetadata,allowZeroSale:cached&&!!product,beforeWrite,categoryOptions:preferences?businessCategoryOptions({type:readBusinessType(projectId,browserPreferenceStorage()),products:rows,saved:settings.customCategories,hidden:settings.hiddenCategories,current:product?.category}):visibleCategories({customCategories:settings.customCategories,hiddenCategories:settings.hiddenCategories,inventoryCategories,requiredCategory:product?.category}),categoryLabels:settings.aliases});
 const editProduct=product=>{if(current())return openProductEditor(editorOptions(product));};
 const openSettings=()=>openInventoryCategorySettings({api,projectId,container,isCurrent:current,inventoryCategories,mode,preferences,categoryDefaults:preferences?[]:undefined,onSaved:()=>onSaved?.()});
 const openEntry=entryMode=>{
  if(!current())return;
  return openInventoryProductEntry({...editorOptions(null),entryMode});
 };
 container.querySelector('[data-category-settings]')?.addEventListener('click',openSettings);
 if(compact&&owner)inventoryActions(headingActions,{onAdd:canAdd?()=>{if(current())chooseEntry(container,openEntry);}:null,onSettings:cached?null:openSettings});
 let detailsDialog=null;
 const openDetails=async item=>{
  if(!item||!current())return;
  if(detailsDialog?.isConnected){detailsDialog.focus();return;}
  const dialog=document.createElement('dialog');
  if(compact)dialog.className='inventory-product-detail';
  dialog.setAttribute('aria-label',item.name);
  const correction=onCorrect?'<button type="button" data-correct-product class="outline">تصحيح رصيد البداية</button>':'';
  dialog.innerHTML=`<div class="details">${listSkeleton('جارٍ تحميل تفاصيل الصنف')}</div><div class="actions">${canEdit?`<button type="button" data-edit class="outline">${icon('edit',18)} تعديل البيانات</button>${correction}<button type="button" data-archive class="outline">${compact?'أرشفة الصنف':'حذف الصنف'}</button>`:''}<button type="button" data-close class="primary">إغلاق</button></div>`;
  container.append(dialog);dialog.showModal();
  detailsDialog=dialog;
  dialog.dataset.productDetailsId=String(item.id);
  dialog.querySelector('[data-close]').onclick=()=>{if(!archiving)dialog.remove();};
  dialog.addEventListener('cancel',event=>{event.preventDefault();if(!archiving)dialog.remove();});
  dialog.querySelector('[data-edit]')?.addEventListener('click',()=>{if(archiving||!current()||!dialog.isConnected)return;dialog.remove();editProduct(item);});
  dialog.querySelector('[data-correct-product]')?.addEventListener('click',()=>{if(archiving||!current()||!dialog.isConnected)return;dialog.remove();onCorrect(item);});
  let archiving=false;
  const showError=message=>{
   let alert=dialog.querySelector('[data-archive-error]');
   if(!alert){alert=document.createElement('p');alert.setAttribute('role','alert');alert.dataset.archiveError='true';dialog.insertBefore(alert,dialog.querySelector('.actions'));}
   alert.textContent=message;
  };
  dialog.querySelector('[data-archive]')?.addEventListener('click',async()=>{
   if(archiving||!current()||!dialog.isConnected)return;
   try{assertProductArchiveAllowed(mode,item);}catch(error){showError(error.message);return;}
   const caption=compact?`أرشفة ${item.name}؟ سيختفي من البضاعة الحالية ويبقى سجل عملياته محفوظًا.`:'هل تريد حذف '+(item.name||'هذا الصنف')+' من البضاعة؟';
   if(!window.confirm(caption))return;
   archiving=true;
   const buttons=[...dialog.querySelectorAll('.actions button')];buttons.forEach(button=>button.disabled=true);
   try{
    if(offlineCatalog)await offlineCatalog.archive(item,()=>current()&&dialog.isConnected);
    else{await beforeWrite?.(()=>current()&&dialog.isConnected);if(!current()||!dialog.isConnected)return;await api.archiveProduct(item.id);}
   }
   catch(error){if(current()&&dialog.isConnected){showError(error.message||'تعذر حذف الصنف؛ لم تتغير بيانات المخزون');buttons.forEach(button=>button.disabled=false);}archiving=false;return;}
   dialog.remove();
   const index=rows.indexOf(item);
   if(index>=0)rows.splice(index,1);
   productsById.delete(String(item.id));
   if(!cached)totals=inventorySummary(rows);
   if(current()){draw();onSaved?.();}
  });
  if(cached){
   dialog.querySelector('.details').innerHTML=`<h2>${escape(item.name)}</h2><p class="muted" dir="ltr">${escape(item.barcode??'')}</p>
    <div class="op-row"><span>الكمية المؤكدة</span><bdi>${escape(formatQuantity.format(item.quantity))} ${escape(item.displayUnit)}</bdi></div>
    <div class="op-row"><span>سعر البيع</span><bdi>${escape(money(item.saleUnitPrice,4))}</bdi></div>`;
   return;
  }
  await renderInventoryDetails({api,projectId,item,container:dialog.querySelector('.details'),isCurrent:()=>current()&&dialog.isConnected,aliases:settings.aliases,popularityCount:popularityLoaded?(popularity.get(String(item.id))||0):null,popularityCached});
 };
 const draw=()=>{
  const filtered=filterProducts(sortPinnedRows(rows,{...financeState,inventoryPinnedIds:[...pinned]}),search.value,selectedCategory),visible=visibleInventoryRows(filtered,view.getState().visibleLimit);
  renderInventorySummary(summary,totals);
  const pinState=pinOperation?.model();
  list.innerHTML=(compact&&visible.length?inventoryTableMarkup(visible,settings.aliases,canEdit,pendingPurchases,pendingPurchaseReturns):visible.map(item=>inventoryCardMarkup(item,{aliases:settings.aliases,popularity:popularityLoaded?(popularity.get(String(item.id))||0):null,pinned:pinned.has(String(item.id)),mode,pinDisabled:pinState?.busy||!!pinState?.pending})).join(''))||'<p class="muted">'+(search.value.trim()?'لا توجد أصناف مطابقة للبحث.':'لا توجد أصناف في هذا التصنيف.')+'</p>';
  if(filtered.length>visible.length){const more=document.createElement('button');more.type='button';more.className='outline';more.dataset.inventoryMore='true';more.textContent=`عرض المزيد من الأصناف (${filtered.length-visible.length})`;more.onclick=()=>{if(!current())return;const top=window.scrollY;view.dispatch({type:'more'});draw();window.scrollTo({top,behavior:'instant'});};list.append(more);}
 };
 const pinStatus=owner&&!cached?document.createElement('section'):null;
 if(pinStatus){pinStatus.dataset.inventoryPinStatus='true';summary.after(pinStatus);}
 const pinOperation=pinStatus?createInventoryPinOperation({api,projectId,state:financeState,mode,isCurrent:current,onChange:result=>{
  financeState=result.state;pinned=new Set(pinnedIds(financeState));draw();pinStatus.replaceChildren();
  if(result.busy){const message=document.createElement('p');message.setAttribute('role','status');message.textContent=result.pending?'جارٍ التحقق من نتيجة التثبيت…':'جارٍ حفظ تثبيت الصنف…';pinStatus.append(message);}
  if(result.error){const message=document.createElement('p');message.setAttribute('role','alert');message.textContent=result.error;pinStatus.append(message);}
  if(result.pending&&!result.busy){const verify=document.createElement('button');verify.type='button';verify.className='outline';verify.dataset.verifyInventoryPin='true';verify.textContent='التحقق من نتيجة التثبيت';verify.onclick=()=>{if(current())void pinOperation.verify();};pinStatus.append(verify);}
 }}):null;
 const showStatistics=()=>openInventoryStatistics({container,totals,isCurrent:current});
 summary.onclick=showStatistics;
 // Delegate list clicks once; filtering does not rebuild event handlers.
 list.addEventListener('click',event=>{
  const edit=event.target.closest('[data-edit-product]');
  if(edit&&list.contains(edit)&&owner){const item=productsById.get(edit.dataset.editProduct);if(item)editProduct(item);return;}
  const pin=event.target.closest('[data-pin-id]');
  if(pin&&list.contains(pin)){event.preventDefault();event.stopPropagation();if(mode!=='owner'||!current()||!pinOperation||!productsById.has(pin.dataset.pinId))return;void pinOperation.toggle(pin.dataset.pinId);return;}
  const target=event.target.closest('[data-product-id],[data-inventory-row]');
  if((!cached||canEdit)&&target&&list.contains(target))openDetails(productsById.get(target.dataset.productId||target.dataset.inventoryRow));
 });
 search.oninput=()=>{if(!current())return;view.dispatch({type:'query',value:search.value});draw();};
 search.onkeydown=event=>{if(event.key==='Enter'&&current()){event.preventDefault();search.blur();}};
 selectedCategory=renderInventoryCategoryBar({container:categoryBar,categories,aliases:settings.aliases,selected:selectedCategory,isCurrent:current,onSelect:value=>{selectedCategory=value;view.dispatch({type:'category',value});draw();}});
 if(compact&&owner&&!cached){
  const addCategory=container.ownerDocument.createElement('button');addCategory.type='button';addCategory.className='inventory-category-add';
  addCategory.setAttribute('aria-label','إضافة تصنيف');addCategory.innerHTML=icon('plus',18);
  addCategory.onclick=openSettings;categoryBar.append(addCategory);
 }
 view.dispatch({type:'restore-category',value:selectedCategory});
 categoryBar.scrollLeft=view.getState().categoryScroll;
 categoryBar.onscroll=()=>{if(current())view.dispatch({type:'scroll',value:categoryBar.scrollLeft});};
 container.querySelector('[data-add-product]')?.addEventListener('click',()=>openEntry('manual'));
 container.querySelector('[data-scan-add-product]')?.addEventListener('click',()=>openEntry('scan'));
 draw();
 if(!cached)refreshInventoryPopularity(api,projectId).then(result=>{
  if(!current()||result.counts===null)return;
  popularity=result.counts;popularityLoaded=true;popularityCached=result.cached;draw();
  if(detailsDialog?.isConnected){const item=productsById.get(detailsDialog.dataset.productDetailsId);if(item)updateInventoryPopularity(detailsDialog.querySelector('.details'),item,popularity.get(String(item.id))||0,Date.now(),popularityCached);}
 }).catch(()=>{});
}
