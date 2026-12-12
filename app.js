import {Api} from './api.js';
import {appShellMarkup} from './app-shell-ui.js';
import {cashierActions} from './primary-page-ui.js';
import {bindAppShellLayout} from './app-shell-layout.js';
import {escape,money,timestamp,status,setCurrency} from './ui.js';
import {openExpense,renderExpenses} from './expense.js';
import {openSale} from './sale.js';
import {renderActivity} from './activity.js';
import {openTransfer} from './transfer.js';
import {openPurchase} from './purchase.js';
import {openPayment} from './payment.js';
import {openCollection} from './collection.js';
import {openReturn} from './return-ui.js';
import {openSaleDetails} from './sale-details-ui.js';
import {openOnboarding} from './onboarding.js';
import {promptOpeningDistribution} from './opening-distribution-ui.js';
import {createReportState,renderReports} from './report-ui.js';
import {renderPartners} from './partners-ui.js';
import {renderFinancialAccounts} from './accounts-ui.js';
import {renderCurrencySettings} from './currency-ui.js';
import {themeController} from './theme-bootstrap.js';
import {renderThemeSettings} from './theme-ui.js';
import {renderFaq} from './faq-ui.js';
import {renderProjectSharing} from './project-sharing-ui.js';
import {isViewerInvitation} from './project-sharing.js';
import {renderDeviceControl} from './device-control-ui.js';
import {renderDeviceBanner} from './device-banner-ui.js';
import {renderInventory} from './inventory-ui.js';
import {createInventoryViewStore} from './inventory-view-state.js';
import {renderDebtDirectory} from './debt-directory-ui.js';
import {openDebtDetails} from './debt-details-ui.js';
import {openSupplierEditor} from './supplier-mutation.js';
import {openSupplierCreate} from './supplier-create-ui.js';
import {openCustomer} from './customer.js';
import {openCustomerEditor} from './customer-mutation.js';
import {bindPwaInstall} from './pwa-install.js';
import {openSubscriptionStatus,renderSubscriptionPlans} from './subscription-ui.js';
import {renderOwnerPasswordAction} from './owner-password-ui.js';
import {bindProjectNotificationBell} from './project-notification-bell.js';
import {createNotificationReadState} from './project-notification-state.js';
import {rememberProject,forgetProject,savedProject,projectAccountingVersion,registerFirstDevice,loadProjectNumber,readViewerProject,VIEWER_ACCESS_ENDED} from './project-session.js';
import {completeGoogleOwnerLogin,googleOwnerCallback,cleanGoogleOwnerCallback} from './owner-google-login.js';
import {entryFrame} from './entry-ui.js';
import {mountOwnerPath} from './owner-path-ui.js';
import {showToast} from './toast-ui.js';
let sessionStore=null;try{sessionStore=window.sessionStorage;}catch{}
let identityStore=null;try{identityStore=window.localStorage;}catch{}
// Keep only the previously opened owner's storage scope when config.js is unavailable.
const restoredProject=savedProject(sessionStore);
const offlineScope=!window.SHARIKX2_CONFIG&&navigator.onLine===false&&restoredProject?.role==='owner'&&
 restoredProject.project.accounting_version===2?restoredProject.backendScope:'';
const api=new Api(window.SHARIKX2_CONFIG??{url:offlineScope||'',publicKey:''},sessionStore),app=document.querySelector('#app');
let project=null,mode='owner',screen='cashier',epoch=0,accountPeriod='month';
let reportState=createReportState();
let inventoryViewStore=createInventoryViewStore();
const debtViews={customers:{},suppliers:{}};
function resetDebtViews(){
 for(const kind of Object.keys(debtViews))debtViews[kind]={query:'',archived:false,limit:20};
}
resetDebtViews();

let releaseShellLayout=()=>{};
let releaseNotificationBell=()=>{},notificationReadState=createNotificationReadState(),releaseOwnerPath=()=>{};
bindPwaInstall({root:document.querySelector('#install-action')});
function notice(message){showToast(message);}
function entry(loginError,{viewerEntry,viewerError}={}){
 releaseOwnerPath();releaseOwnerPath=()=>{};
 releaseShellLayout();releaseShellLayout=()=>{};
 releaseNotificationBell();releaseNotificationBell=()=>{};
 notificationReadState=createNotificationReadState();
 epoch++;api.clearDeviceContext();project=null;setCurrency('ILS');forgetProject(sessionStore);
 accountPeriod='month';reportState=createReportState();inventoryViewStore=createInventoryViewStore();resetDebtViews();
 openOnboarding({app,api,storage:sessionStore,loginError,viewerEntry,viewerError,onOpen:(opened,role,options)=>{void openProject(opened,role,options);}});
}
async function openProject(opened,role,{restoring=false,initialPage}={}){
 releaseOwnerPath();releaseOwnerPath=()=>{};
 releaseShellLayout();releaseShellLayout=()=>{};
 releaseNotificationBell();releaseNotificationBell=()=>{};
 const revision=++epoch,generation=api.generation;
 api.clearDeviceContext();
 const current=()=>epoch===revision&&api.generation===generation;
 app.innerHTML='<section class="entry"><p role="status">جارٍ التحقق من نظام حسابات المحل…</p></section>';
 let version;
 const offlineRestore=restoring&&navigator.onLine===false&&role==='owner'&&opened.accounting_version===2;
 try{
  if(role==='viewer')opened=await readViewerProject(api,opened.id);
  else version=offlineRestore?2:await projectAccountingVersion(api,opened.id,role);
 }
 catch(error){
  if(!current())return;
  if(role==='viewer'&&error.code===VIEWER_ACCESS_ENDED){entry(undefined,{viewerError:error.message});return;}
  app.innerHTML='<section class="entry"><h1>تعذر فتح المحل</h1><p role="alert"></p><button class="primary" data-retry-mode>إعادة التحقق</button><button class="outline" data-exit-mode>الرجوع للدخول</button></section>';
  app.querySelector('[role=alert]').textContent=error.message;
  app.querySelector('[data-retry-mode]').onclick=()=>{if(current())void openProject(opened,role,{restoring,initialPage});};
  app.querySelector('[data-exit-mode]').onclick=()=>{
   if(!current())return;
   if(role==='viewer')entry(undefined,{viewerEntry:true});
   else{api.clearSession();entry();}
  };
  return;
 }
 if(!current())return;
 // Restoring an offline owner requires the owner path's actor- and device-scoped snapshot.
 if(version===2){
  releaseOwnerPath();releaseShellLayout();releaseShellLayout=()=>{};releaseNotificationBell();releaseNotificationBell=()=>{};
  epoch++;api.clearDeviceContext();project={...opened,accounting_version:2};mode=role;rememberProject(sessionStore,project,role,api.config.url);setCurrency(opened.currency);
  releaseOwnerPath=mountOwnerPath({app,api,project,notice,initialPage,offlineShell:!!offlineScope,theme:{controller:themeController,mode:()=>themeController.get(),toggle:()=>themeController.set(themeController.get()==='dark'?'light':'dark')},
   onExit:()=>{api.clearSession();forgetProject(sessionStore);entry();}});
  return;
 }
 notificationReadState=createNotificationReadState();project=opened;mode=role;rememberProject(sessionStore,opened,role,api.config.url);
 setCurrency(project.currency);screen=role==='viewer'?'accounts':'cashier';shell(role==='viewer');
 if(role==='viewer'){
  if(!restoring)notice('تم الدخول إلى المحل بصلاحية مشاهدة.');
  return;
 }
 void promptOpeningDistribution({api,storage:sessionStore,projectId:opened.id,mode:role,isCurrent:()=>project?.id===opened.id&&mode===role,onComplete:shell})
  .catch(error=>{if(project?.id===opened.id)notice(error.message);});
 // A shop created on the web opens before its number is known: read it once and refresh the header.
 if(!opened.project_number)loadProjectNumber(api,opened.id).then(number=>{if(number&&project?.id===opened.id){project={...project,project_number:number};rememberProject(sessionStore,project,mode,api.config.url);shell();}}).catch(()=>{});
 // A shop created on the web has no controlling device yet: register this browser (first controller only).
 registerFirstDevice({api,projectId:opened.id,role,isCurrent:()=>project?.id===opened.id&&mode===role})
  .then(registered=>{if(registered&&project?.id===opened.id)shell();})
  .catch(error=>{if(project?.id===opened.id)notice(error.message);});
}
function openWorkspaceMenu(){
 if(app.querySelector('dialog[open]'))return;
 const viewer=mode==='viewer',dialog=document.createElement('dialog');
 dialog.innerHTML=`<h2>القائمة</h2><div class="menu-list"><button data-go="settings">الإعدادات</button><button ${viewer?'data-leave-shared':'data-logout'}>${viewer?'الخروج من المشروع':'تسجيل الخروج'}</button></div><button data-close class="outline">إغلاق</button>`;
 app.append(dialog);dialog.showModal();dialog.addEventListener('close',()=>dialog.remove());
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 dialog.querySelector('[data-go]').onclick=()=>{screen='settings';dialog.remove();shell();};
 if(viewer)dialog.querySelector('[data-leave-shared]').onclick=()=>{
  dialog.innerHTML='<h2>الخروج من المشروع</h2><p>سيتم إغلاق المشروع على هذا الجهاز فقط. ستبقى عضويتك وبيانات المشروع محفوظة.</p><div class="actions"><button class="primary" data-confirm-leave>خروج</button><button class="outline" data-cancel-leave>إلغاء</button></div>';
  dialog.querySelector('[data-confirm-leave]').onclick=()=>{dialog.remove();entry();};
  dialog.querySelector('[data-cancel-leave]').onclick=()=>dialog.close();
 };
 else dialog.querySelector('[data-logout]').onclick=()=>{api.clearSession();dialog.remove();entry();};
}
let viewerAccessCheck;
function verifyViewerAccess(revision){
 if(viewerAccessCheck?.revision===revision)return viewerAccessCheck.promise;
 const projectId=project.id;
 const promise=readViewerProject(api,projectId).then(fresh=>{
  if(revision!==epoch)return false;
  project=fresh;
  setCurrency(fresh.currency);
  return true;
 }).catch(error=>{
  if(revision!==epoch)return false;
  if(error.code===VIEWER_ACCESS_ENDED){entry(undefined,{viewerError:error.message});return false;}
  throw error;
 }).finally(()=>{
  if(viewerAccessCheck?.revision===revision)viewerAccessCheck=undefined;
 });
 viewerAccessCheck={revision,promise};
 return promise;
}
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'&&project&&mode==='viewer')
  void verifyViewerAccess(epoch).catch(()=>{});
});

function shell(viewerVerified=false){
 releaseShellLayout();
 releaseNotificationBell();
 const revision=++epoch;
 api.setDeviceContext({projectId:project.id,mode,identityStorage:identityStore});
 app.innerHTML=appShellMarkup({project,mode,screen});
 releaseShellLayout=bindAppShellLayout(app.querySelector('.native-app'));
 app.querySelector('[data-menu]')?.addEventListener('click',openWorkspaceMenu);
 releaseNotificationBell=bindProjectNotificationBell({button:app.querySelector('[data-notifications]'),api,project,mode,readState:notificationReadState,owner:app,isCurrent:()=>revision===epoch});
 app.querySelector('[data-plan]')?.addEventListener('click',()=>openSubscriptionStatus({api,container:app,project,mode,isCurrent:()=>revision===epoch,onPlans:()=>{screen='plans';shell();}}));
 app.querySelector('[data-subscribe]')?.addEventListener('click',()=>{screen='plans';shell();});
 app.querySelectorAll('[data-page]').forEach(b=>{
  const target=b.dataset.page;
  b.onclick=()=>{if(revision!==epoch||mode==='viewer'&&target==='cashier')return;screen=target;shell();};
 });
 const content=app.querySelector('#content');content.innerHTML='<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';window.scrollTo({top:0,behavior:'instant'});void load(content,revision,viewerVerified===true);
 renderDeviceBanner({api,container:app.querySelector('.workspace'),project,mode,identityStorage:identityStore,isCurrent:()=>revision===epoch});
}
async function load(content,revision,viewerVerified){try{
 if(mode==='viewer'&&!viewerVerified&&!await verifyViewerAccess(revision))return;
 if(revision!==epoch)return;
 if(screen==='settings'){
  content.innerHTML='<h2>الإعدادات</h2>';
  renderThemeSettings({container:content,controller:themeController,isCurrent:()=>revision===epoch});
  renderOwnerPasswordAction({api,container:content,project,mode,isCurrent:()=>revision===epoch});
  renderProjectSharing({api,container:content,project,mode,isCurrent:()=>revision===epoch});
  renderDeviceControl({api,container:content,project,mode,isCurrent:()=>revision===epoch});
  renderCurrencySettings({api,container:content,project,mode,isCurrent:()=>revision===epoch,onSaved:shell});
  const faq=document.createElement('button');faq.type='button';faq.className='outline';faq.dataset.openFaq='';faq.textContent='الأسئلة الشائعة';content.append(faq);faq.onclick=()=>{if(revision===epoch&&content.isConnected){screen='faq';shell();}};
 }else if(screen==='faq'){
  renderFaq({container:content,isCurrent:()=>revision===epoch,onBack:()=>{screen='settings';shell();}});
 }else if(screen==='accounts'){
  let accounts=content,debtLinks;
  if(mode==='viewer'){
   content.innerHTML=`<div class="viewer-project"><span>${escape(project.name||'المحل')}</span><span class="badge">مشاهدة فقط</span></div>
    <section data-viewer-accounts></section><div class="actions viewer-debt-links"><button type="button" class="outline" data-customers>ديون الزبائن</button><button type="button" class="outline" data-suppliers>حسابات الموردين</button></div>`;
   accounts=content.querySelector('[data-viewer-accounts]');
   debtLinks=content.querySelector('.viewer-debt-links');
   accounts.innerHTML='<div class="skeleton" role="status" aria-label="جارٍ تحميل الحسابات"></div>';
   for(const section of ['customers','suppliers'])content.querySelector(`[data-${section}]`).onclick=()=>{screen=section;shell();};
  }
  await renderFinancialAccounts({api,project,container:accounts,isCurrent:()=>revision===epoch,debtLinks,periodMode:accountPeriod,onPeriodChange:value=>{accountPeriod=value;shell();},mode,onTransfer:mode==='owner'&&window.SHARIKX2_CONFIG.transfers===true?()=>openTransfer({api,projectId:project.id,mode,storage:sessionStore,onSaved:shell}):undefined});
  if(revision!==epoch)return;
  renderCurrencySettings({api,container:content,project,mode,isCurrent:()=>revision===epoch,onSaved:shell});
 }else if(['customers','suppliers'].includes(screen)){
  const kind=screen,projectId=project.id,current=()=>revision===epoch;
  const options={api,projectId,mode,storage:sessionStore,isCurrent:current,onSaved:shell};
  await renderDebtDirectory({container:content,kind,mode,view:debtViews[kind],isCurrent:current,loadSnapshot:()=>api.debts(projectId),
   onBack:()=>{screen=mode==='viewer'?'accounts':'cashier';shell();},onOpen:person=>personDetails(kind,person),
   onAdd:()=>kind==='customers'?openCustomer(options):openSupplierCreate(options),onPurchase:()=>openPurchase(options),
   onEdit:person=>kind==='customers'?openCustomerEditor({...options,customer:person}):openSupplierEditor({...options,supplier:person}),
   onPayment:person=>personPayment(kind,person,revision,projectId),
   onArchive:async person=>{if(window.confirm('هل تريد أرشفة المورد؟')){await api.archiveSupplier(projectId,person.id);if(current())shell();}}
  });
 }else if(screen==='cashier'){
  content.innerHTML=`${cashierActions()}<section data-activity></section>`;
  content.querySelector('[data-customers]').onclick=()=>{screen='customers';shell();};content.querySelector('[data-suppliers]').onclick=()=>{screen='suppliers';shell();};
  if(mode==='owner'){content.querySelector('[data-sale]').onclick=()=>openSale({api,projectId:project.id,mode,storage:sessionStore,isCurrent:()=>revision===epoch,onSaved:shell});content.querySelector('[data-expense]').onclick=()=>openExpense({api,projectId:project.id,mode,container:app,storage:sessionStore,isCurrent:()=>revision===epoch,onSaved:shell});content.querySelector('[data-purchase]').onclick=()=>openPurchase({api,projectId:project.id,mode,storage:sessionStore,isCurrent:()=>revision===epoch,onSaved:shell});}
  await renderActivity({api,projectId:project.id,container:content.querySelector('[data-activity]'),isCurrent:()=>revision===epoch,mode,onSaved:shell,storage:sessionStore,allowMutations:window.SHARIKX2_CONFIG.expenseMutations===true,onSale:saleDetails});
 }else if(screen==='plans'){
  await renderSubscriptionPlans({api,container:content,projectId:project.id,mode,isCurrent:()=>revision===epoch,onBack:()=>{screen='cashier';shell();}});
 }else if(screen==='reports'){
  await renderReports({api,project,container:content,state:reportState,isCurrent:()=>revision===epoch,native:mode==='viewer',onAccounts:()=>{screen='accounts';shell();}});
 }else if(screen==='partners'){
  await renderPartners({api,projectId:project.id,project,storage:sessionStore,container:content,mode,isCurrent:()=>revision===epoch,onSaved:shell,onPlans:()=>{screen='plans';shell();}});
 }else if(screen==='products'){
  await renderInventory({api,projectId:project.id,project,container:content,headingActions:app.querySelector(mode==='viewer'?'[data-viewer-page-actions]':'[data-heading-actions]'),isCurrent:()=>revision===epoch,mode,onSaved:shell,onPlans:()=>{screen='plans';shell();},viewStore:inventoryViewStore});
 }else{
  const table=screen==='cashier'?'sales':'products';const select=table==='sales'?'*,customer:sharikx2_customers(name,phone)':'*';let rows=await api.rows(table,project.id,select,0,table==='products'?{active:'eq.true'}:{});if(revision!==epoch)return;let offset=rows.length,hasMore=rows.length===20;
  content.innerHTML=`<h2>${table==='sales'?'سجل المبيعات':'البضاعة'}</h2><p class="muted small">عرض للقراءة فقط — عمليات الإضافة والتعديل قيد التنفيذ.</p><label>بحث في السجلات المحملة<input id="search" type="search" placeholder="ابحث بالاسم أو الرقم"></label><div id="rows"></div><p id="list-error" role="alert"></p><button id="more" class="outline">تحميل المزيد</button>`;
  if(table==='sales'){renderExpenses({api,projectId:project.id,container:content,isCurrent:()=>revision===epoch,mode,onSaved:shell,allowMutations:window.SHARIKX2_CONFIG.expenseMutations===true});if(mode==='owner'){const actions=document.createElement('div');actions.className='actions';actions.innerHTML='<button class="primary" data-new-sale>مبيعة جديدة</button><button data-new-expense>مصروف جديد</button>';content.prepend(actions);actions.querySelector('[data-new-sale]').onclick=()=>openSale({api,projectId:project.id,mode,storage:sessionStore,isCurrent:()=>revision===epoch,onSaved:()=>{notice('تم اعتماد المبيعة وإضافة المبلغ للحساب');shell();}});actions.querySelector('[data-new-expense]').onclick=()=>openExpense({api,projectId:project.id,mode,container:app,isCurrent:()=>revision===epoch,onSaved:()=>{notice('تم تسجيل المصروف وخصمه من الحساب');shell();},storage:sessionStore});}}
  const draw=()=>{const q=content.querySelector('#search').value;const shown=rows.filter(x=>`${x.name||''} ${x.customer?.name||''} ${x.sale_number||''}`.includes(q));content.querySelector('#rows').innerHTML=shown.map(x=>table==='sales'?`<button class="panel row record" data-sale="${escape(x.id)}"><div><b>مبيعة #${escape(x.sale_number)}</b><p>${escape(x.customer?.name||'زبون غير محدد')}</p><p class="muted">${escape(x.customer?.phone||'بدون رقم جوال')}</p><small>${escape(timestamp(x.created_at))}</small></div><div><strong>${money(x.total)}</strong><span class="badge">${escape(status(x.status))}</span></div></button>`:`<article class="panel"><p class="eyebrow">${escape(x.category||'بدون تصنيف')}</p><h2>${escape(x.name)}</h2><div class="metrics"><span>الوحدة<br><b>${escape(x.unit||'قطعة')}</b></span><span>سعر البيع<br><b>${money(x.sale_price,2)}</b></span></div><p class="muted">${escape(x.notes||'')}</p></article>`).join('')||'<div class="panel">لا توجد نتائج</div>';content.querySelector('#more').hidden=!hasMore;content.querySelectorAll('[data-sale]').forEach(b=>b.onclick=()=>saleDetails(b.dataset.sale));};
  content.querySelector('#search').oninput=draw;content.querySelector('#more').onclick=async e=>{const b=e.target;b.disabled=true;b.textContent='جارٍ التحميل…';try{const next=await api.rows(table,project.id,select,offset,table==='products'?{active:'eq.true'}:{});if(revision!==epoch)return;rows.push(...next);offset+=next.length;hasMore=next.length===20;draw();}catch(error){content.querySelector('#list-error').textContent=error.message;}finally{b.disabled=false;b.textContent='تحميل المزيد';}};draw();
 }
}catch(error){
 if(revision!==epoch)return;
 const target=content.querySelector('[data-viewer-accounts]')||content;
 target.innerHTML='<div class="panel"><p role="alert"></p><button class="outline">إعادة المحاولة</button></div>';
 target.querySelector('p').textContent=error.message;
 target.querySelector('button').onclick=shell;
}}
function saleDetails(id){const revision=epoch,projectId=project.id;return openSaleDetails({api,container:app,projectId,saleId:id,mode,storage:sessionStore,isCurrent:()=>revision===epoch,onReturn:sale=>openReturn({api,projectId,mode,sale,storage:sessionStore,isCurrent:()=>revision===epoch,onSaved:()=>shell()})});}
function personPayment(kind,person,revision=epoch,projectId=project.id){
 if(revision!==epoch)return;
 const options={api,projectId,mode,storage:sessionStore,isCurrent:()=>revision===epoch,onSaved:shell};
 return kind==='customers'?openCollection({...options,customer:person}):openPayment({...options,supplier:person});
}
function personDetails(kind,person){const revision=epoch,projectId=project.id;return openDebtDetails({api,container:app,projectId,kind,person,mode,storage:sessionStore,isCurrent:()=>revision===epoch,onSaved:shell,onDebtSale:customer=>openSale({api,projectId,mode,storage:sessionStore,initialCustomer:customer,isCurrent:()=>revision===epoch,onSaved:shell}),onCollect:person=>personPayment(kind,person,revision,projectId)});}
document.addEventListener('click',event=>{if(event.target.closest?.('#logout')){api.clearSession();forgetProject(sessionStore);}},true);
// Reload keeps the opened shop (token and project are both per tab); otherwise start at the entry screen.
const accessUrl=new URL(location.href);
if(googleOwnerCallback(accessUrl)){
 history.replaceState(history.state,'',cleanGoogleOwnerCallback(accessUrl));
 app.innerHTML=entryFrame('<p role="status">جارٍ التحقق من دخول المالك بحساب Google…</p>','login');
 completeGoogleOwnerLogin({api,location:accessUrl,storage:sessionStore,identityStorage:identityStore})
  .then(opened=>openProject(opened,'owner'),error=>entry(error.message));
}else if(restoredProject&&api.auth&&(!restoredProject.backendScope||restoredProject.backendScope===api.config.url))
 void openProject(restoredProject.project,restoredProject.role,{restoring:true});
else if(isViewerInvitation(accessUrl)){
 accessUrl.searchParams.delete('join');
 history.replaceState(history.state,'',accessUrl);
 entry(undefined,{viewerEntry:true});
}else entry();
if(!window.SHARIKX2_CONFIG&&!offlineScope)notice('تعذر تحميل إعدادات الاتصال؛ اتصل بالإنترنت ثم أعد تحميل التطبيق.');
if('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js').then(reg=>{reg.addEventListener('updatefound',()=>{const worker=reg.installing;if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller){const button=document.createElement('button');button.className='primary';button.textContent='تحديث التطبيق الآن';button.onclick=()=>{worker.postMessage({type:'SKIP_WAITING'});location.reload();};document.querySelector('#notice')?.append(button);}});});}).catch(()=>notice('تعذر تهيئة التثبيت؛ يمكنك الاستمرار باستخدام المتصفح'));
