import {openOwnerInvoiceAdjustment} from './owner-invoice-adjustment-ui.js';
import {INVOICE_DISCOUNT,isInvoiceAdjustment,invoiceAdjustmentMessage} from './owner-invoice-adjustment.js';
import {openPartnerAmendment,openOwnerExpenseAmendment} from './owner-amendment-ui.js';
import {amendmentMessage} from './owner-amendment.js';
import {openStockMetadata,openStockCorrection,stockCorrectionReviewMarkup} from './stock-correction-ui.js';
import {checkedPartnerSetup,openingCapitalReview,proposedSetupCapital,setupTotalMatches} from './owner-partner-setup.js';
import {partnerEntryAvailability} from './owner-partner-entry.js';
import {renderPartnerEntry,partnerEntryReviewMarkup} from './owner-partner-entry-ui.js';
import {openingStockMarkup,bindOpeningStockList,openingReviewMarkup} from './opening-stock-ui.js';
import {openingReviewBatch,canEditOpeningReview,openingEnteredValue} from './opening-stock-view.js';
import {openingSetupMarkup,openingLockedMarkup,openingProgress,canOpenSetupPartners,openingSetupStatus} from './opening-setup-ui.js';
import {createLoadingController} from './loading-ui.js';
import {createOwnerDeviceControl} from './owner-device-control.js';
import {ownerDeviceBanner,ownerDeviceDetails} from './owner-device-control-ui.js';
import {businessCategoryOptions,readBusinessType,browserPreferenceStorage} from './shop-business-type.js';
import {openBusinessType} from './shop-business-type-ui.js';
// New SharikX2 owner path on the web (Figma 03–16 setup, 19 cashier, 26–27 sale, 34–36 accounts/partners).
// Same server functions and payloads as the Android OwnerPathScreen. Totals shown before confirming are
// display only; confirmed numbers always come from the server.
import {escape,money as fmt,currency,setCurrency,timestamp} from './ui.js';
import {currencySymbol} from './currency.js';
import {createOwnerPath,createOpeningMoney,createOpeningStock,deviceId,number,FREE_PRODUCTS} from './owner-path-store.js';
import {renderThemeSettings} from './theme-ui.js';
import {renderReports,createReportState} from './report-ui.js';
import {openBarcodeScanner,normalizeBarcode} from './barcode-scanner.js';
import {icon} from './owner-path-icons.js';
import {openOwnerPassword} from './owner-password-ui.js';
import {openProjectSharing} from './project-sharing-ui.js';
import {openReceiptUpload} from './receipt-upload-ui.js';
import {receiptUploadTarget} from './receipt-upload.js';
import {projectShareText} from './project-sharing.js';
import {ownerRecoveryStatus} from './project-recovery.js';
import {renderCurrencySettings} from './currency-ui.js';
import {renderFaq} from './faq-ui.js';
import {PRIVACY_UPDATED,PRIVACY_SECTIONS} from './owner-path-privacy.js';
import {hasActiveSubscription} from './subscription.js';
import {renderSubscriptionPlans} from './subscription-ui.js';
import {mountSubscriptionRequestSummary,openSubscriptionRequests} from './subscription-requests-ui.js';
import {openSubscriptionSubmission} from './subscription-submit-ui.js';
import {renderMonthlyPlan} from './monthly-plan-ui.js';
import {openProjectNotifications} from './project-notifications-ui.js';
import {subscriptionNotice,notificationSignature} from './project-notifications.js';
import {ownerSaleSubtotal,ownerSaleTotal,ownerSalePayment,saleCheckoutRejection,ownerExpenseSettlement,expenseCashAmount} from './owner-path-money.js';
import {decimalSum} from './decimal-sum.js';
import {transferValues} from './owner-account-manager.js';
import {openOwnerAccountManager} from './owner-account-manager-ui.js';
import {renderOwnerAccounts} from './owner-accounts-ui.js';
import {ownerPartnersMarkup,renderOwnerPartnerHistory} from './owner-partners-ui.js';
import {offlinePartnerProtocols,offlinePartnerSupported,offlineWithdrawalSettlement,partnerExitDraft,OFFLINE_SHARES,offlineSharesSupported,offlineSharesIntent} from './owner-offline-partners.js';
import {movementGroups,movements,approvedWithdrawal,exitBalance,partnerMovementValues,partnerMovementReview,exitPaymentReview,partnerAccountEffect} from './owner-partner-movements.js';
import {mountApprovalLedger} from './owner-approval-ledger-ui.js';
import {ownerApprovalReviewPeriod} from './owner-approval-history.js';
import {ownerApprovalAvailability} from './owner-approval-availability.js';
import {openOwnerApprovals} from './owner-approval-ui.js';
import {renderOwnerHistory} from './owner-operation-history-ui.js';
import {ownerReturnRejection} from './owner-sale-return.js';
import {openOwnerSaleReturn} from './owner-sale-return-ui.js';
import {renderOwnerPurchase} from './owner-purchase-ui.js';
import {ownerPurchaseBreakdown,ownerPurchaseSettlementSupported,prefillOwnerPurchaseDraft} from './owner-purchase.js';
import {isMeasuredUnit} from './sale-quantity.js';
import {measuredPriceTitle} from './sale-quantity-edit.js';
import {openSaleQuantityEdit} from './sale-quantity-edit-ui.js';
import {addScannedSaleLine,saleProductMatches} from './owner-sale-cart.js';
import {openOwnerSalePicker} from './owner-sale-picker-ui.js';
import {productListContent} from './product-list-ui.js';
import {renderOwnerSuppliers} from './owner-suppliers-ui.js';
import {openOwnerCustomerLedger,openOwnerCustomerCollection,openOwnerDebtCorrection} from './owner-customer-debt-ui.js';
import {openOwnerSupplierPayment} from './owner-supplier-payment-ui.js';
import {normalizeDebtSnapshot} from './debt-model.js';
import {debtDirectory} from './debt-directory.js';
import {cashierActions,cashierHeading,cashierPlan,listSkeleton,primaryHeading,primaryNavigation} from './primary-page-ui.js';
import {renderInventory} from './inventory-ui.js';
import {openProductEditor} from './inventory-mutation.js';
import {createInventoryViewStore} from './inventory-view-state.js';
import {catalogProtocols,offlineProductEdit} from './owner-offline-catalog.js';
import {browserOffline,createOwnerOfflineTrade,offlinePaymentAmount,offlineTradeError,offlineTradeLabel,offlineTradePendingMessage} from './owner-offline-trade.js';
import {correctionProtocols,offlinePurchaseReturnEligible,PURCHASE_RETURN,SUPPLIER_COST_DISCOUNT,supplierCostIntent,supplierCostProducts} from './owner-offline-corrections.js';
import {offlineDebtPaymentsMarkup} from './owner-offline-debt-ui.js';
import {catalogDraftKey,createOwnerInventoryCatalog} from './owner-inventory-catalog.js';

const openingMoney=v=>v===null||v===undefined||v===''?'—':fmt(v,7);
const m=v=>v===null||v===undefined||v===''?'—':fmt(v,2);
const e=escape;
const STATUS={done:'مكتمل',in_progress:'قيد الاستكمال',not_started:'لم تكتبه بعد'};
const ERRORS={DEBT_REVIEW_CHANGED:'تغيّرت قائمة الديون. حدّث الصفحة وراجعها من جديد قبل التأكيد.',DEBT_AMOUNT_REQUIRED:'أكمل مبالغ الديون المعلّقة قبل التأكيد.',DEBT_ALREADY_CONFIRMED:'تم تأكيد هذا الدين. حدّث القائمة لمراجعة وضعه.',DEBT_NOT_FOUND:'هذا الدين لم يعد في القائمة. حدّث الديون السابقة.',FREE_PARTNER_LIMIT:'الخطة المجانية تسمح بشريكين فعالين. اشترك لإضافة شريك آخر.',INSUFFICIENT_PARTNER_CAPITAL:'رأس المال المنقول أكبر من رصيد الشريك. أعد مراجعة المبالغ.',EXPLICIT_SHARES_REQUIRED:'أدخل نسبًا صريحة لكل الشركاء ومجموعها 100%.',INVALID_CAPITAL_TRANSFER:'راجع مبالغ رأس المال المنقولة من الشركاء.',REVISION_CHANGED:'تغيّرت بيانات المحل. أعد تحميلها وراجع المبالغ والنسب.',DEVICE_STILL_ACTIVE:'الجهاز القديم ظهر خلال آخر 24 ساعة. اطلب نقل التحكم ووافق عليه منه.',OWNER_REQUIRED:'هذا الحساب ليس مالك المحل.',STALE_REVISION:'تغيّرت بيانات المحل. أعد التحميل وراجع.',INSUFFICIENT_STOCK:'الكمية أكثر من المتاح.',FREE_PLAN_LIMIT:'وصلت حد الخطة المجانية.'};
const friendly=error=>{const amendment=invoiceAdjustmentMessage(error)||amendmentMessage(error);if(amendment)return amendment;const raw=String(error?.message||error||'');for(const [code,text] of Object.entries(ERRORS))if(raw.includes(code))return text;
  if(/[؀-ۿ]/.test(raw))return raw;return 'تعذر إكمال الطلب. تحقق من الاتصال وحاول مرة ثانية.';};
const dec=v=>{const n=Number(v);return Number.isFinite(n)?n:0;};
const sum2=values=>decimalSum(values.map(dec));
const saleTotalLabel=(subtotal,raw)=>{try{return m(ownerSaleTotal(subtotal,number(raw||'0',2,'1000000000000')));}catch{return 'راجع الخصم';}};

export function mountOwnerPath({app,api,project,onExit,notice,theme,initialPage,offlineShell=false}){
  const localMode=()=>offlineShell||browserOffline();
  const device=deviceId(api),flow=createOwnerPath({api,project:project.id,device});
  const offline=createOwnerOfflineTrade({api,project:project.id,device});
  let syncError='';
  const devices=createOwnerDeviceControl({api,projectId:project.id,deviceId:device,storage:window.localStorage});
  const moneyFlow=createOpeningMoney({api,project:project.id,device}),stockFlow=createOpeningStock({api,project:project.id,device});
  const reportState=createReportState();
  const cashierBrowse={query:'',limit:20},historyBrowse={query:'',limit:20};
  let debtData=null,deviceInfo=null;
  const stockFilter={query:'',category:''};
  const supplierView={query:'',archived:false,limit:20};
  const customerView={query:'',archived:false,limit:20};
  const inventoryView=createInventoryViewStore();
  let partnerHistoryFilter='all',partnerEntryStage=0,partnerExpanded=false;
  let state=null,page='cashier',busy=false,closed=false,selectedPartner=null,moneyState=null,stockState=null,stockReviewOpen=false,stockCorrectionOpen=false,returnTo='cashier',setupOrigin='cashier',debtsReturn='cashier',ledgerOrigin='cashier',ledgerScroll=0;
  const ledgerPositions={customers:0,suppliers:0};
  const alive=()=>!closed&&app.isConnected;
  const say=text=>notice?.(text);
  const catalog=createOwnerInventoryCatalog({api,projectId:project.id,flow,beforeWrite:beforeCatalogWrite});
  function showError(text){const node=app.querySelector('[data-error]');if(node){node.textContent=text;node.hidden=false;node.scrollIntoView({block:'nearest'});}else say(text);}
  const loadingController=createLoadingController({document:app.ownerDocument});let finishLoading=null;
  function loading(on){if(on){finishLoading??=loadingController.begin();}else{finishLoading?.();finishLoading=null;}}
  // Device control (same model as the app): only the controlling device may write. A new device asks
  // for control; the current device approves; takeover only after the old device is away 24 hours.
  const DEVICE_NAME='متصفح SharikX2';
  const deviceRpc=(name,extra={})=>api.rpc(name,{p_project_id:project.id,p_device_id:device,...extra});
  async function guardedLoad(){
    deviceInfo=await deviceRpc('claim_sharikx2_device_control_v1',{p_device_name:DEVICE_NAME});
    if(!deviceInfo?.is_active)throw new Error('DEVICE_CONTROL_REQUIRED');
    return flow.load();
  }
  function requireOnlineWrite(){
    if(localMode())throw Error('هذه العملية تحتاج اتصالًا بالخادم.');
    if(offline.hasPending())throw Error(offlineTradePendingMessage);
  }
  async function beforeCatalogWrite(isCurrent){
    if(!isCurrent())throw Error('تغيّرت الشاشة. افتح البضاعة وحاول مجددًا.');
    requireOnlineWrite();
    const generation=api.generation,fresh=await guardedLoad();
    requireOnlineWrite();
    if(!isCurrent()||api.generation!==generation)throw Error('تغيّرت الشاشة. افتح البضاعة وحاول مجددًا.');
    state=fresh;
    if(fresh.pending)throw Error('تحقق من نتيجة الطلب السابق أولاً.');
  }
  const deviceError=error=>/DEVICE_CONTROL_REQUIRED|DEVICE_CONTROL_CHANGED|DEVICE_NOT_ACTIVE/.test(String(error?.message||error));
  let runRevision=0;
  const controlLocks=new WeakMap();
  async function run(work,done){
    if(busy||!alive())return;const revision=++runRevision;busy=true;loading(true);
    const controls=[...app.querySelectorAll('button,input,select')];
    for(const node of controls){const lock=controlLocks.get(node)||{count:0,disabled:node.disabled};lock.count++;controlLocks.set(node,lock);node.disabled=true;}
    try{const value=await work();if(!alive()||revision!==runRevision)return;busy=false;loading(false);await done?.(value);}
    catch(error){if(!alive()||revision!==runRevision)return;busy=false;loading(false);if(deviceError(error)){page='device';closeSheet();render();return;}try{state=flow.snapshot();}catch{try{state=flow.offlineCached();}catch{}}render();showError(friendly(error));}
    finally{
      // A read may open a sheet without replacing its parent. Restore that
      // parent's original disabled states; nested reloads retain their own lock.
      for(const node of controls){const lock=controlLocks.get(node);if(--lock.count===0){controlLocks.delete(node);if(node.isConnected)node.disabled=lock.disabled;}}
      if(alive()&&revision===runRevision){busy=false;loading(false);}
    }
  }
  const reload=target=>{page=target;closeSheet();run(localMode()?flow.offlineCached:guardedLoad,value=>{state=value;render();resumeOffline();});};
  const go=target=>{page=target;closeSheet();render();window.scrollTo(0,0);resumeOffline();};
  const post=(action,values,target)=>run(()=>flow.command(action,values),()=>{say('تم الحفظ');reload(target);});

  const syncPages=()=>['cashier','history','inventory','customers','suppliers','accounts','profits','statement','reports','sale'].includes(page);
  function resumeOffline(){
    if(!alive()||busy||browserOffline()||document.visibilityState==='hidden'||app.querySelector('dialog[open]')||!syncPages())return;
    if(offlineShell){window.location.reload();return;}
    const pending=offline.rows().length>0;
    if(!pending&&!state?.local_only)return;
    run(async()=>{
      syncError='';
      if(!pending)return guardedLoad();
      try{return await offline.sync(guardedLoad);}
      catch(error){syncError=offlineTradeError(error);return null;}
    },fresh=>{
      if(fresh){
        state=fresh;
        if(pending)say('تمت مزامنة العمليات المحفوظة');
        if(['customers','suppliers'].includes(page)){openDebts(page);return;}
      }
      render();
    });
  }
  function offlineBanner(){
    if(!syncPages())return '';
    const count=offline.rows().length;
    if((!count&&!localMode())||(page==='reports'&&count))return '';
    return `<section class="op-card offline-trade-banner" role="status">
      <b>${count?`عمليات بانتظار المزامنة (${count})`:'أنت دون اتصال'}</b>
      <p class="muted">${e(syncError||offline.review()||(localMode()?'تُعرض آخر بيانات مؤكدة. العمليات المحفوظة هنا تُرسل عند عودة الاتصال.':'العمليات محفوظة على هذا المتصفح بانتظار تأكيد الخادم.'))}</p>
      ${count?'<button type="button" class="outline" data-pending-operations>عرض العمليات المنتظرة</button>':''}</section>`;
  }
  function showPendingOperations(){
    sheet('عمليات بانتظار المزامنة',pendingHistory().markup+(offline.review()?'<p class="op-warn">'+e(offline.review())+'</p>':''),[
      ['مزامنة الآن',()=>{if(browserOffline())return say('اتصل بالإنترنت لبدء المزامنة.');closeSheet();resumeOffline();}],
      ['إغلاق',closeSheet]
    ]);
  }
  function pendingHistory(query='',limit=Infinity){
    const needle=query.trim().toLocaleLowerCase();
    const rows=offline.rows().filter(({action,values,recorded_at})=>!needle||[
      offlineTradeLabel(action),values.metadata?.name??values.expected_metadata?.name??values.name,values.description,values.note,values.reason,recorded_at,
      ...(values.items||[]).map(item=>item.name)
    ].some(value=>String(value??'').toLocaleLowerCase().includes(needle)));
    const visible=rows.slice(0,limit);
    const markup=visible.map(({action,values,local,recorded_at})=>{
      const amount=action==='sale'?ownerSaleTotal(ownerSaleSubtotal(values.items),values.discount):
        action==='purchase'?ownerPurchaseBreakdown(values.items,values.fraction_settlement_version===1).total:
        action==='expense'?expenseCashAmount(values):local?.amount??offlinePaymentAmount(action,values);
      const label=values.category==='daily_wage'?'يوميات':action==='debt_action'?(values.kind==='transfer'?'نقل دين':'شطب دين'):offlineTradeLabel(action);
      return `<article class="op-card offline-trade-operation"><div class="op-row"><b>${e(label)}</b>${amount==null?'':`<bdi>${action==='sale_return'?'≈ ':''}${e(m(amount))}</bdi>`}</div>
        ${catalogProtocols[action]?`<p>${e(values.metadata?.name??values.expected_metadata?.name??values.name)}</p>`:''}
        <div class="op-row"><small class="muted"><bdi>${e(timestamp(recorded_at))}</bdi></small>${pill('بانتظار المزامنة')}</div></article>`;
    }).join('');
    return {markup,count:visible.length,remaining:rows.length-visible.length};
  }
  const saveDetail=(kind,snapshot=state)=>(id,value)=>{
    try{offline.cacheDetail(snapshot,kind,id,value);}catch{/* Continue showing server data when storage is unavailable. */}
  };
  function cachedSale(id,customerId){
    return offline.details(state,'sale').find(row=>row.id===id)?.data??
      offline.details(state,'customer').find(row=>row.id===customerId)?.data.rows.find(row=>row.type==='sale'&&row.id===id);
  }
  function cachedOperation(card){
    sheet(card.title,`<section class="op-card"><b>${e(card.subtitle)}</b><bdi>${e(m(card.amount))}</bdi><small class="muted">${e(card.date)}</small></section><p class="muted small">اتصل بالإنترنت لفتح التفاصيل الكاملة.</p>`,[['إغلاق',closeSheet]]);
  }
  function historyOptions(kind,origin,selector){
    const save=saveDetail('history');
    return {api,projectId:project.id,container:app.querySelector(selector),owner:app,offline:localMode(),
      cachedHistory:localMode()?offline.details(state,'history',{allowStale:true}).find(row=>row.id===kind)?.data:undefined,
      onSaveHistory:value=>save(kind,value),pendingRows:pendingHistory,onCachedOperation:cachedOperation,
      isCurrent:()=>alive()&&page===origin&&!busy};
  }
  function offlineSales(){
    if(!localMode()||Number(state?.offline_corrections_bridge)!==1)return '';
    const sales=offline.details(state,'sale').filter(({data})=>!['draft','pending','cancelled','returned','written_off'].includes(data.status));
    return sales.length?`<section><h3>المبيعات المحفوظة للرجوع</h3>${sales.map(({id,data})=>`<button type="button" class="outline" data-offline-sale="${e(id)}">مرتجع مبيعة #${e(data.sale_number??'')}</button>`).join('')}</section>`:'';
  }
  function submitCorrection(action,values,basis,done,message='حُفظت الحركة بانتظار المزامنة.'){
    return run(()=>offline.enqueue(state,action,values,{},basis),()=>{
      closeSheet();say(message);done();
    });
  }
  function queueCashier(action,values,drafts={},target='cashier'){
    return run(()=>offline.enqueue(state,action,values,drafts),()=>{
      closeSheet();say('حُفظت العملية على هذا المتصفح بانتظار المزامنة.');go(target);
    });
  }

  // ---------- shared pieces ----------
  const title=()=>({setup:'جهّز محلك',money:'أرصدة المحل',goods:'البضاعة الموجودة',debts:'ديون قديمة',partners:'جهّز محلك',capital:'جهّز محلك',retained:'جهّز محلك',review:state?.opening_locked?'مراجعة أرقام البداية':'مراجعة محلك',sale:'مبيعة جديدة',profits:'الشركاء',statement:'تفاصيل الحساب',accounts:'الحسابات',history:'سجل العمليات',purchase:'تسجيل فاتورة شراء',customers:'ديون الزبائن',suppliers:'حسابات الموردين',reports:'التقارير',plans:'الاشتراك',my_subscription:'اشتراكي',partner_entry:'إضافة شريك'}[page]||'الكاشير');
  const primaryPage=()=>['inventory','profits','accounts','reports'].includes(page);
  const home=()=>page==='cashier'||primaryPage();
  function header(){
    if(page==='cashier')return cashierHeading({project,owner:true});
    if(page==='statement'){
      const name=(state?.profit?.partners||[]).find(person=>person.id===selectedPartner)?.name||
        (state?.partners||[]).find(person=>person.id===selectedPartner)?.name||'حساب الشريك';
      const active=activePartner(selectedPartner);
      const actions=(active&&canRecordPartnerMovement()?`<button type="button" class="outline partner-movement-shortcut" data-move="${e(selectedPartner)}">${icon('wallet')}<span>تسجيل حركة</span></button>`:'')+
        (canReviewExit(selectedPartner)?`<button type="button" class="op-icon" data-partner-more aria-label="خيارات الشريك">${icon('more')}</button>`:'');
      return `<header class="op-head partner-statement-heading"><button type="button" class="op-icon" data-back aria-label="الرجوع للشركاء">${icon('back')}</button><h1 class="primary-page-title">${e(name)}</h1>${actions}</header>`;
    }
    if(primaryPage())return primaryHeading(page==='inventory'?'البضاعة الحالية':title(),'op-head');
    return `<header class="op-head"><button class="op-icon" data-back aria-label="رجوع">${icon('back')}</button><b class="op-title">${e(title())}</b>${page==='sale'?`<button class="op-icon" data-new-sale aria-label="مبيعة جديدة وتعليق الحالية">${icon('plus')}</button><button class="op-icon" data-held aria-label="المبيعات المعلقة">${icon('pending')}</button>`:''}</header>`;
  }
  const choice=(id,titleText,helper,on)=>`<button class="op-choice ${on?'on':''}" data-choice="${id}"><span class="op-radio" aria-hidden="true"></span><span><b>${e(titleText)}</b><small>${e(helper)}</small></span></button>`;
  const pill=(text,tone='')=>`<span class="op-pill ${tone}">${e(text)}</span>`;
  const field=(name,label,value='',unit='',attrs='')=>`<label class="op-field">${e(label)}<span class="op-input">${unit?`<i>${e(unit)}</i>`:''}<input name="${name}" value="${e(value??'')}" ${unit?'inputmode="decimal" dir="ltr"':''} ${attrs}></span></label>`;
  const steps=()=>openingProgress(3,'الشركاء والمراجعة');
  function frame(body,footer=''){
    app.innerHTML=`<section class="op-app${home()?' primary-workspace':''}" data-screen="${e(page)}">${header()}<main class="op-body">${page==='cashier'?planRow():''}<p class="op-error" data-error hidden></p>${offlineBanner()}${body}</main>${footer?`<footer class="op-foot">${footer}</footer>`:''}${home()?primaryNavigation({screen:page,owner:true}):''}</section>`;
    on('[data-offline-sale]',button=>saleReturn(button.dataset.offlineSale));
    on('[data-pending-operations]',showPendingOperations);
    app.querySelector('[data-back]')?.addEventListener('click',back);
    app.querySelector('[data-menu]')?.addEventListener('click',openSettings);
    const bell=app.querySelector('[data-bell]');
    if(bell){try{bell.classList.toggle('has-unread-notices',notificationSignature(notices())!==seenNotices());}catch{}
      bell.onclick=()=>openProjectNotifications({api,project,mode:'owner',owner:app,isCurrent:alive,
        loadNotices:async()=>{if(!busy){try{state=await flow.load();}catch{}}return notices();},
        onSeen:sig=>{try{localStorage.setItem(seenKey(),sig);}catch{}bell.classList.remove('has-unread-notices');}});}
    app.querySelector('[data-plans]')?.addEventListener('click',plans);
    app.querySelector('[data-owner-subscribe]')?.addEventListener('click',()=>go('plans'));
    app.querySelector('[data-new-sale]')?.addEventListener('click',anotherSale);
    app.querySelector('[data-held]')?.addEventListener('click',heldSales);
    app.querySelectorAll('[data-nav]').forEach(button=>button.onclick=()=>{
      if(busy)return;
      const target=button.dataset.nav;
      if(target==='goods')go('inventory');
      else if(target==='reports')go('reports');
      else{window.scrollTo(0,0);reload(target);}
    });
  }
  // In-app notices from this shop's server state (new model), same dialog as the app's bell.
  const seenKey=()=>`sharikx2-v2-notices-seen:${project.id}`;
  const seenNotices=()=>{try{return localStorage.getItem(seenKey())||'';}catch{return '';}};
  function notices(){
    const rows=[],n=(key,title,message)=>rows.push(Object.freeze({key,title,message,severity:'warning',createdAt:Date.now()}));
    const sub=subscriptionNotice(project,Date.now());if(sub)rows.push(sub);
    if(state?.pending)n('pending_request','طلب بانتظار التحقق','افتح المحل وتحقق من نتيجة الطلب السابق قبل تسجيل عملية جديدة.');
    if(deviceInfo?.is_active&&deviceInfo.requested_device_id)n(`device_${deviceInfo.requested_at||''}`,'جهاز آخر يطلب التحكم بالمحل',`${deviceInfo.requested_device_name||'جهاز جديد'} يطلب نقل التحكم. وافق أو تجاهل من الكاشير.`);
    if(state&&!state.opening_locked){const sec=state.sections||{},left=[['money','الفلوس'],['goods','البضاعة'],['debts','الديون السابقة']].filter(([id])=>sec[id]?.status!=='done').map(x=>x[1]);
      if(!state.partners_saved)left.push('الشركاء');n('setup','أكمل تجهيز محلك',left.length?`باقي: ${left.join('، ')}. بعدها ثبّت أرقام البداية.`:'كل الأقسام جاهزة. راجع وثبّت أرقام البداية.');}
    const list=state?.stock?.products||[];
    if(state&&!list.length)n('inventory_empty','لم تضف بضاعة بعد','أضف أصناف البضاعة الموجودة عندك حتى تبدأ البيع.');
    for(const r of list){const p=r.product,q=dec(p.quantity_pieces),low=p.low_stock_level==null||p.low_stock_level===''?null:dec(p.low_stock_level);
      if(!(r.confirmation||r.purchased))continue;
      if(q<=0)n(`out_${p.id}`,`نفدت كمية ${p.name}`,'سجّل فاتورة شراء حتى تقدر تبيع منه.');
      else if(low!==null&&q<=low)n(`low_${p.id}`,`كمية ${p.name} قليلة`,`المتبقي ${p.quantity_pieces} ${p.base_unit||''}.`);}
    return Object.freeze(rows);
  }
  const planLabel=()=>hasActiveSubscription(project)?'اشتراك فعّال':'الخطة المجانية';
  const planRow=()=>{const active=hasActiveSubscription(project);return cashierPlan({label:planLabel(),active,owner:true,canSubscribe:!active});};
  const on=(selector,handler)=>app.querySelectorAll(selector).forEach(node=>node.addEventListener('click',event=>{if(!busy)handler(node,event);}));
  function back(){if(busy)return say('انتظر حتى ينتهي الطلب الحالي');
    if(page==='purchase'){const previous=app.querySelector('[data-purchase-back]:not([hidden])');if(previous){previous.click();return;}}
    if(page==='partner_entry'){if(partnerEntryStage>0){partnerEntryStage--;return render();}return go('profits');}
    ({statement:()=>go('profits'),capital:()=>go('partners'),retained:()=>go('capital'),sale:()=>go('cashier'),purchase:()=>go(purchaseTarget()),history:()=>go('cashier'),plans:()=>go('cashier'),customers:returnFromLedger,suppliers:returnFromLedger,money:()=>reload(returnTo),goods:()=>reload(returnTo),review:()=>go(state?.opening_locked?'cashier':setupOrigin),debts:()=>go(debtsReturn),partners:()=>go(setupOrigin)}[page]||(()=>go('cashier')))();}

  // ---------- dialogs ----------
  let dialog=null;
  function closeSheet(){if(dialog){dialog.close();dialog.remove();dialog=null;}}
  function sheet(heading,body,buttons=[]){
    app.querySelector('[data-camera-stage] [data-barcode-scanner]')?.remove();
    closeSheet();dialog=document.createElement('dialog');dialog.className='op-sheet';
    dialog.innerHTML=`<form method="dialog" class="op-sheet-in"><header><b>${e(heading)}</b><button value="close" class="op-icon" aria-label="إغلاق">×</button></header><div class="op-sheet-body">${body}<p class="op-error" data-sheet-error hidden></p></div><div class="op-sheet-actions">${buttons.map((b,i)=>`<button type="button" class="${i===0?'primary':'outline'}" data-sheet-action="${i}">${e(b[0])}</button>`).join('')}</div></form>`;
    const opened=dialog;
    app.append(opened);opened.addEventListener('close',()=>{opened.remove();if(dialog===opened)dialog=null;});
    opened.querySelectorAll('[data-sheet-action]').forEach(node=>node.onclick=()=>{if(!busy&&opened.isConnected)buttons[Number(node.dataset.sheetAction)][1](opened);});
    dialog.showModal();return dialog;
  }
  const sheetError=(d,text)=>{const n=d.querySelector('[data-sheet-error]');n.textContent=text;n.hidden=false;};
  function plans(){go('my_subscription');}
  function mySubscriptionPage(){
    frame('<div data-my-subscription></div><section class="panel" data-my-subscription-summary></section>');
    const container=app.querySelector('[data-my-subscription]');
    const current=()=>alive()&&page==='my_subscription'&&container.isConnected;
    const load=()=>renderMonthlyPlan({api,projectId:project.id,project,container,isCurrent:current,onPlans:()=>go('plans')});
    const refresh=()=>{void load();void requests.refresh();};
    const requests=mountSubscriptionRequestSummary({
      api,container:app.querySelector('[data-my-subscription-summary]'),projectId:project.id,ownerPathDevice,isCurrent:current,
      onResume:()=>openSubscriptionSubmission({api,owner:app,projectId:project.id,ownerPathDevice,isCurrent:current,onSent:refresh}),
      onHistory:()=>openSubscriptionRequests({api,projectId:project.id,mode:'owner',owner:app,ownerPathDevice,isCurrent:current,onRefresh:refresh})
    });
    void load();
  }
  function plansPage(){
    frame('<div data-plans-box></div>');
    renderSubscriptionPlans({api,container:app.querySelector('[data-plans-box]'),projectId:project.id,mode:'owner',ownerPathDevice,isCurrent:()=>alive()&&page==='plans',onBack:()=>go('my_subscription')}).catch(error=>showError(friendly(error)));
  }
  function menu(){
    const d=sheet('الإعدادات',`<p class="muted">${e(project.name||'')}</p>`,[[theme?.mode?.()==='dark'?'الوضع الفاتح':'الوضع الداكن',()=>{theme?.toggle?.();closeSheet();render();}],['تسجيل الخروج من المحل',()=>{closeSheet();onExit();}]]);
    void d;
  }

  async function submitSaleRequest(work){
    try{return await work();}
    catch(error){
      const message=saleCheckoutRejection(error);
      if(!message)throw error;
      try{state=await guardedLoad();}catch{/* The saved cart remains available for manual refresh. */}
      throw Error(message);
    }
  }

  // ---------- pending request (unknown result) ----------
  function pending(){
    const p=state.pending;
    if(p.preview&&p.action==='prepare_lock')return lockConfirm(p.preview);
    if(p.preview&&p.action==='prepare_finance')return financeReview(p.preview);
    frame('<p class="op-lead">تحقق من نتيجة الطلب السابق قبل إرسال طلب جديد. بياناتك المحفوظة باقية.</p>',
      '<button class="primary" data-check>تحقق الآن</button><button class="outline" data-retry>إعادة إرسال الطلب نفسه</button><button class="ghost" data-cancel>إلغاء الطلب غير المؤكد</button>');
    const refreshDebt=()=>{
      if(p.action==='supplier_payment'||isInvoiceAdjustment(p.action)){openDebts('suppliers',p.payload?.values?.supplier_id);return true;}
      if(['collect_customer','debt_action'].includes(p.action)){openDebts('customers',p.payload?.values?.customer_id);return true;}
      return false;
    };
    const isCatalog=p.action==='product_create'&&catalog.pending().values?.id===p.payload?.values?.id;
    const confirmed=result=>{
      if(refreshDebt())return;
      if(isCatalog)return reload(page==='purchase'?'purchase':'inventory');
      if(result?.action==='sale')doneSale(result,p.payload?.values);
      else if(p.action==='purchase')purchaseCompleted(result);
      else reload(page);
    };
    on('[data-check]',()=>run(flow.status,result=>{if(result?.status==='confirmed')confirmed(result.receipt);else reload(page);}));
    on('[data-retry]',()=>run(p.action==='sale'?()=>submitSaleRequest(flow.retry):flow.retry,confirmed));
    on('[data-cancel]',()=>run(async()=>{const result=await flow.cancel();if(isCatalog&&result.status==='cancelled')flow.draft(catalogDraftKey,{});return flow.load();},value=>{state=value;render();}));
  }

  // ---------- cashier (Figma 19) ----------
  function setupHome(){
    if(state.opening_locked)return go('review');
    const ready=canOpenSetupPartners(state);
    frame(openingSetupMarkup(state),`<button type="button" class="primary" data-setup-partners ${ready?'':'disabled'}>${state.partners_saved?'مراجعة أرقام البداية':'متابعة إلى الشركاء'}</button>
      ${ready?'':'<small class="muted">أكمل الفلوس والبضاعة والديون القديمة أولًا.</small>'}<button type="button" class="outline" data-setup-cashier>متابعة البيع وأكمل لاحقًا</button>`);
    on('[data-open]',node=>openSetupSection(node.dataset.open,'setup'));
    on('[data-setup-cashier]',()=>go('cashier'));
    on('[data-setup-partners]',()=>openSetupSection(state.partners_saved?'review':'partners','setup'));
  }
  function openSetupSection(target,origin){
    if(!target)return;
    setupOrigin=origin;
    if(target==='money')return openMoney(origin);
    if(target==='goods')return openGoods(origin);
    if(target==='debts')debtsReturn=origin;
    if(target==='partners'&&!canOpenSetupPartners(state))return showError('أكمل الفلوس والبضاعة والديون السابقة أولًا');
    go(target);
  }
  function cashier(){
    const saveSale=saveDetail('sale');
    const s=state,ui=flow.draft('ui'),sections=s.sections||{};let checklist='';
    if(!s.opening_locked&&!ui.checklist_hidden){
      const list=s.checklist||[],done=list.filter(x=>x.status==='done').length;
      const row=(label,status,ok,target)=>`<button class="op-check" data-open="${target}"><span class="op-mark ${ok?'ok':''}" aria-hidden="true">${ok?icon('check'):''}</span><span><b>${e(label)}</b><small>${e(status)}</small></span><span class="op-chev" aria-hidden="true">${icon('back')}</span></button>`;
      checklist=`<div class="op-card"><div class="op-row"><b>أكمل تجهيز محلك</b><button class="ghost small" data-hide>إخفاء</button></div>
        <div class="op-progress">${list.map((_,i)=>`<i class="${i<done?'ok':''}"></i>`).join('')}</div><small class="muted">${done} من ${list.length}</small>
        ${row('الفلوس',STATUS[sections.money?.status]||'',sections.money?.status==='done','money')}
        ${row('البضاعة الموجودة',STATUS[openingSetupStatus(s,'goods')]||'',openingSetupStatus(s,'goods')==='done','goods')}
        ${row('الديون السابقة',STATUS[sections.debts?.status]||'',sections.debts?.status==='done','debts')}
        ${row('الشركاء والمراجعة',s.partners_saved?'محفوظ':'لم تبدأ',!!s.partners_saved,s.partners_saved?'review':'partners')}
        <button class="op-check ${s.lock_ready?'':'off'}" data-open="${s.lock_ready?'review':''}"><span class="op-lock" aria-hidden="true">${icon('lock')}</span><span><b>تثبيت أرقام البداية</b><small>${s.lock_ready?'جاهز للمراجعة والتثبيت':'يتاح بعد اكتمال الأقسام'}</small></span></button></div>`;
    }
    const held=flow.heldSales().length;
    const hasPurchaseDraft=draft=>!!(draft.items?.length||draft.entry?.product_id||draft.product_id||draft.supplier_id||draft.payments?.length||draft.paid);
    frame(`${approvalBanner()}${checklist}
      ${cashierActions({sale:'data-go="sale"',customers:'data-debts="customers"',suppliers:'data-debts="suppliers"',purchase:'data-go="purchase"',saleDraft:cart().length>0,purchaseDraft:hasPurchaseDraft(flow.draft('purchase'))})}
      ${s.opening_locked?'<button type="button" class="ghost" data-go="review">مراجعة أرقام البداية</button>':''}
      ${s.opening_locked?'':ui.checklist_hidden?'<button class="ghost" data-show>إظهار قائمة تجهيز محلك</button>':''}
      <h2 class="cashier-history-title">سجل العمليات</h2><section data-owner-inline-history></section>${offlineSales()}
      ${held?`<button type="button" class="outline cashier-held-button" data-held-list>${icon('pending')} المبيعات المعلقة (${held})</button>`:''}`);
    void renderOwnerHistory({...historyOptions('cashier','cashier','[data-owner-inline-history]'),inline:true,browse:cashierBrowse,
      onExpenseAmend:ownerExpenseAmend,expenseAmendment:state?.expense_amendment_bridge===1,descriptionAmendment:state?.expense_description_online_bridge===1,
      onSaleLoaded:sale=>saveSale(sale.id,sale),onReturn:Number(state.return_bridge)===1?id=>saleReturn(id):undefined});
    on('[data-open]',node=>openSetupSection(node.dataset.open,'cashier'));
    on('[data-go]',node=>go(node.dataset.go));
    on('[data-debts]',node=>openDebts(node.dataset.debts));
    on('[data-expense]',expense);
    on('[data-hide]',()=>{flow.draft('ui',{checklist_hidden:true});render();});
    on('[data-show]',()=>{flow.draft('ui',{checklist_hidden:false});render();});
    on('[data-held-list]',heldSales);
    bindDeviceActions();
  }

  // ---------- money (Figma 04) ----------
  function openMoney(from){returnTo=from;page='money';run(moneyFlow.load,value=>{moneyState=value;render();});}
  function money(){
    const s=moneyState;if(!s)return frame('<p>جارٍ التحميل…</p>');
    const confirmed=new Map((s.confirmed||[]).map(c=>[c.account_id,c])),draftValues=new Map((s.draft?.values_json||[]).map(v=>[v.account_id,v.counted_amount]));
    const rank=account=>{
      const type=account.type??account.account_type,name=account.name??'';
      if(type==='cash'||name.includes('كاش'))return 0;
      if(type==='bank'||name.includes('بنك'))return 1;
      if(name.includes('بال'))return 2;
      if(name.includes('جوال'))return 3;
      return 4;
    };
    const accounts=s.accounts.filter(account=>account.active!==false).sort((a,b)=>rank(a)-rank(b));
    const preview=s.pending?.preview;
    if(s.pending&&!preview)return frame('<p class="op-lead">عندك مراجعة سابقة لم تكتمل.</p>','<button class="primary" data-check>تحقق منها</button><button class="outline" data-cancel>إلغاء المراجعة</button>'),
      on('[data-check]',()=>run(moneyFlow.prepare,v=>v.status==='confirmed'?openMoney(returnTo):run(moneyFlow.load,x=>{moneyState=x;render();}))),
      on('[data-cancel]',()=>run(async()=>{await moneyFlow.cancel();return moneyFlow.load();},v=>{moneyState=v;render();}));
    const open=accounts.filter(a=>!confirmed.has(a.id));
    const unit=currencySymbol(currency());
    frame(`<h2>كم في حسابات المحل اليوم؟</h2><p class="muted">سجّل أرصدة المحل في الكاش والبنك والمحافظ، بدون فلوسك الشخصية. الحساب الفارغ يظهر بصفر في المراجعة. الأرصدة ما بتتأكد إلا بموافقتك.</p>
      ${accounts.map(a=>{const c=confirmed.get(a.id);const amount=c?(a.opening_balance!=null&&a.movement_net!=null?decimalSum([a.opening_balance,a.movement_net]):c.opening_amount??c.counted_amount):draftValues.get(a.id)??'';
        return `<div class="op-card opening-money-card"><div class="op-row"><b>${e(a.name)}</b>${c?pill('مؤكد','ok'):`<button type="button" class="outline small" data-none="${e(a.id)}" aria-pressed="false">لا يوجد</button>`}</div>
        ${field(`acc-${a.id}`,'',amount,unit,c?'disabled':'autocomplete="off" placeholder="لم تكتبه بعد"')}
        ${c?`<small class="muted">رصيد الحساب الحالي · ${e(unit)}</small>`:''}</div>`;}).join('')}`,
      open.length?'<button class="primary" data-save>حفظ</button>':'<button class="primary" data-back2>تم تأكيد الأرصدة</button>');
    app.querySelectorAll('[data-none]').forEach(button=>{
      const input=app.querySelector(`[name="acc-${CSS.escape(button.dataset.none)}"]`);
      input.setAttribute('aria-label',accounts.find(account=>account.id===button.dataset.none)?.name||'مبلغ الحساب');
      const mark=()=>{
        let zero=false;
        try{zero=Number(number(input.value,2,'1000000000000'))===0;}catch{}
        button.setAttribute('aria-pressed',String(zero));button.textContent=zero?'لا يوجد ✓':'لا يوجد';
      };
      button.onclick=()=>{input.value='0';mark();};
      input.addEventListener('input',mark);mark();
    });
    on('[data-back2]',back);
    on('[data-save]',()=>{
      const values=[];
      try{for(const a of open){const raw=app.querySelector(`[name="acc-${CSS.escape(a.id)}"]`)?.value??'';values.push({account_id:a.id,counted_amount:Number(number(raw.trim()||'0',2,'1000000000000'))}); /* the server requires a JSON number (≤2 decimals: exact) */}}
      catch{return showError('اكتب مبلغاً صحيحاً، بحد أقصى منزلتين عشريتين');}
      if(!values.length)return showError('اكتب المبلغ لكل حساب، أو اختر «لا يوجد»');
      run(async()=>{await moneyFlow.save(values);return moneyFlow.prepare();},v=>{if(v.status==='confirmed'){say('تم تأكيد أرصدة الفلوس');reload(returnTo);}else run(moneyFlow.load,x=>{moneyState=x;render();});});
    });
    // Same as the Android app: the server review is a popup over the entry page; confirming returns straight to where you came from.
    if(preview){
      let acted=false;
      const cancelReview=()=>run(async()=>{await moneyFlow.cancel();return moneyFlow.load();},v=>{moneyState=v;render();});
      const lines=preview.accounts||[];
      const d=sheet('مراجعة أرصدة المحل',`<p class="muted">راجع مبالغ المحل قبل تأكيدها كأرصدة البداية.</p>${lines.map(l=>`<div class="op-row"><span>${e(l.name)}</span><b>${m(l.opening_amount??l.counted_amount)}</b></div>`).join('')}`,
        [['تأكيد الأرصدة',()=>{acted=true;closeSheet();run(()=>moneyFlow.commit(preview.review_token),()=>{say('تم تأكيد أرصدة الفلوس');reload(returnTo);});}],
         ['رجوع للتعديل',()=>{acted=true;closeSheet();cancelReview();}]]);
      d.addEventListener('close',()=>{if(!acted){acted=true;cancelReview();}});
    }
  }

  // ---------- goods (Figma 07–10) ----------
  function dailyInventory(){
    const saved=catalog.pending();
    const shouldQueue=()=>localMode()||offline.rows().length>0;
    const cached=shouldQueue();
    const supported=action=>Number(state[catalogProtocols[action].capability])===1;
    const queueCatalog=async(action,values)=>{
      await offline.enqueue(state,action,values);
      say('تم حفظ الصنف بانتظار المزامنة.');
    };
    const onCatalogSaved=()=>{if(isCurrent()){void dailyInventory();resumeOffline();}};
    const offlineCatalog={
      project:offline.catalog,canCreate:supported('product_create')&&!saved.values,canEdit:supported('product_metadata'),
      async saveMetadata(item,changes,current){
        if(shouldQueue())return queueCatalog('product_metadata',offlineProductEdit(item,changes));
        await beforeCatalogWrite(current);
        if(current())return api.updateProduct(item.id,changes,{activeOnly:true,projectId:project.id});
      },
      async archive(item,current){
        if(shouldQueue())return queueCatalog('product_archive',offlineProductEdit(item));
        await beforeCatalogWrite(current);
        if(current())return api.archiveProduct(item.id);
      }
    };
    frame(`${saved.values?`<section class="op-card"><b>استكمال حفظ الصنف</b><p>${e(saved.values.name)}</p><button type="button" class="primary" data-resume-inventory-product>استكمال الحفظ</button></section>`:''}<section data-daily-inventory></section>`);
    const container=app.querySelector('[data-daily-inventory]');
    const isCurrent=()=>alive()&&page==='inventory'&&container.isConnected;
    const resumeButton=app.querySelector('[data-resume-inventory-product]');
    if(resumeButton){resumeButton.disabled=cached;resumeButton.onclick=()=>run(()=>catalog.resume(isCurrent),catalogCreated);}
    return renderInventory({api,projectId:project.id,project,container,isCurrent,mode:'owner',
      headingActions:app.querySelector('[data-heading-actions]'),viewStore:inventoryView,
      pendingPurchases:offline.pendingPurchases(),pendingPurchaseReturns:offline.pendingPurchaseReturns(),
      confirmedProducts:cached?(state.stock?.products||[]).map(row=>row.product):undefined,offlineCatalog,
      onSaved:onCatalogSaved,onPlans:plans,ownerPathDevice:device,
      beforeWrite:beforeCatalogWrite,onCorrect:cached?undefined:dailyStockCorrection,
      saveNew:async(payload,editorCurrent)=>{
        if(shouldQueue()){
          await queueCatalog('product_create',{...payload,unit:payload.purchase_unit});
          return {queued:true,values:{id:payload.id,name:payload.name,sale_price:payload.default_sale_price,unit:payload.purchase_unit}};
        }
        try{return await catalog.save(payload,editorCurrent);}
        catch(error){
          if(deviceError(error)&&alive()){page='device';render();return;}
          if(isCurrent()&&catalog.pending().values?.id===payload.id){state=flow.snapshot();render();showError(friendly(error));}
          throw error;
        }
      },onCreated:catalogCreated});
  }
  function catalogCreated({values,queued=false}){
    if(!alive()||page!=='inventory')return;
    const ready=dailyInventory();
    sheet(queued?'الصنف بانتظار المزامنة':'تمت إضافة الصنف',`<section class="op-card"><h3>${e(values.name)}</h3><div class="op-row"><span>سعر البيع</span><b>${m(values.sale_price)}</b></div><div class="op-row"><span>الكمية الحالية</span><b>0 ${e(values.unit)}</b></div></section>`,[
      ['تسجيل عملية شراء',()=>{
        flow.draft('purchase',prefillOwnerPurchaseDraft(flow.draft('purchase'),values.id));
        if(queued)go('purchase');else reload('purchase');
      }],['إضافة صنف آخر',()=>{closeSheet();void ready.then(()=>{if(alive()&&page==='inventory')app.querySelector('[data-inventory-add]')?.click();});}],['إغلاق',()=>{closeSheet();if(queued)resumeOffline();}]
    ]);
  }
  function dailyStockCorrection(item){
    runStock(async()=>{requireOnlineWrite();return stockFlow.load();},value=>{
      const row=value.products.find(entry=>entry.product?.id===item.id);
      if(!row&&!value.correction_pending)return showError('الصنف غير متاح للتصحيح. أعد تحميل البضاعة.');
      if(value.correction_supported!==true&&!value.correction_pending)return showError('هذا التصحيح يحتاج تحديث خدمة المشروع');
      if(value.pending&&!value.correction_pending)return showError('استكمل مراجعة بضاعة البداية أولًا.');
      stockState=value;returnTo='inventory';page='goods';stockReviewOpen=false;stockCorrectionOpen=false;
      render();correctStock(row);
    });
  }
  function runStock(work,done){
    return run(async()=>{try{return await work();}catch(error){const fresh=stockFlow.snapshot();if(Array.isArray(fresh.products))stockState=fresh;throw error;}},done);
  }
  function openGoods(from,barcode=''){
    returnTo=from;page='goods';stockReviewOpen=false;stockCorrectionOpen=false;
    runStock(stockFlow.load,value=>{
      stockState=value;render();
      if(!barcode||value.pending||value.correction_pending)return;
      const row=value.products.find(entry=>entry.product.barcode===barcode);
      if(!row&&!value.opening_locked)stockEditor(null,barcode);
      else if(row&&!row.confirmation&&!value.saves?.[row.product.id])stockEditor(row);
    });
  }
  function reviewStock(ids){
    runStock(()=>stockFlow.prepare(ids),value=>{
      if(value.status==='confirmed'||value.status==='review_reset'){if(value.status==='review_reset')say('أُغلقت المراجعة السابقة. راجع الأصناف من جديد.');openGoods(returnTo);}
      else{stockState=stockFlow.snapshot();stockReviewOpen=true;render();}
    });
  }
  function editReviewedStock(id){
    runStock(async()=>{const result=await stockFlow.cancel();const fresh=await stockFlow.load();return {result,fresh};},({result,fresh})=>{
      stockState=fresh;stockReviewOpen=false;render();
      if(!canEditOpeningReview(result,fresh,id)){say('لم يُفتح التعديل؛ تحقق من حالة الطلب والصنف أولًا.');return;}
      stockEditor(fresh.products.find(row=>row.product.id===id));
    });
  }
  function afterStockCorrection(receipt){
    stockCorrectionOpen=false;say('تم حفظ التصحيح في السجل');
    if(returnTo==='inventory'||receipt.new_product&&returnTo==='sale')reload(returnTo);else openGoods(returnTo);
  }
  function correctStock(item,omitted=false){
    if(stockState.correction_pending)return resumeStockCorrection();
    if(stockState.correction_supported!==true||omitted&&stockState.omitted_stock_supported!==true)return showError('هذا التصحيح يحتاج تحديث خدمة المشروع');
    openStockCorrection({state:stockState,item,omitted,sheet,error:sheetError,onSubmit:values=>runStock(()=>{requireOnlineWrite();return stockFlow.prepareCorrection(values);},value=>{closeSheet();if(value.status==='confirmed')return afterStockCorrection(value);stockState=stockFlow.snapshot();stockCorrectionOpen=true;render();})});
  }
  function resumeStockCorrection(){runStock(()=>stockFlow.prepareCorrection(null),value=>{if(value.status==='confirmed')return afterStockCorrection(value);stockState=stockFlow.snapshot();stockCorrectionOpen=true;render();});}
  function omittedStock(barcode){
    returnTo='sale';page='goods';stockCorrectionOpen=false;
    runStock(stockFlow.load,value=>{stockState=value;render();correctStock({product:{id:crypto.randomUUID(),barcode,quantity_pieces:'0',weighted_unit_cost:'0'},source_token:value.new_source_token},true);});
  }
  function metadataStock(item){openStockMetadata({state:stockState,item,sheet,error:sheetError,onSubmit:changes=>runStock(async()=>{
      const generation=api.generation;
      const controller=await deviceRpc('claim_sharikx2_device_control_v1',{p_device_name:DEVICE_NAME});
      if(!controller?.is_active)throw Error('DEVICE_CONTROL_REQUIRED');
      if(!alive()||api.generation!==generation)throw Error('SESSION_CLOSED');
      await api.updateProduct(item.product.id,changes,{projectId:project.id,activeOnly:true});
      return stockFlow.load();
    },fresh=>{closeSheet();stockState=fresh;render();say('تم حفظ بيانات الصنف');})});}
  function goods(){
    const s=stockState;if(!s){frame('<p>تعذر تحميل البضاعة</p><button class="outline" data-stock-retry>إعادة المحاولة</button>');on('[data-stock-retry]',()=>openGoods(returnTo));return;}
    if(stockCorrectionOpen&&s.correction_pending?.preview){
      const preview=s.correction_pending.preview;frame(stockCorrectionReviewMarkup(preview),'<button class="primary" data-correction-commit>تأكيد التصحيح</button><button class="outline" data-correction-back>رجوع للبضاعة</button>');
      on('[data-correction-commit]',()=>runStock(()=>stockFlow.confirmCorrection(preview.review_token),afterStockCorrection));
      on('[data-correction-back]',()=>{stockCorrectionOpen=false;render();});return;
    }
    if(stockReviewOpen&&s.pending?.preview){
      frame(openingReviewMarkup(s.pending.preview),'<button class="primary" data-commit>تأكيد الرصيد</button><button class="outline" data-back-stock-list>رجوع للبضاعة</button>');
      on('[data-commit]',()=>runStock(()=>stockFlow.commit(s.pending.preview.review_token),()=>{say('تم تأكيد الرصيد');openGoods(returnTo);}));
      on('[data-back-stock-list]',()=>{stockReviewOpen=false;render();});
      on('[data-review-edit]',node=>editReviewedStock(node.dataset.reviewEdit));return;
    }
    const {body,footer,view}=openingStockMarkup(s);const correction=s.correction_pending;
    frame((correction?'<section class="op-card"><b>تصحيح رصيد بانتظار التأكيد</b><p>استكمل الطلب نفسه أو ألغِ مراجعته قبل تعديل البضاعة.</p><button class="primary" data-correction-resume>استكمال مراجعة التصحيح</button><button class="outline" data-correction-cancel>إلغاء مراجعة التصحيح</button></section>':'')+body,footer);
    on('[data-correction-resume]',resumeStockCorrection);
    on('[data-correction-cancel]',()=>runStock(async()=>{await stockFlow.cancelCorrection();return stockFlow.load();},fresh=>{stockState=fresh;render();}));
    bindOpeningStockList(app,view,stockFilter,item=>{
      if(busy)return;
      if(s.correction_pending)return resumeStockCorrection();
      if(s.pending){
        if(s.pending.product_ids?.includes(item.id))return reviewStock([]);
        return sheet('لديك مراجعة رصيد معلقة','<p>استكمل المراجعة الحالية أو ألغها قبل تعديل صنف آخر.</p>',[['استكمال المراجعة',()=>{closeSheet();reviewStock([]);}],['رجوع',closeSheet]]);
      }
      if(item.confirmed)return sheet(item.name,'<p>اختر تعديل البيانات أو تصحيح رصيد البداية بقيد موثق.</p>',[['تعديل بيانات الصنف',()=>{closeSheet();metadataStock(item.server);}],['تصحيح رصيد البداية',()=>{closeSheet();correctStock(item.server);}] ]);
      if(s.saves?.[item.id])return say('تحقق من حفظ الصنف السابق أولًا عبر استكمال الحفظ.');
      stockEditor(item.server);
    });
    on('[data-add]',()=>s.correction_pending?resumeStockCorrection():s.pending?say('استكمل المراجعة السابقة أو ألغها أولًا'):s.opening_locked?correctStock({product:{id:crypto.randomUUID(),barcode:'',quantity_pieces:'0',weighted_unit_cost:'0'},source_token:s.new_source_token},true):stockEditor(null));
    on('[data-confirm]',()=>reviewStock(s.pending?[]:openingReviewBatch(view)));
    on('[data-reset-review]',()=>runStock(async()=>{await stockFlow.cancel();return stockFlow.load();},value=>{stockState=value;render();}));
    on('[data-resave]',()=>runStock(async()=>{for(const attempt of Object.values(stockFlow.snapshot().saves))await stockFlow.save(attempt.values,attempt.source_token,attempt.counted_at);return stockFlow.load();},value=>{stockState=value;render();}));
    on('[data-finish]',()=>runStock(stockFlow.finishGoods,()=>{say('تم حفظ اكتمال البضاعة');reload(returnTo);}));
    on('[data-later]',()=>reload(returnTo));
  }
  function stockEditor(row,barcode=''){
    const p=row?.product,d=row?.draft?.values_json||null,id=p?.id||crypto.randomUUID();
    const source=row?row.source_token:stockState.new_source_token;
    const units=['علبة','قطعة','كيس','كغ','غرام','لتر'];
    const dlg=sheet('صنف موجود في المحل',`<p class="muted small">بضاعة كانت موجودة قبل البداية · لا تدخل كمشتريات</p>
      ${field('name','اسم الصنف',d?.name||p?.name||'')}
      <label class="op-field">الوحدة التي تبيع بها<span class="op-input"><input name="unit" list="op-units" value="${e(d?.unit||p?.base_unit||'')}" ${p?'readonly':''}></span></label><datalist id="op-units">${units.map(u=>`<option value="${u}">`).join('')}</datalist>
      <div class="op-two">${field('qty','الكمية التي عددتها الآن',d?.counted_quantity||'','#')}${field('cost','سعر شراء الوحدة',d?.unit_cost||'','₪')}</div>
      <p class="muted small">أدخل تكلفة شراء الوحدة من البضاعة الموجودة، وليس سعر بيعها.</p>
      ${field('price','سعر البيع',d?.sale_price||p?.default_sale_price||'','₪')}<p class="muted small">لا يدخل في قيمة البضاعة، فقط للبيع</p>
      <p class="op-row"><span>قيمة هذا الصنف بسعر الشراء</span><b data-value>—</b></p>
      <details><summary>تفاصيل إضافية اختيارية</summary>${field('barcode','الباركود',d?.barcode?.startsWith('manual-')?'':(d?.barcode||p?.barcode||barcode),'',`dir="ltr" ${p?'readonly':''}`)}${p?'':`<button type="button" class="ghost small" data-scan-code>${icon('scan')} مسح باركود</button>`}${field('category','التصنيف',d?.category||'')}${field('low','تنبيه نقص المخزون',d?.low_stock_level||'','#')}${field('notes','ملاحظات',d?.notes||'')}</details>`,
      [['تأكيد الرصيد',d=>saveStock(d,true)],['حفظ بدون تأكيد',d=>saveStock(d,false)]]);
    const value=()=>{const estimate=openingEnteredValue(dlg.querySelector('[name=qty]').value,dlg.querySelector('[name=cost]').value);dlg.querySelector('[data-value]').textContent=estimate===null?'—':m(estimate);};
    dlg.querySelectorAll('[name=qty],[name=cost]').forEach(i=>i.oninput=value);value();
    const scanCode=dlg.querySelector('[data-scan-code]');
    if(scanCode)scanCode.onclick=()=>{closeSheet();openBarcodeScanner({onDetected:code=>{if(alive())stockEditor(row,code);},isCurrent:alive}).catch(()=>{});};
    function saveStock(dlg,confirm){
      const v=name=>dlg.querySelector(`[name=${name}]`).value;let values;
      try{values={product_id:id,name:v('name').trim(),unit:v('unit').trim(),barcode:v('barcode').trim()||`manual-${id}`,
        counted_quantity:number(v('qty'),3,'100000000000',true),unit_cost:number(v('cost'),4,'10000000000',true),sale_price:number(v('price'),2,'1000000000000',true),
        category:v('category'),low_stock_level:number(v('low'),3,'100000000000',true),notes:v('notes')};
        if(!values.name||!values.unit)throw new Error();
        if(confirm&&(!values.counted_quantity||!values.unit_cost))throw new Error();}
      catch{return sheetError(dlg,'راجع الاسم والوحدة والأرقام. التأكيد يحتاج الكمية وسعر الشراء.');}
      const counted=d&&d.counted_quantity===values.counted_quantity&&row?.draft?.counted_at?row.draft.counted_at:new Date().toISOString();
      runStock(async()=>{await stockFlow.save(values,source,counted);return confirm?stockFlow.prepare([id]):null;},v=>{closeSheet();if(v?.status==='confirmed'||v?.status==='review_reset'||!confirm)openGoods(returnTo);else{stockState=stockFlow.snapshot();stockReviewOpen=true;render();}});
    }
  }

  // ---------- old debts (Figma 11–12) ----------
  function debts(){
    const s=state,list=s.debts||[],grouped=Number(s.opening_debt_drafts)>=2;
    const section=kind=>{const customer=kind==='customer',rows=list.filter(d=>d.kind===kind),checked=s[customer?'customers_checked':'suppliers_checked'];
      return `<div class="op-card"><div class="op-row"><b>${customer?'لك على زبائن':'عليك لموردين'}</b>${rows.length?'':checked?pill('لا يوجد ✓','ok'):`<button class="ghost small" data-none="${kind}">لا يوجد</button>`}</div><small class="muted">${customer?'فلوس لازم تستلمها':'فلوس لازم تدفعها'}</small>
      ${rows.map(d=>`<div class="op-line"><span>${e(d.name)}</span><span><b>${m(d.amount)}</b>${pill(d.confirmed?'مؤكد':'بانتظار التأكيد',d.confirmed?'ok':'')}</span>
        ${d.confirmed?'':`<button type="button" class="ghost small" data-debt="${e(d.id)}" aria-label="تعديل دين ${e(d.name)}">تعديل</button>${grouped?`<button type="button" class="ghost small" data-delete-opening-debt="${e(d.id)}" aria-label="حذف دين ${e(d.name)}">حذف</button>`:''}`}</div>`).join('')}
      ${rows.length?`<div class="op-row"><span class="muted">المجموع المؤكد</span><b>${m(s[customer?'customers_value':'suppliers_value'])}</b></div>`:''}
      ${rows.some(d=>!d.confirmed)?`<div class="op-row"><span class="muted">المجموع بانتظار التأكيد</span><b>${m(decimalSum(rows.filter(d=>!d.confirmed&&d.amount!=null&&d.amount!=='').map(d=>d.amount)))}</b></div>`:''}
      <button class="ghost" data-add-debt="${kind}">${customer?'+ إضافة زبون عليه دين':'+ إضافة مورد له دين عليك'}</button></div>`;};
    frame(`<h2>ديون من قبل البداية</h2><p class="muted">سجّل المبلغ المتبقي اليوم فقط. هذه ديون قديمة، لا تدخل كمبيعات أو مشتريات جديدة.</p>${section('customer')}${section('supplier')}`,
      `<p class="muted small">${grouped?'الديون المحفوظة تبقى بانتظار التأكيد. بعد الانتهاء نؤكدها معًا.':'تقدر تحفظ وتكمل لاحقاً.'}</p><button class="primary" data-finish>انتهيت من تسجيل الديون السابقة</button><button class="ghost" data-later>حفظ والرجوع</button>`);
    on('[data-none]',node=>post('debts_check',{kind:node.dataset.none},'debts'));
    on('[data-add-debt]',node=>debtEditor(node.dataset.addDebt,null));
    on('[data-debt]',node=>{const d=list.find(x=>x.id===node.dataset.debt);if(d)debtEditor(d.kind,d);});
    on('[data-delete-opening-debt]',node=>{
      const debt=list.find(row=>row.id===node.dataset.deleteOpeningDebt&&!row.confirmed);
      if(!debt||!grouped)return;
      sheet('حذف الدين غير المؤكد',`<p>حذف دين ${e(debt.name)}؟ الأرصدة المالية تبقى كما هي.</p>`,[
        ['حذف الدين',()=>run(()=>flow.command('debt_delete',{id:debt.id}),()=>{
          const key=`debt:${debt.kind}`;
          if(flow.draft(key).id===debt.id)flow.draft(key,{});
          reload('debts');
        })],['إلغاء',closeSheet]]);
    });
    on('[data-finish]',()=>{
      if(grouped)return reviewOpeningDebts(list);
      return run(()=>flow.command('debts_finish',{}),()=>reload(debtsReturn));
    });
    on('[data-later]',()=>go(debtsReturn));
  }
  function reviewOpeningDebts(rows){
    const debts=structuredClone(rows),missing=debts.find(row=>!row.confirmed&&(row.amount==null||row.amount===''));
    if(missing)return showError('أكمل مبلغ الدين: '+missing.name);
    const group=(kind,title)=>{
      const entries=debts.filter(row=>row.kind===kind);
      return `<section class="op-card"><h3>${title}</h3>${entries.map(row=>`<div class="op-row"><span>${e(row.name)}<small class="muted">${row.confirmed?'مؤكد سابقًا':'بانتظار التأكيد'}</small></span><bdi>${m(row.amount)}</bdi></div>`).join('')||'<p class="muted">لا يوجد</p>'}</section>`;
    };
    sheet('تأكيد الديون السابقة',`<p>راجع الديون قبل تأكيدها. سنؤكد الديون المعلّقة معًا، والقسم الخالي سيُسجّل «لا يوجد».</p>${group('customer','ديون زبائن لك')}${group('supplier','ديون موردين عليك')}`,[
      ['تأكيد الديون والمتابعة',()=>run(()=>flow.command('debts_confirm_all',{debts}),()=>{
        closeSheet();run(guardedLoad,fresh=>{state=fresh;go(debtsReturn==='review'?'review':canOpenSetupPartners(fresh)?'partners':'setup');});
      })],['رجوع',closeSheet]
    ]);
  }
  function debtEditor(kind,existing){
    const customer=kind==='customer',saved=existing||flow.draft(`debt:${kind}`),id=saved.id||crypto.randomUUID();
    const dlg=sheet(customer?'دين قديم لك على زبون':'دين قديم عليك لمورد',`${pill(customer?'دين سابق · لا يدخل كمبيعة جديدة':'دين سابق · لا يدخل كفاتورة شراء جديدة')}
      ${field('name',customer?'اسم الزبون':'اسم المورد',saved.name||'')}${field('phone','رقم الجوال (اختياري)',saved.phone||'','','dir="ltr" inputmode="tel" placeholder="059 XXX XXXX"')}
      ${field('amount',customer?'المبلغ المتبقي عليه اليوم':'المبلغ المتبقي عليك اليوم',saved.amount??'','₪')}<p class="muted small">اكتب الباقي بعد أي دفعات سابقة، وليس المبلغ الأصلي</p>${field('note','ملاحظة (اختياري)',saved.note||'','','placeholder="مثال: من دفتر الديون"')}`,
      Number(state.opening_debt_drafts)>=2
        ?[['حفظ',d=>send(d,false)],['إلغاء',closeSheet]]
        :[['تأكيد الدين',d=>send(d,true)],['حفظ بدون تأكيد',d=>send(d,false)]]);
    const keep=()=>{const v=n=>dlg.querySelector(`[name=${n}]`).value;flow.draft(`debt:${kind}`,{id,kind,name:v('name'),phone:v('phone'),amount:v('amount'),note:v('note')});};
    if(!existing)dlg.querySelectorAll('input').forEach(i=>i.addEventListener('input',keep));
    function send(dlg,confirm){
      const v=n=>dlg.querySelector(`[name=${n}]`).value;
      if(!v('name').trim())return sheetError(dlg,'اكتب الاسم');
      let amount;try{amount=number(v('amount'),2,'1000000000000',!confirm);}catch{return sheetError(dlg,'راجع المبلغ. اكتب المبلغ المتبقي فقط.');}
      run(()=>flow.command(confirm?'debt_confirm':'debt_save',{id,kind,name:v('name').trim(),phone:v('phone').trim(),note:v('note'),amount}),()=>{flow.draft(`debt:${kind}`,{});closeSheet();reload('debts');});
    }
  }

  // ---------- partners (Figma 05, 05b, 06) ----------
  function partnerDraft(){
    const d=flow.draft('partners');
    if(!d.partners)d.partners=structuredClone(state.partners||[]);
    if(!d.partners.length)d.partners.push({id:crypto.randomUUID(),name:'',share:'',capital:''});
    const review=openingCapitalReview(d,state);
    if(review){
      let changed=!d.capital_review_required;
      d.capital_review_required=true;
      if(d.capital_mode==='share'&&!setupTotalMatches(d.partners,'capital',review.recorded)){
        try{d.partners=proposedSetupCapital(d.partners,review.recorded);changed=true;}catch{/* Keep the original inputs for review. */}
      }
      if(changed)flow.draft('partners',d);
    }
    return d;
  }
  const total=(rows,k)=>sum2(rows.map(r=>r[k]));
  function partners(capital){
    const d=partnerDraft(),paid=!!state.stock?.paid,recorded=state.value_recorded_so_far??'0';
    if(capital&&!state.partners_saved&&!d.capital_mode&&d.partners.every(row=>!String(row.capital??'').trim())){
      let proposed;
      try{proposed=proposedSetupCapital(d.partners,recorded);}catch{/* Invalid shares must be corrected by the owner. */}
      if(proposed){d.partners=proposed;d.capital_mode='share';flow.draft('partners',d);}
    }
    const rows=d.partners,canContinue=()=>rows.every(row=>typeof row.name==='string'&&row.name.trim().length>0&&row.name.trim().length<=200);
    let top;
    if(capital){
      const byShare=d.capital_mode==='share';
      top=`${steps()}<h2>كم رصيد كل شريك عند البداية؟</h2>${openingCapitalReview(d,state)?'<p class="op-warn">تغيّرت قيمة موجودات البداية. راجع توزيع الرصيد وأكّده من جديد. المبالغ اليدوية تبقى كما أدخلتها.</p>':''}<p class="muted">حددوا مبلغ كل شريك من قيمة الموجودات التي سجّلتموها. هذا رصيد البداية، وقد يختلف عن نسبة الربح.</p>
        <section class="op-card"><small class="muted">القيمة المطلوب توزيعها</small><p class="op-big">${e(openingMoney(recorded))}</p></section>
        ${choice('share','حسب نسبة الربح','اقتراح حسب نسب الربح مع حفظ المجموع كاملًا. راجعوا مبالغ الشركاء وأكّدوها بأنفسكم.',byShare)}
        <p class="muted small">كسور رصيد البداية تبقى محفوظة. إذا نتج فرق دقة صغير في الاقتراح، يبقى ضمن مبلغ آخر شريك.</p>
        ${choice('custom','مبالغ نتفق عليها','اكتبوا رصيد كل شريك، حتى لو اختلف عن نسبة ربحه',!byShare)}`;
    }else{
      const single=d.ownership==='single'||!d.ownership&&rows.length===1&&rows[0].share==='100',multi=d.ownership==='multi'||!d.ownership&&rows.length>1;
      top=`${steps()}<h2>من يملك المحل؟</h2>${choice('single','المحل لشخص واحد','شريك واحد يملك المحل بنسبة 100%',single)}${choice('multi','المحل لعدة شركاء','حدد نسبة كل شريك من الربح',multi)}<p class="muted small">إذا كنت تدير المحل ولست شريكاً، فلا مشكلة. أضف الشركاء فقط.</p>`;
    }
    const key=capital?'capital':'share',locked=capital&&d.capital_mode==='share';
    const list=rows.map((r,i)=>`<div class="op-card op-partner"><div><input class="op-name" data-name="${i}" value="${e(r.name)}" placeholder="اسم الشريك" aria-label="اسم الشريك">${capital?`<small class="muted">ربحه ${e(r.share)}%</small>`:''}</div><span class="op-input small"><i>${capital?'₪':'%'}</i><input data-val="${i}" value="${e(r[key]??'')}" inputmode="decimal" dir="ltr" ${locked?'readonly':''} aria-label="${capital?'رصيد البداية':'نسبة الربح'}"></span></div>`).join('');
    frame(`${top}${list}${capital?'':'<button class="ghost" data-add>+ إضافة شريك</button>'}
      <div class="op-bar"><i data-bar></i></div><div class="op-row"><b data-total></b>${!capital&&!paid?'<small class="muted">الخطة المجانية: حتى شريكين</small>':''}</div>
      ${capital?'<p class="muted small">المجموع لازم يساوي قيمة ما سجّلته في محلك</p><button class="ghost" data-how>ما معنى رصيد البداية؟</button>':''}`,
      `<button class="primary" data-next ${canContinue()?'':'disabled'}>متابعة</button><button class="ghost" data-later>متابعة البيع وأكمل لاحقاً</button>`);
    const recount=()=>{const sum=total(rows,key),target=capital?dec(recorded):100,ok=setupTotalMatches(rows,key,capital?recorded:'100');
      app.querySelector('[data-total]').textContent=capital?`المجموع ${openingMoney(sum)} من ${openingMoney(recorded)}`:`المجموع ${sum}%`;app.querySelector('[data-total]').className=ok?'ok':'warn';
      const bar=app.querySelector('[data-bar]');bar.style.width=`${Math.max(0,Math.min(100,target>0?sum/target*100:0))}%`;bar.className=ok?'ok':'';};
    const save=()=>{flow.draft('partners',d);recount();app.querySelector('[data-next]').disabled=!canContinue();};
    app.querySelectorAll('[data-name]').forEach(i=>i.oninput=()=>{rows[i.dataset.name].name=i.value;save();});
    app.querySelectorAll('[data-val]').forEach(i=>i.oninput=()=>{rows[i.dataset.val][key]=i.value;save();});
    recount();
    on('[data-choice]',node=>{const c=node.dataset.choice;
      if(c==='single'){rows.splice(1);rows[0].share='100';d.ownership='single';}
      else if(c==='multi'){d.ownership='multi';if(rows.length<2)rows.push({id:crypto.randomUUID(),name:'',share:'',capital:''});if(rows[0].share==='100')rows[0].share='';}
      else if(c==='share'){try{d.partners=proposedSetupCapital(rows,recorded);d.capital_mode='share';}catch(error){return showError(error.message);}}
      else d.capital_mode='custom';
      flow.draft('partners',d);render();});
    on('[data-add]',()=>{if(rows.length>=2&&!paid)return showError('الخطة المجانية: حتى شريكين. اشترك لإضافة شركاء أكثر.');rows.push({id:crypto.randomUUID(),name:'',share:'',capital:''});flow.draft('partners',d);render();});
    on('[data-how]',()=>sheet('ما معنى رصيد البداية؟','<p>قيمة ما سجّلته = فلوس + بضاعة بسعر الشراء + ديون لك − ديون عليك. الأرقام مبدئية وتقدر تتابع الآن. المطابقة النهائية تكون عند تثبيت أرقام البداية بعد ما تكمل تجهيز محلك، فلا تكتب مبالغ غير حقيقية.</p>',[['فهمت',closeSheet]]));
    on('[data-next]',()=>go(capital?'retained':'capital'));
    on('[data-later]',()=>go('cashier'));
  }
  function retained(){
    const d=partnerDraft(),saved=d.retained_rate??(state.partners_saved?String(state.retained_rate??''):'');
    const mode=d.retained_mode||(saved===''?'':dec(saved)===0?'no':'yes'),preset=['5','10','15','20'],other=saved!==''&&!preset.includes(saved);
    const example=()=>{const kept=Math.floor(1000*dec(saved))/100,rest=1000-kept;return `<div class="op-card"><small class="muted">مثال مبسّط: لو توفّر ${m(1000)} قبل تخصيص حصة المحل</small><div class="op-row"><span>يبقى للمحل</span><b>${m(kept)}</b></div>${d.partners.filter(p=>p.share!=='').map(p=>`<div class="op-row"><span>${e(p.name||'شريك')}</span><b>${m(Math.floor(rest*dec(p.share))/100)}</b></div>`).join('')}</div>`;};
    frame(`${steps()}<h2>هل تريد إبقاء جزء من الأرباح داخل المحل؟</h2><p class="muted">هذا الجزء يبقى لتشغيل المحل وحماية رأس ماله. ليس مصروفاً، ولا ينقص من رأس مال أي شريك.</p>
      ${choice('no','لا، وزّع كل الأرباح','كل الربح يتوزع على الشركاء',mode==='no')}${choice('yes','نعم، أبقِ نسبة للمحل','اختر النسبة من الأرباح',mode==='yes')}
      ${mode==='yes'?`<div class="op-chips">${preset.map(p=>`<button class="op-chip ${p===saved?'on':''}" data-rate="${p}">${p}%</button>`).join('')}<button class="op-chip ${other?'on':''}" data-other>${other?saved+'%':'نسبة أخرى'}</button></div>
        <div data-other-box ${other?'':'hidden'}>${field('rate','نسبة حصة المحل',other?saved:'','%')}</div>${example()}`:''}
      <details class="op-card" ${d.retained_cap||state.retained_cap?'':''}><summary>كيف نحسبه؟ ومتى يتوقف الاقتطاع</summary><p class="muted small">الاقتطاع يراعي حماية رأس المال والأرباح السابقة، ويتوقف لما توصل حصة المحل المتجمّعة إلى السقف المحدد لمحلك.</p>${field('cap','السقف',d.retained_cap??state.retained_cap??'','₪')}</details>`,
      `<button class="primary" data-confirm ${mode?'':'disabled'}>مراجعة وتأكيد</button>`);
    const keep=()=>flow.draft('partners',d);
    on('[data-choice]',node=>{if(node.dataset.choice==='no'){d.retained_mode='no';d.retained_rate='0';}else{d.retained_mode='yes';if(!d.retained_rate||d.retained_rate==='0')d.retained_rate='10';}keep();render();});
    on('[data-rate]',node=>{d.retained_rate=node.dataset.rate;keep();render();});
    on('[data-other]',()=>{const box=app.querySelector('[data-other-box]');box.hidden=false;box.querySelector('input').focus();});
    const rate=app.querySelector('[name=rate]');if(rate)rate.oninput=()=>{d.retained_rate=rate.value;keep();};
    const cap=app.querySelector('[name=cap]');cap.oninput=()=>{d.retained_cap=cap.value;keep();};
    on('[data-confirm]',()=>{
      let values;try{values=checkedPartnerSetup(d,state,cap.value);}catch(error){return showError(error.message);}
      post('partners_save',values,'review');
    });
  }

  // ---------- review & lock (Figma 13–16) ----------
  function review(){
    const s=state,sec=s.sections||{},capitalReview=openingCapitalReview(partnerDraft(),s),ready=!!s.lock_ready&&!capitalReview;
    if(s.opening_locked){
      frame(openingLockedMarkup(s.locked_snapshot),'<button type="button" class="outline" data-open="goods">مراجعة وتصحيح بضاعة البداية</button><button type="button" class="primary" data-goto="cashier" data-locked-back>رجوع للكاشير</button>');
      on('[data-open=goods]',()=>openGoods('review'));on('[data-locked-back]',()=>go('cashier'));return;
    }
    const line=(label,id,value)=>`<div class="op-line"><span>${e(label)}<br>${pill(STATUS[sec[id]?.status]||'',sec[id]?.status==='done'?'ok':'warn')}</span><span><b>${m(value)}</b><button class="ghost small" data-open="${id}">مراجعة</button></span></div>`;
    const early=s.pre_lock_sales,ops=(s.operations||[]).length;
    frame(`${steps()}<div class="op-banner ${ready?'ok':'warn'}"><b>${ready?'كل الأقسام مكتملة':'أكمل الأقسام غير المكتملة'}</b><small>${ready?'راجع الأرقام. بعد تثبيت أرقام البداية تصبح هذه القيمة أساس رأس مال الشركاء.':'أكمل الأقسام غير المكتملة وراجع مبالغ الشركاء قبل التثبيت.'}</small></div>
      <div class="op-card"><b>أرقام البداية</b>${line('الفلوس','money',sec.money?.confirmed_opening_value)}${line('البضاعة بسعر الشراء','goods',sec.goods?.confirmed_opening_value)}${line('ديون لك على زبائن','debts',s.customers_value)}${line('ديون عليك لموردين','debts',s.suppliers_value)}
      <div class="op-row"><b>قيمة ما سجّلته في محلك</b><b class="op-big">${openingMoney(s.value_recorded_so_far)}</b></div><small class="muted">فلوس + بضاعة بسعر الشراء + ديون لك − ديون عليك. لا يشمل الأثاث والمعدات.</small>
      ${dec(s.value_recorded_so_far)<=0?'<p class="op-warn">رأس مال الشركاء غير محسوب. لا تضف مبالغ غير حقيقية لتغيير النتيجة. إذا كانت الأرقام صحيحة، تواصل معنا لمراجعة وضع محلك.</p>':''}</div>
      ${early?.count>0?`<div class="op-card"><b>مبيعات قبل تثبيت النسب</b><div class="op-row"><span class="muted">${e(early.count)} عملية</span><b>ربحها ${m(early.gross_profit)}</b></div><small class="muted">تتوزع على الشركاء بالنسب التي تثبّتها في هذه الصفحة، مرة واحدة عند التثبيت.</small></div>`:''}
      ${ops?`<div class="op-card"><b>عمليات بعد البداية</b><small class="muted">${ops} عملية: مبيعات، مشتريات وغيرها. لا تدخل في رأس المال مباشرة، ونستخدمها لنفصل أرقام البداية عن أرصدتك الحالية.</small></div>`:''}
      <div class="op-card"><b>الشركاء</b><small class="muted">رأس مال كل شريك ونسبته من الربح</small>
      ${capitalReview?`<p class="op-warn">تغيّرت قيمة موجودات البداية. راجع التوزيع وأكّده من جديد.</p><div class="op-row"><span>القيمة المطلوب توزيعها الآن</span><b>${openingMoney(capitalReview.recorded)}</b></div><div class="op-row"><span>رأس المال المحفوظ للشركاء</span><b>${openingMoney(capitalReview.saved)}</b></div>`:''}
      ${(s.partners||[]).map(p=>`<div class="op-row"><span><b>${e(p.name)}</b> <small class="muted">ربح ${e(p.share)}%</small></span><b>${openingMoney(p.capital)}</b></div>`).join('')}
      <button class="ghost small" data-goto="${capitalReview?'capital':'partners'}">${capitalReview?'مراجعة توزيع رأس المال':'مراجعة'}</button></div>
      <div class="op-card"><b>حصة المحل من الأرباح</b><div class="op-row"><span class="muted">نسبة تبقى للمحل</span><b>${e(s.retained_rate??0)}%</b></div><div class="op-row"><span class="muted">السقف</span><b>${m(s.retained_cap??0)}</b></div><small class="muted">تنقص من الأرباح القادمة فقط، وليس من رأس مال أي شريك.</small><button class="ghost small" data-goto="retained">مراجعة</button></div>`,
      `<label class="op-agree"><input type="checkbox" data-agree> أؤكد أن نسب الربح ومبالغ رأس المال صحيحة</label><button class="primary" data-lock disabled>مراجعة وتثبيت أرقام البداية</button><button class="ghost" data-goto="cashier">متابعة البيع وأكمل لاحقاً</button>`);
    on('[data-open]',node=>{const t=node.dataset.open;if(t==='money')openMoney('review');else if(t==='goods')openGoods('review');else{debtsReturn='review';go('debts');}});
    on('[data-goto]',node=>go(node.dataset.goto));
    const agreement=app.querySelector('[data-agree]');
    agreement.onchange=()=>{app.querySelector('[data-lock]').disabled=!ready||!agreement.checked;};
    on('[data-lock]',()=>{if(ready&&agreement.checked)beforeLock();});
  }
  function beforeLock(){
    const stock=state.stock,limit=!!stock&&!stock.products_unlimited&&!stock.paid&&stock.products?.length>=FREE_PRODUCTS;
    const source=state.source_token;
    const items=[['أرصدة المحل','الكاش في الدرج ومعك، والبنك والمحافظ'],[limit?'البضاعة المسجّلة':'البضاعة الموجودة','المخزن الخلفي، الرفوف العالية، الثلاجة، والكراتين المسكّرة'],['الديون القديمة','ما لك على الزبائن، وما عليك للموردين']];
    sheet('قبل ما تثبّت أرقام البداية',`<p class="muted">هاي مراجعة أخيرة لأرقام البداية المسجّلة. إذا في شي ناقص، ارجع وأضفه قبل التثبيت.</p>
      <section class="op-card">${items.map(([title,detail])=>`<div class="op-row"><span><b>${title}</b><small class="muted">${detail}</small></span>${icon('check',20)}</div>`).join('')}</section>
      ${limit?`<p class="op-warn">وصلت إلى ${FREE_PRODUCTS} صنفًا. تقدر تضيف البضاعة الناقصة بعد التثبيت من مسار التصحيح.</p>`:''}`,[
      ['متابعة للتثبيت',()=>sheet('تثبيت أرقام البداية؟','<p>رح تعتمد أرقام البداية كأساس لرأس مال الشركاء.</p>',[
        ['ثبّت أرقام البداية',()=>run(async()=>{
          const preview=await flow.prepareLock(true,!!limit);
          if(preview.status==='confirmed')return preview;
          if(!source||preview.source_token!==source)throw Error('تغيّرت أرقام البداية. راجع القيم الجديدة قبل التثبيت.');
          return flow.commitLock();
        },()=>{say('تم تثبيت أرقام البداية');reload('cashier');})],['رجوع',beforeLock]
      ])],
      [limit?'عرض الاشتراك':'رجوع وإضافة الناقص',()=>go(limit?'plans':'setup')]
    ]);
  }
  function lockConfirm(preview){
    const people=preview.partners||state.partners||[],early=state.pre_lock_sales;
    frame(`<h2>تثبيت أرقام البداية؟</h2><p class="op-big">رأس المال ${m(preview.opening_value)}</p><div class="op-card">${people.map(p=>`<div class="op-row"><span>${e(p.name)}</span><b>${openingMoney(p.capital)}</b></div>`).join('')}</div>
      <p class="muted">تثبيت أرقام البداية يعتمد الأرقام ورأس مال الشركاء، ولا يسجّل الأرصدة المؤكدة مرة ثانية.</p>
      ${early?.count>0?`<p><b>مبيعات قبل تثبيت النسب: ${e(early.count)} عملية، ربحها ${m(early.gross_profit)}. تتوزع على الشركاء بالنسب التي تثبّتها الآن.</b></p>`:''}`,
      '<button class="primary" data-commit>تثبيت أرقام البداية</button><button class="ghost" data-cancel>العودة للمراجعة</button>');
    on('[data-commit]',()=>run(flow.commitLock,()=>{say('تم تثبيت أرقام البداية');reload('cashier');}));
    on('[data-cancel]',()=>run(async()=>{await flow.cancel();return flow.load();},v=>{state=v;page='review';render();}));
  }

  // ---------- sale (Figma 26–27) ----------
  const products=()=>offline.products(state);
  const product=id=>products().find(r=>r.product.id===id);
  const cart=()=>flow.draft('cart').items||[];
  const saveCart=items=>flow.draft('cart',{items});
  const accounts=()=>offline.accounts(state).filter(account=>account.active!==false);
  const accountName=id=>accounts().find(a=>a.id===id)?.name||'';
  const customers=()=>state.operating_customers||(state.debts||[]).filter(d=>d.confirmed&&d.kind==='customer');
  const suppliers=()=>state.operating_suppliers||(state.debts||[]).filter(d=>d.confirmed&&d.kind==='supplier');
  const options=(rows,chosen,empty)=>`${empty?`<option value="">${e(empty)}</option>`:''}${rows.map(r=>`<option value="${e(r.id)}" ${r.id===chosen?'selected':''}>${e(r.name)}</option>`).join('')}`;
  let lastScannedLine=null;
  function sale(){
    const items=cart(),pay=flow.draft('payment'),activeAccounts=accounts(),cash=defaultAccount();
    const chosen=activeAccounts.some(account=>account.id===pay.account_id)?pay.account_id:cash?.id||'';
    const asDebt=!!pay.as_debt&&!pay.composed,composed=!!pay.composed;
    const discountEnabled=pay.discount_enabled??Number(pay.discount)>0;
    const appliedDiscount=discountEnabled?pay.discount||'0':'0';
    const scanner=app.querySelector('[data-camera-stage] [data-barcode-scanner]');
    const scanned=items.find(line=>line.product_id===lastScannedLine?.product_id&&line.quantity===lastScannedLine.quantity);
    const subtotal=ownerSaleSubtotal(items);
    frame(`<section class="op-card sale-barcode-panel"><h2>امسح باركود الصنف</h2><div class="sale-camera-stage" data-camera-stage><button type="button" class="outline sale-camera-action" data-scan>${icon('scan')} مسح باركود بالكاميرا</button></div><form class="sale-manual-entry" data-search><input name="q" placeholder="رقم الباركود يدوياً" dir="ltr" autocomplete="off" inputmode="numeric" enterkeyhint="go" aria-label="رقم الباركود يدوياً"><button type="submit" class="primary">إضافة الصنف</button></form>
      <button type="button" class="outline" data-owner-sale-picker>اختيار الأصناف من البضاعة</button></section><div class="sale-cart-heading op-row"><h2>الأصناف المضافة</h2><span class="op-pill" aria-label="عدد الأصناف في السلة: ${items.length}">${items.length}</span></div>
      <p class="muted small" data-cart-feedback role="status" ${scanned?'':'hidden'}>${scanned?`آخر إضافة: ${e(scanned.name)} · الكمية بعدها: <bdi>${e(scanned.quantity)}</bdi>`:''}</p>
      ${items.map((i,n)=>{
        const row=product(i.product_id),unit=row?.product.base_unit,measured=isMeasuredUnit(unit);
        const stale=row&&row.source_token!==i.source_token;
        return `<div class="op-cart"><button class="op-cart-name" data-edit="${n}"><b>${e(i.name)}</b><small>${measured?e(measuredPriceTitle(unit))+': ':''}${m(i.unit_sale_price)}</small>
          ${stale?'<small class="muted">رصيد الصنف تغيّر. اضغط عليه للمراجعة.</small>':''}</button>
          ${measured?`<span class="op-stepper"><button data-measured="${n}" aria-label="تعديل كمية ${e(i.name)}">${e(i.quantity)} ${e(unit)}</button><button data-remove-line="${n}" aria-label="حذف ${e(i.name)}">حذف</button></span>`
          :`<span class="op-stepper" dir="ltr"><button data-minus="${n}" aria-label="إنقاص">−</button><b>${e(i.quantity)}</b><button data-plus="${n}" aria-label="زيادة">+</button></span>`}</div>`;
      }).join('')||'<p class="muted">السلة فارغة. امسح باركود أو اختر صنفاً.</p>'}
      ${items.length?'<button class="ghost" data-refresh>راجع التغييرات في البضاعة</button>':''}<div data-payment-fields hidden>
      <div class="sale-checkout-summary op-card" aria-live="polite"><span>${items.length} أصناف · المجموع بعد الخصم</span><b data-checkout-total>${saleTotalLabel(subtotal,appliedDiscount)}</b></div>
      <h3>طريقة الدفع</h3><div class="sale-checkout-accounts">${accounts().map(a=>{const active=!asDebt&&!composed&&a.id===chosen;return `<button type="button" class="op-chip ${active?'on':''}" aria-pressed="${active}" data-pay="${e(a.id)}">${e(a.name)}</button>`;}).join('')}<button type="button" class="op-chip ${asDebt?'on':''}" aria-pressed="${asDebt}" data-debt>على الحساب</button></div>
      ${Number(state.payment_composition_bridge)===1?`<button class="ghost" data-split>${composed?'مراجعة الدفع الجزئي أو المقسّم':'دفع جزئي أو مقسّم'}</button>`:''}
      ${composed?`<div class="op-card">${(pay.payments||[]).map(x=>`<div class="op-row"><span>${e(accountName(x.account_id))}</span><b>${m(x.amount)}</b></div>`).join('')}${pay.customer_id?`<div class="op-row"><span>الباقي على</span><b>${e(customers().find(c=>c.id===pay.customer_id)?.name||'')}</b></div>`:''}</div>`:''}
      ${asDebt?`<label class="op-field">الزبون<select name="customer">${options(customers().filter(row=>row.active!==false),pay.customer_id,'اختر الزبون')}</select></label>${!localMode()&&!offline.hasPending()?'<button class="ghost" data-new-customer>+ إضافة زبون</button>':'<p class="muted small">اختر من الزبائن المحفوظين. إضافة زبون تحتاج اتصالًا ومزامنة العمليات.</p>'}`:''}
      <div class="op-card sale-checkout-discount"><label class="choice"><input type="checkbox" data-discount-enabled ${discountEnabled?'checked':''}><span>إضافة خصم</span></label>
      ${field('discount','قيمة الخصم',appliedDiscount,currencySymbol(currency()),discountEnabled?'':'disabled')}</div></div>`,
      items.length?`<div class="op-row"><span class="muted">${items.length} أصناف · المجموع</span><b class="op-big" data-total>${saleTotalLabel(subtotal,appliedDiscount)}</b></div><button class="primary" data-sale-payment>متابعة للدفع</button>`:'');
    const stage=app.querySelector('[data-camera-stage]');
    if(scanner){
      stage.append(scanner);
      const video=scanner.querySelector('video');
      if(video.srcObject&&video.paused)video.play().catch(()=>{});
    }
    app.querySelector('[data-search]').onsubmit=ev=>{ev.preventDefault();if(!busy)find(ev.target.q.value);};
    on('[data-owner-sale-picker]',()=>openOwnerSalePicker({rows:products(),cart:items,sheet,closeSheet,isCurrent:()=>alive()&&page==='sale'&&!busy,
      onConfirm:lines=>{saveCart(lines);closeSheet();render();}}));
    on('[data-edit]',node=>saleItem(items[node.dataset.edit].product_id,Number(node.dataset.edit)));
    on('[data-measured]',node=>saleItem(items[node.dataset.measured].product_id,Number(node.dataset.measured),true));
    on('[data-remove-line]',node=>{saveCart(cart().filter((_,i)=>i!==Number(node.dataset.removeLine)));render();});
    on('[data-plus]',node=>changeQty(Number(node.dataset.plus),1));
    on('[data-minus]',node=>changeQty(Number(node.dataset.minus),-1));
    const reopenPayment=()=>{closeSheet();render();app.querySelector('[data-sale-payment]')?.click();};
    on('[data-pay]',node=>{flow.draft('payment',{...flow.draft('payment'),account_id:node.dataset.pay,as_debt:false,composed:false});reopenPayment();});
    on('[data-debt]',()=>{flow.draft('payment',{...flow.draft('payment'),as_debt:true,composed:false});reopenPayment();});
    on('[data-split]',()=>splitPayment(subtotal,reopenPayment));
    on('[data-new-customer]',()=>newContact('customer',id=>{flow.draft('payment',{...flow.draft('payment'),customer_id:id});},
      {onBack:reopenPayment,onSaved:reopenPayment}));
    on('[data-scan]',()=>openBarcodeScanner({container:stage,inline:true,continuous:true,
      onDetected:value=>find(value,true),isCurrent:()=>alive()&&page==='sale',
      canDetect:()=>!busy&&!app.querySelector('dialog[open]')}));
    const customer=app.querySelector('[name=customer]');if(customer)customer.onchange=()=>flow.draft('payment',{...flow.draft('payment'),customer_id:customer.value});
    const discount=app.querySelector('[name=discount]');
    const discountToggle=app.querySelector('[data-discount-enabled]');
    const updateDiscount=()=>{
      if(!discountToggle.checked)discount.value='0';
      discount.disabled=!discountToggle.checked;
      flow.draft('payment',{...flow.draft('payment'),discount:discount.value,discount_enabled:discountToggle.checked});
      for(const total of app.querySelectorAll('[data-total],[data-checkout-total]'))total.textContent=saleTotalLabel(subtotal,discount.value);
    };
    discount.oninput=updateDiscount;
    discountToggle.onchange=()=>{updateDiscount();if(discountToggle.checked)discount.focus();};
    on('[data-refresh]',()=>run(localMode()?flow.offlineCached:guardedLoad,v=>{
      state=v;render();
      const current=cart();
      const rows=current.map(line=>({line,stock:product(line.product_id)}));
      sheet('راجع البضاعة قبل البيع',rows.map(({line,stock})=>`<div class="op-row"><b>${e(line.name)}</b><small>${stock?'المتاح الآن: '+e(stock.product.quantity_pieces):'الصنف غير متاح'}</small></div>`).join(''),[
        ['راجعت الكميات، أكمل',d=>{
          if(rows.some(({line,stock})=>!stock||dec(line.quantity)>dec(stock.product.quantity_pieces)))return sheetError(d,'راجع أو احذف الأصناف اللي كميتها أكبر من المتاح.');
          saveCart(rows.map(({line,stock})=>({...line,source_token:stock.source_token})));closeSheet();render();
        }],['رجوع',closeSheet]]);
    }));
    const fields=app.querySelector('[data-payment-fields]'),body=fields.parentNode;
    const finish=d=>{
      const fail=message=>sheetError(d,message);
      const frozen=cart();if(!frozen.length)return fail('أضف صنفاً للسلة أولاً');
      let values;try{values={items:frozen,discount:number(discount.value||'0',2,'1000000000000'),as_debt:asDebt};}catch{return fail('راجع الخصم');}
      let total;try{total=ownerSaleTotal(subtotal,values.discount);}catch(error){return fail(error.message);}
      if(!(total>0))return fail('مجموع المبيعة يجب أن يكون أكبر من صفر.');
      if(frozen.some(line=>{const row=product(line.product_id);return !row||row.product.active===false||
         row.source_token!==line.source_token||dec(line.quantity)>dec(row.product.quantity_pieces);}))
        return fail('تغيّر رصيد صنف في السلة. ارجع وراجع الكميات قبل إتمام البيع.');
      let split;
      if(composed){
        if(pay.split_draft)return fail('راجع مسودة الدفع المقسّم واضغط حفظ طريقة الدفع قبل إتمام البيع.');
        if(Number(state.payment_composition_bridge)!==1)return fail('الدفع المقسّم يحتاج تحديث الخادم. السلة محفوظة.');
        try{split=ownerSalePayment(total,pay.payments||[],pay.customer_id,accounts());}catch(error){return fail(error.message);}
        values.payments=pay.payments||[];if(pay.customer_id)values.customer_id=pay.customer_id;values.as_debt=false;
      }
      else if(asDebt){const id=customer?.value||'';if(!id)return fail('اختر الزبون للمبيعة على الحساب');values.customer_id=id;}
      else{if(!accounts().some(account=>account.id===chosen))return fail('اختر طريقة دفع متاحة.');values.account_id=chosen;}
      if(values.customer_id&&!customers().some(person=>person.id===values.customer_id&&person.active!==false))return fail('اختر زبونًا متاحًا.');
      if(localMode()||offline.hasPending())return run(()=>offline.enqueue(state,'sale',values,{cart:{items:[]},payment:{account_id:chosen}}),()=>{
        closeSheet();doneSale({status:'queued_offline',total,paid_amount:split?.paid??(asDebt?0:total),debt_amount:split?.debt??(asDebt?total:0)},values);
      });
      run(()=>submitSaleRequest(()=>flow.command('sale',values)),receipt=>{closeSheet();saveCart([]);flow.draft('payment',{account_id:chosen});doneSale(receipt,values);});
    };
    on('[data-sale-payment]',()=>{
      const confirm=localMode()||offline.hasPending()?'حفظ بانتظار المزامنة':'إتمام البيع';
      const d=sheet('مراجعة الدفع','',[[confirm,finish],['رجوع',()=>d.close()]]);
      d.classList.add('sale-checkout-sheet');
      d.querySelector('[data-sheet-action="0"]').dataset.finish='';
      d.querySelector('.op-sheet-body').prepend(fields);fields.hidden=false;
      d.addEventListener('close',()=>{if(body.isConnected&&fields.parentNode===d.querySelector('.op-sheet-body')){fields.hidden=true;body.append(fields);}});
    });
  }
  function find(value,scanned=false){
    value=normalizeBarcode(value);if(!value)return;
    const active=products().filter(row=>row.product.active!==false);
    const exact=active.find(row=>row.product.barcode===value)||active.find(row=>normalizeBarcode(row.product.barcode)===value);
    if(exact)return scanned?scanSaleProduct(exact):saleItem(exact.product.id,-1);
    const pending=offline.purchaseProducts(state).find(row=>normalizeBarcode(row.product.barcode)===value&&offline.pendingPurchases().has(row.product.id));
    if(pending)return pendingSaleStock(pending.product.name);
    if(scanned)return unregistered(value);
    const matches=active.filter(row=>saleProductMatches(row.product,value));
    if(matches.length===1)return saleItem(matches[0].product.id,-1);
    if(matches.length){const d=sheet('نتائج البحث',matches.map(r=>`<button class="op-line" data-pick="${e(r.product.id)}">${productListContent(r.product)}</button>`).join(''),[['العودة للبيع',closeSheet],['الصنف غير موجود',()=>{closeSheet();unregistered(value);}]]);
      d.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{closeSheet();saleItem(b.dataset.pick,-1);});return;}
    unregistered(value);
  }
  function scanSaleProduct(row){
    const {product:p}=row;
    if(!(row.confirmation||row.purchased)||dec(p.quantity_pieces)<=0)return saleItem(p.id,-1);
    const previous=cart().find(line=>line.product_id===p.id);
    const add=quantity=>{
      const latest=product(p.id);
      if(!latest)throw Error('الصنف غير متاح الآن.');
      const next=addScannedSaleLine(cart(),latest,quantity);
      lastScannedLine=next.line;saveCart(next.items);render();
    };
    try{
      const price=number(previous?.unit_sale_price??p.default_sale_price,2,'1000000000000');
      if(!isMeasuredUnit(p.base_unit))return add('1');
      const remaining=decimalSum([p.quantity_pieces,-dec(previous?.quantity??0)]);
      if(remaining<.001)return showError('وصلت للكمية المتاحة من الصنف.');
      return openSaleQuantityEdit({owner:app,mode:'owner',isCurrent:()=>alive()&&page==='sale',startEmpty:true,
        line:{id:p.id,name:p.name,unit:p.base_unit,quantity:.001,price,stock:remaining},
        onApply:next=>add(next.quantity)});
    }catch(error){showError(error.message);}
  }
  function unregistered(value){
    sheet('هذا الباركود غير مسجّل عندك',`<p class="muted">أضف الصنف لتكمل البيع. الأصناف الموجودة في السلة محفوظة.</p><p dir="ltr"><b>${e(value)}</b></p>`,
      [['كانت موجودة عندي',()=>{closeSheet();if(state.opening_locked)omittedStock(value);else openGoods('sale',value);}],['اشتريتها جديدة',()=>{const draft=flow.draft('purchase');flow.draft('purchase_origin',{return_to:'sale'});go('purchase');if(draft.entry?.quantity||draft.entry?.unit_cost)return say('أكمل الصنف الحالي في مسودة فاتورة الشراء أولًا.');openPurchaseCatalogProduct(value,app.querySelector('[data-owner-purchase]'));}],['العودة للبيع',closeSheet]]);
  }
  function pendingSaleStock(name){
    return sheet(name+': شراء بانتظار المزامنة','<p>فاتورة الشراء محفوظة. لازم تتأكد مزامنتها قبل بيع الكمية.</p>',[
      ['عرض العمليات المحفوظة',showPendingOperations],['رجوع',closeSheet]
    ]);
  }
  function saleItem(id,index,calculatorOnly=false){
    const row=product(id);if(!row||row.product.active===false)return showError('الصنف غير متاح الآن');const p=row.product;
    if(dec(p.quantity_pieces)<=0&&offline.pendingPurchases().has(id))return pendingSaleStock(p.name);
    if(!row.confirmation&&!row.purchased)return sheet(`${p.name}: رصيده بانتظار التأكيد`,'<p class="muted">راجع رصيد الصنف وأكّده حتى تبدأ تبيعه. باقي الأصناف المؤكدة والمتاحة تقدر تبيعها بشكل عادي.</p>',[['راجع وأكّد الرصيد',()=>{closeSheet();openGoods('sale',p.barcode);}],['العودة للبيع',closeSheet]]);
    if(dec(p.quantity_pieces)<=0)return sheet(`${p.name}: لا توجد كمية متاحة للبيع`,'<p class="muted">رصيد هذا الصنف مؤكد، لكن الكمية المتاحة الآن صفر</p>',[['تسجيل فاتورة شراء',()=>{
      flow.draft('purchase_origin',{return_to:'sale'});
      const draft=flow.draft('purchase');
      flow.draft('purchase',prefillOwnerPurchaseDraft(draft,id));
      go('purchase');
    }],['العودة للبيع',closeSheet]]);
    const items=cart();
    if(index<0)index=items.findIndex(item=>item.product_id===id);
    const prev=items[index];
    const measured=isMeasuredUnit(p.base_unit),unit=currencySymbol(currency());
    const priceLabel=measured?measuredPriceTitle(p.base_unit):'سعر البيع';
    const calculator=(qty,price,onApply)=>openSaleQuantityEdit({owner:app,mode:'owner',isCurrent:()=>alive()&&page==='sale',
      line:{id,name:p.name,unit:p.base_unit,quantity:Math.min(dec(qty)||1,dec(p.quantity_pieces)),price:dec(price),stock:dec(p.quantity_pieces)},onApply});
    if(calculatorOnly&&measured&&prev)return calculator(prev.quantity,prev.unit_sale_price,next=>{
      items[index]={...prev,quantity:String(next.quantity),source_token:row.source_token};saveCart(items);render();
    });
    const d=sheet(p.name,`${field('qty','الكمية',prev?.quantity||String(Math.min(1,dec(p.quantity_pieces))),p.base_unit||'#')}${field('price',priceLabel,prev?.unit_sale_price??p.default_sale_price??'',unit)}<small class="muted">المتاح: ${e(p.quantity_pieces)} ${e(p.base_unit||'')}</small>
      ${measured?'<p data-measured-total aria-live="polite"></p><button type="button" class="outline" data-weight-calculator>حاسبة الوزن والكمية</button>':''}`,
      [[prev?'حفظ التعديل':'إضافة للسلة',d=>{let count,price;try{count=number(d.querySelector('[name=qty]').value,3,'100000000000');price=number(d.querySelector('[name=price]').value,2,'1000000000000');if(dec(count)<=0||dec(count)>dec(p.quantity_pieces))throw new Error();}
        catch{return sheetError(d,'راجع الكمية والسعر. الكمية لا تتجاوز المتاح.');}
        const item={product_id:id,name:p.name,quantity:count,unit_sale_price:price,source_token:row.source_token};
        if(index<0)items.push(item);else items[index]=item;saveCart(items);closeSheet();render();}]]);
    if(measured){
      const qty=d.querySelector('[name=qty]'),price=d.querySelector('[name=price]');
      const update=()=>{
        const target=d.querySelector('[data-measured-total]');
        try{target.textContent='سعر الكمية: '+m(ownerSaleSubtotal([{quantity:number(qty.value,3,'100000000000'),unit_sale_price:number(price.value,2,'1000000000000')}]));}
        catch{target.textContent='أدخل الكمية وسعر الوحدة لحساب السعر';}
      };
      qty.oninput=price.oninput=update;update();
      d.querySelector('[data-weight-calculator]').onclick=()=>{
        try{calculator(qty.value,number(price.value,2,'1000000000000'),next=>{qty.value=next.quantity;update();});}
        catch(error){sheetError(d,error.message);}
      };
    }
  }
  function changeQty(index,delta){
    const items=cart(),item=items[index],next=Math.round((dec(item.quantity)+delta)*1000)/1000;
    if(next<=0)items.splice(index,1);else{const row=product(item.product_id);if(row&&next>dec(row.product.quantity_pieces))return showError('الكمية المطلوبة أكثر من المتاح.');item.quantity=String(next);}
    saveCart(items);render();
  }
  let saleConfirmationTimer;
  function doneSale(receipt,sent){
    lastScannedLine=null;
    const queued=receipt.status==='queued_offline',payments=receipt.payments??sent?.payments;
    const debt=(receipt.as_debt??sent?.as_debt)||(payments?.length===0&&!!sent?.customer_id);
    const partial=receipt.sale_status==='partially_paid'||dec(receipt.paid_amount)>0&&dec(receipt.debt_amount)>0;
    const how=partial?'دفع جزئي':payments?.length>1?'دفع مقسّم':debt?'على الحساب':
      accountName(receipt.account_id||sent?.account_id||payments?.[0]?.account_id);
    page='done';app.innerHTML=`<section class="op-app op-done"><div class="op-ok" aria-hidden="true">${icon('check')}</div><h2 role="status">${queued?'حُفظت المبيعة · بانتظار المزامنة':'تم تسجيل المبيعة'}</h2><p class="op-big">${m(receipt.total)}${how?` · ${e(how)}`:''}</p>
      ${receipt.paid_amount!==undefined?`<p>المدفوع: ${m(receipt.paid_amount)}</p>`:''}${receipt.debt_amount!==undefined?`<p>المتبقي على الزبون: ${m(receipt.debt_amount)}</p>`:''}
      ${!queued&&receipt.sale_number!=null?`<p class="muted small">رقم العملية ${e(receipt.sale_number)}</p>`:''}
      <div class="op-foot"><button class="primary" data-a="sale">متابعة البيع</button><button class="outline" data-a="cashier">الرجوع للكاشير</button></div></section>`;
    const advance=target=>{
      clearTimeout(saleConfirmationTimer);
      if(!alive()||page!=='done')return;
      if(target==='sale'){
        flow.resumeLatestHeldSaleIfIdle();
        if(queued)return go('sale');
      }
      reload(target);
    };
    app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>advance(b.dataset.a));
    saleConfirmationTimer=setTimeout(()=>advance('sale'),2500);
  }
  function anotherSale(){
    if(busy||state?.pending)return say('تحقق من الطلب السابق أولاً');
    if(!cart().length){flow.draft('payment',{});render();return;}
    sheet('بدء مبيعة جديدة؟','<p>بتظل السلة الحالية وطريقة الدفع محفوظتين في المبيعات المعلقة.</p>',[
      ['علّق وابدأ',()=>{flow.holdSale();lastScannedLine=null;closeSheet();render();}],['متابعة المبيعة',closeSheet]
    ]);
  }
  function heldSales(){
    const rows=flow.heldSales();
    const d=sheet('المبيعات المعلقة',`<p class="muted small">مسودات محفوظة على هذا المتصفح فقط. لا تؤثر في المخزون أو الحسابات قبل إتمام البيع.</p>${rows.map((r,i)=>`<div class="op-card"><b>مبيعة معلقة ${i+1}</b>${r.cart.items.map(x=>`<small class="muted">${e(x.name)} · ${e(x.quantity)} × ${m(x.unit_sale_price)}</small>`).join('<br>')}<div class="op-row"><button class="outline small" data-resume="${e(r.id)}">استكمال المبيعة</button><button class="ghost small" data-del="${e(r.id)}">حذف</button></div></div>`).join('')||'<p class="muted">لا توجد مبيعات معلقة.</p>'}`,[['رجوع',closeSheet]]);
    d.querySelectorAll('[data-resume]').forEach(b=>b.onclick=()=>{flow.resumeHeldSale(b.dataset.resume);closeSheet();go('sale');});
    d.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('حذف هذه المسودة من المتصفح فقط؟')){flow.deleteHeldSale(b.dataset.del);closeSheet();render();heldSales();}});
  }

  // ---------- purchase ----------
  const queuePurchase=()=>localMode()||offline.hasPending();
  const purchaseTarget=()=>flow.draft('purchase_origin').return_to==='sale'?'sale':'cashier';
  let purchasePhoto=null;
  function purchaseCompleted(receipt){
    const target=purchaseTarget(),photo=purchasePhoto;
    purchasePhoto=null;
    flow.draft('purchase_origin',{});
    say('تم تسجيل فاتورة الشراء.');
    if(photo&&receipt?.id&&page==='purchase'){
      try{
        const attachment=receiptUploadTarget({projectId:project.id,kind:'purchase',recordId:receipt.id});
        const current=()=>alive()&&page==='purchase';
        const dialog=openReceiptUpload({api,target:attachment,mode:'owner',storage:window.sessionStorage,owner:app,ownerPathDevice,
          initialFile:photo.file,autoUpload:true,isCurrent:current,onClose:()=>{if(current())reload(target);}});
        if(dialog)return;
      }catch{say('الفاتورة محفوظة. أرفق الصورة لاحقًا من تفاصيل الفاتورة.');}
    }
    reload(target);
  }
  const canCreatePurchaseProduct=()=>!catalog.pending().values&&(!queuePurchase()||Number(state.offline_catalog_expenses_bridge)===1);
  function purchase(){
    frame('<section class="owner-purchase" data-owner-purchase></section>','<div data-owner-purchase-actions></div>');
    const container=app.querySelector('[data-owner-purchase]');
    const current=()=>alive()&&page==='purchase'&&container.isConnected&&!busy;
    const pendingProduct=catalog.pending().values&&!queuePurchase()
      ?()=>run(()=>catalog.resume(()=>alive()&&page==='purchase'&&container.isConnected),async draft=>{
        flow.draft('purchase',prefillOwnerPurchaseDraft(flow.draft('purchase'),draft.values.id));
        reload('purchase');
      }):undefined;
    renderOwnerPurchase({container,actions:app.querySelector('[data-owner-purchase-actions]'),projectId:project.id,
      products:offline.purchaseProducts(state),suppliers:suppliers(),accounts:accounts(),draft:flow.draft('purchase'),
      settlementSupported:ownerPurchaseSettlementSupported(state),canCreateProduct:canCreatePurchaseProduct(),pendingProduct,
      photo:purchasePhoto,onPhotoChange:value=>{purchasePhoto=value;},canAttach:()=>!queuePurchase(),
      saveDraft:value=>flow.draft('purchase',value),isCurrent:current,onNewProduct:openPurchaseCatalogProduct,
      onNewSupplier:()=>newContact('supplier',id=>flow.draft('purchase',{...flow.draft('purchase'),supplier_id:id})),
      onExit:()=>go(purchaseTarget()),onSubmit:values=>queuePurchase()
        ?queueCashier('purchase',values,{purchase:{},purchase_origin:{}},purchaseTarget())
        :run(()=>flow.command('purchase',values),purchaseCompleted)});
  }

  function openPurchaseCatalogProduct(barcode,container){
    if(!canCreatePurchaseProduct())return say('استكمل حفظ الصنف السابق أو اتصل بالإنترنت لإضافة صنف.');
    const current=()=>alive()&&page==='purchase'&&container?.isConnected&&!busy;
    if(!current())return;
    const rows=offline.purchaseProducts(state).map(row=>row.product);
    openProductEditor({api,project,projectId:project.id,mode:'owner',container,rows,isCurrent:current,metadataOnly:true,
      entryMode:barcode?'scan':'manual',initialBarcode:barcode,
      categoryOptions:businessCategoryOptions({type:readBusinessType(project.id,browserPreferenceStorage()),products:rows}),
      saveNew:async(payload,editorCurrent)=>{
        const draft=prefillOwnerPurchaseDraft(flow.draft('purchase'),payload.id);
        if(queuePurchase()){
          await offline.enqueue(state,'product_create',{...payload,unit:payload.purchase_unit},{purchase:draft});
          return {queued:true};
        }
        try{
          await catalog.save(payload,editorCurrent);
          flow.draft('purchase',draft);
          return {queued:false};
        }catch(error){
          if(catalog.pending().values?.id===payload.id&&current()){
            state=flow.snapshot();render();showError(friendly(error));
          }
          throw error;
        }
      },onSaved:result=>{
        if(!current())return;
        if(result.queued){say('حُفظ الصنف بانتظار المزامنة. أكمل الكمية وسعر الشراء.');purchase();}
        else reload('purchase');
      }});
  }

  // ---------- partners profit, accounts, history (Figma 34–36) ----------
  const activePartners=()=>(state.profit?.partners||[]).filter(person=>!person.exited);
  const activePartner=id=>activePartners().find(person=>person.id===id);
  const canMovePartners=()=>state?.finance_bridge===1&&state.opening_locked&&!state.local_only&&!localMode();
  const canRecordPartnerMovement=()=>canMovePartners()||Object.keys(offlinePartnerProtocols).some(kind=>offlinePartnerSupported(state,kind));
  const canReviewExit=id=>!!activePartner(id)&&activePartners().length>1&&
    (canMovePartners()||localMode()&&state.opening_locked===true&&flow.canSaveExitDraft(id));
  function profits(partnerId){
    const exitDrafts=new Map(activePartners().filter(person=>canReviewExit(person.id)&&flow.exitDraft(person.id)).map(person=>[person.id,true]));
    frame(ownerPartnersMarkup(state,partnerId,partnerExpanded,partnerId?{}:flow.draft('partner_entry'),localMode(),exitDrafts));
    const actions=app.querySelector('[data-heading-actions]');
    if(actions)actions.innerHTML=`<button type="button" class="op-icon" data-add-partner aria-label="إضافة شريك">${icon('plus')}</button><button type="button" class="op-icon" data-exit-menu aria-label="خيارات الشركاء">${icon('more')}</button>`;
    on('[data-add-partner]',()=>canMovePartners()?startPartnerEntry():say('ثبّت أرقام البداية واتصل بالإنترنت لإضافة شريك.'));
    on('[data-partner-more]',()=>sheet('خيارات الشريك','',[
      ['مراجعة خروج الشريك',()=>{closeSheet();if(activePartners().length<2)return say('لا يمكن إخراج آخر شريك في المحل');shareAgreement(partnerId);}],
      ['رجوع',closeSheet]
    ]));
    on('[data-resume-partner]',startPartnerEntry);
    on('[data-exit-menu]',()=>sheet('خيارات الشركاء','',[
      ['مشاركة الحسابات',()=>openShare('profits')],['إخراج شريك',()=>{
        closeSheet();
        if(activePartners().length<2)return say('لا يمكن إخراج آخر شريك في المحل');
        const people=activePartners().filter(person=>canReviewExit(person.id));
        if(!people.length)return say('ثبّت أرقام البداية وحدّث بيانات المحل لفتح مسودة الخروج.');
        sheet('إخراج شريك','<p>اختر الشريك لمراجعة خروجه.</p>',people.map(person=>[person.name,()=>shareAgreement(person.id)]));
      }],['رجوع',closeSheet]
    ]));
    on('[data-expand-partner]',()=>{partnerExpanded=!partnerExpanded;render();app.querySelector('[data-expand-partner]')?.focus({preventScroll:true});});
    const history=app.querySelector('[data-partner-history]');
    if(history)renderOwnerPartnerHistory(history,state,{
      partnerId,offline:localMode(),pending:offline.rows(),review:offline.review(),onAmend:event=>{if(!busy&&!state.pending)openPartnerAmendment({event,sheet,error:sheetError,submit:values=>run(()=>flow.command('partner_movement_amendment',values),()=>{closeSheet();say('تم حفظ تعديل الحركة');reload('statement');})});},
      filter:partnerId?'all':partnerHistoryFilter,onFilter:value=>{if(!partnerId)partnerHistoryFilter=value;},
      onExitPayment:id=>{if(!busy)exitPayment(id);},
      onExitedStatement:id=>{if(!busy){selectedPartner=id;partnerExpanded=false;go('statement');}}
    });
    on('[data-statement]',node=>{selectedPartner=node.dataset.statement;partnerExpanded=false;go('statement');});
    on('[data-backp]',()=>go('profits'));
    on('[data-approve]',reviewPeriodApproval);
    on('[data-move]',node=>partnerMovement(node.dataset.move));
    on('[data-partner-total-info]',()=>sheet('صافي حساب الشريك','<p>قيمة إجمالية محسوبة من أرصدة الشريك في الخادم. لكل من رأس المال والقروض والأرباح إجراء مستقل، والسحب من الأرباح يكون من الرصيد المعتمد المتاح فقط.</p>',[['تم',closeSheet]]));
    on('[data-partner-withdraw]',()=>partnerMovementForm(partnerId,'profit_withdrawal'));
    on('[data-partner-loss]',()=>sheet('دين الخسارة',`<p>دين الخسارة المتبقي <b>${m(activePartner(partnerId)?.debt)}</b></p>`,[
      ['تسجيل دفعة من الشريك',()=>partnerMovementForm(partnerId,'loss_debt_repayment')],['رجوع',closeSheet]
    ]));
    on('[data-shares]',()=>shareAgreement(null));
    on('[data-retained-terms]',retainedTerms);
    on('[data-exit]',node=>shareAgreement(node.dataset.exit));
    on('[data-resume-exit]',node=>shareAgreement(node.dataset.resumeExit));
    on('[data-exit-pay]',node=>{if(!node.closest('[data-partner-history]'))exitPayment(node.dataset.exitPay);});
  }
  function startPartnerEntry(){
    const blocked=partnerEntryAvailability(state);if(blocked)return showError(blocked);
    const draft=flow.draft('partner_entry');if(!draft.partner_id){draft.partner_id=crypto.randomUUID();flow.draft('partner_entry',draft);}
    partnerEntryStage=draft.review_ready?2:0;go('partner_entry');
  }
  function partnerEntryPage(){
    frame('<section data-partner-entry></section>');
    renderPartnerEntry({container:app.querySelector('[data-partner-entry]'),state,draft:flow.draft('partner_entry'),stage:partnerEntryStage,
      onSave:draft=>flow.draft('partner_entry',draft),onStage:stage=>{partnerEntryStage=stage;render();},onBack:back,
      onReview:values=>prepareFinance(values,'partner_entry')});
  }
  function partnerEntryReview(preview){
    frame(partnerEntryReviewMarkup(preview),'<label class="op-agree"><input type="checkbox" data-entry-agree>أؤكد اتفاق الشركاء على المبالغ والنسب وأثر الدخول</label><button class="primary" data-entry-commit disabled>تأكيد دخول الشريك</button><button class="outline" data-entry-edit>رجوع لتعديل البيانات</button>');
    const confirm=app.querySelector('[data-entry-commit]');app.querySelector('[data-entry-agree]').onchange=event=>confirm.disabled=!event.target.checked;
    on('[data-entry-commit]',()=>{if(!app.querySelector('[data-entry-agree]').checked)return;run(flow.commitFinance,()=>{say('تم تسجيل دخول الشريك');reload('profits');});});
    on('[data-entry-edit]',()=>run(async()=>{const result=await flow.cancel();return {result,fresh:await flow.load()};},({result,fresh})=>{
      state=fresh;if(result.status!=='cancelled'){say('الطلب تأكد بالفعل؛ لم يُفتح للتعديل');return reload('profits');}
      partnerEntryStage=2;go('partner_entry');
    }));
  }
  const financeLabel=k=>({capital_increase:'زيادة رأس مال',partner_loan:'قرض من الشريك للمحل',profit_withdrawal:'سحب ربح معتمد',capital_return:'رد رأس مال',cash_borrowing:'مبلغ يأخذه الشريك كدين',loan_repayment:'رد قرض للشريك',debt_repayment:'تحصيل دين من الشريك',exit:'اعتماد خروج الشريك',exit_payment:'دفعة من رصيد الخروج',approve:'اعتماد حسابات الفترة',retained_terms:'تعديل حصة المحل والسقف'}[k]||'اتفاق نسب الربح');
  function prepareFinance(values,kind){run(()=>flow.command('prepare_finance',{...values,kind}),()=>{closeSheet();state=flow.snapshot();render();});}
  function retainedTerms(){
    sheet('تعديل حصة المحل',`<p class="muted small">تطبّق النسبة الجديدة على العمليات القادمة فقط. إذا عندك عمليات غير معتمدة، اعتمدها أولاً حتى لا تتغير حصتها بأثر رجعي.</p>${field('rate','نسبة حصة المحل',state.retained_rate??'0','%')}${field('cap','السقف',state.retained_cap??'0','₪')}`,
      [['مراجعة التعديل',dialog=>{
        let rate,cap;
        try{
          rate=number(dialog.querySelector('[name=rate]').value,4,'101');
          cap=number(dialog.querySelector('[name=cap]').value,2,'1000000000000');
          if(Number(rate)>100)throw Error();
        }catch{return sheetError(dialog,'أدخل نسبة من 0 إلى 100 وسقفاً صحيحاً');}
        prepareFinance({retained_rate:rate,retained_cap:cap},'retained_terms');
      }],['إلغاء',closeSheet]]);
  }
  function ownerExpenseAmend(item,kind){
    if(busy||state.pending)return;
    const origin=page;
    run(async()=>{const fresh=await flow.load();const rows=await api.rows('expenses',project.id,'*',0,{id:'eq.'+item.id});if(rows.length!==1||rows[0].project_id!==project.id)throw Error('تعذر التحقق من المصروف');return {fresh,item:rows[0]};},value=>{
      state=value.fresh;
      if(kind==='description'?state.expense_description_online_bridge!==1:state.expense_amendment_bridge!==1)return showError('تعديل المصروف يحتاج تحديث خدمة المشروع');
      openOwnerExpenseAmendment({item:value.item,projectId:project.id,accounts:state.profit?.summary?.accounts||[],kind,sheet,error:sheetError,
        submit:values=>run(()=>flow.command('expense_amendment',values),()=>{closeSheet();say('تم حفظ تعديل المصروف');reload(origin);})});
    });
  }
  function partnerMovement(id){
    const partner=activePartner(id);
    if(!partner||!canRecordPartnerMovement())return;
    const available=approvedWithdrawal(partner);
    const groups=Number(partner.debt)>0?[...movementGroups,['دين الخسارة',['loss_debt_repayment']]]:movementGroups;
    const d=sheet('تسجيل حركة — '+partner.name,groups.map(([title,kinds])=>`<section class="op-card partner-movement-group"><h3>${title}</h3>${kinds.map(kind=>{
      const action=movements[kind],withdrawal=kind==='profit_withdrawal';
      return `<button type="button" class="outline" data-partner-movement="${kind}" ${withdrawal&&!available||localMode()&&!offlinePartnerSupported(state,kind)?'disabled':''}><b>${action.title}</b><small>${withdrawal?'المتاح للسحب '+m(available):action.description}</small></button>`;
    }).join('')}</section>`).join(''),[['رجوع',closeSheet]]);
    d.querySelectorAll('[data-partner-movement]').forEach(button=>button.onclick=()=>{if(!busy)partnerMovementForm(id,button.dataset.partnerMovement);});
  }
  function partnerMovementForm(id,kind,exit){
    const action=movements[kind],partner=exit?{id,name:(state.partners||[]).find(row=>row.id===id)?.name||exit.name||'الشريك'}:activePartner(id);
    if(!partner||!canRecordPartnerMovement())return;
    const available=accounts(),remaining=exitBalance(exit);
    if(exit&&!remaining)return;
    if(kind==='profit_withdrawal'&&!approvedWithdrawal(partner))return;
    const balance=exit?Math.abs(remaining):kind==='profit_withdrawal'?approvedWithdrawal(partner):partner[action.field];
    const label=exit?(remaining<0?'المتبقي للمحل على الشريك':'المتبقي للشريك على المحل'):action.balance;
    const incoming=exit?remaining<0:action.incoming;
    const title=exit?(incoming?'تحصيل من رصيد الخروج':'دفعة رصيد الخروج'):action.title;
    const draftKey=`partner_movement:${kind}:${id}`,saved=flow.draft(draftKey);
    const queued=()=>localMode()||offline.hasPending()&&offlinePartnerSupported(state,kind);
    const settlement=kind==='profit_withdrawal'&&offlineWithdrawalSettlement(state);
    const selectedAccount=available.some(row=>row.id===saved.accountId)?saved.accountId:defaultAccount()?.id;
    sheet(title+' — '+partner.name,`<div class="transaction-fields"><section class="op-card"><div class="op-row"><span>${label}</span><b>${m(balance)}</b></div>${action?`<p class="muted small">${action.description}</p>`:''}</section>
      <fieldset class="transaction-account-options"><legend>${incoming?'الإيداع في':'الدفع من'}</legend>${available.map(account=>{const balance=partnerAccountEffect(account,0,false)?.before;return `<label class="choice"><input type="radio" name="account" value="${e(account.id)}" ${account.id===selectedAccount?'checked':''}><span>${e(account.name)}${!incoming&&balance!=null?` · المتاح ${e(m(balance))}`:''}</span></label>`;}).join('')}</fieldset>${field('amount','المبلغ',saved.raw||'',currencySymbol(currency()))}</div>`,
      [['مراجعة الحركة',d=>{
        try{
          const accountId=d.querySelector('[name=account]:checked')?.value,raw=d.querySelector('[name=amount]').value;
          const result=partnerMovementValues({kind,partner,accounts:available,accountId,raw,exit});
          flow.draft(draftKey,{accountId,raw});
          if(queued()){
            if(!offlinePartnerSupported(state,kind))throw Error('حُفظت المدخلات كمسودة. هذه الحركة تحتاج اتصالًا بالخادم.');
            const amount=Number(result.values.amount),cash=settlement?Math.floor(amount):amount,back=page;
            sheet('مراجعة الحركة',`<section class="op-card"><b>${e(title)} · ${e(partner.name)}</b><bdi>${e(m(amount))}</bdi>
              <p>${e(available.find(account=>account.id===accountId)?.name||'')}</p>
              ${settlement?`<small>المدفوع ${e(m(cash))} · الكسور المتروكة للمحل ${e(m(decimalSum([amount,-cash])))}</small>`:''}
              ${partnerPaymentEffect(accountId,cash,incoming)}
              <p class="muted small">${incoming?'المبلغ الداخل يصبح متاحًا بعد المزامنة.':'يُحجز المبلغ المدفوع من الحساب عند الحفظ.'}</p></section>`,
              [['حفظ بانتظار المزامنة',()=>run(()=>offline.enqueue(state,kind,result.values,{[draftKey]:{}}),()=>{
                closeSheet();say('حُفظت حركة الشريك بانتظار المزامنة.');go(back);
              })],['رجوع للتعديل',()=>partnerMovementForm(id,kind,exit)]]);
            return;
          }
          prepareFinance(result.values,result.action);
        }catch(error){sheetError(d,error.message);}
      }],['رجوع',()=>{if(exit)closeSheet();else partnerMovement(id);}]]);
  }
  function partnerPaymentEffect(accountId,cash,incoming){
    const effect=partnerAccountEffect(accounts().find(account=>account.id===accountId),cash,incoming);
    return effect?`<p class="muted small">رصيد حساب الدفع <bdi>${e(m(effect.before))}</bdi> قبل الحركة، و<bdi>${e(m(effect.after))}</bdi> بعدها.</p>`:'';
  }
  function financeReview(preview){
    if(preview.kind==='partner_entry')return partnerEntryReview(preview);
    const plan=preview.plan||{},values=preview.values||{},kind=preview.kind,name=pid=>(state.partners||[]).find(p=>p.id===pid)?.name||(state.profit?.partners||[]).find(p=>p.id===pid)?.name||'';
    const movement=partnerMovementReview(preview,activePartner(values.partner_id));
    const line=(label,value)=>`<div class="op-row"><span>${e(label)}</span><b>${m(value)}</b></div>`;
    const exitPayment=kind==='exit_payment'?exitPaymentReview(state.profit?.exit_balances?.find(exit=>exit.partner_id===values.partner_id),values.amount):null;
    const blocked=movement?.blocked||exitPayment?.blocked;
    const origin=kind===SUPPLIER_COST_DISCOUNT?'suppliers':kind==='approve'?'accounts':page==='statement'&&kind!=='exit'?'statement':'profits';
    const reviewPeriod=kind==='approve'?ownerApprovalReviewPeriod(state,preview.cutoff_at):null;
    let body=`<h2>مراجعة الحسابات قبل التأكيد</h2><p class="muted small">${e(financeLabel(kind))}</p>`;
    if(kind==='retained_terms'){
      body+=`<section class="op-card"><div class="op-row"><span>نسبة حصة المحل الجديدة</span><b><bdi>${e(values.retained_rate)}%</bdi></b></div><div class="op-row"><span>السقف الجديد</span><b>${m(values.retained_cap)}</b></div></section>`;
    }
    if(kind==='approve'){
      const retainedLabel=Number(plan.retained_change)<0?'من حصة المحل لتغطية الخسارة':'أرباح تبقى في المحل';
      const rows=[['صافي نتيجة العمليات قبل الاعتماد',plan.gross_profit],['الأرباح المتاحة قبل حصة المحل',plan.distribution_basis],[retainedLabel,plan.retained_change==null?null:String(plan.retained_change).replace(/^-/,'')],['أرباح تبقى محجوزة للشركاء',plan.reserved_profit],['صافي قيمة المحل عند الاعتماد',plan.net_value]];
      body=`<h2>مراجعة نتائج الفترة</h2>
      <section class="op-card approval-review-card"><h3>الفترة المشمولة</h3>
      <div class="op-row"><span>البداية</span><b>${reviewPeriod?(reviewPeriod.start?`بعد <bdi>${e(timestamp(reviewPeriod.start))}</bdi>`:'من بداية التسجيل'):'غير متاحة'}</b></div>
      <div class="op-row"><span>الحسابات حتى</span><b><bdi>${preview.cutoff_at?e(timestamp(preview.cutoff_at)):'غير محفوظ'}</bdi></b></div></section>
      <section class="op-card approval-review-card"><h3>ملخص الفترة</h3>${rows.map(([label,value])=>`<div class="op-row"><span>${label}</span><b>${value==null?'غير محفوظ':m(value)}</b></div>`).join('')}</section>
      ${plan.partners?.length?'<h2>أرصدة الشركاء بعد الاعتماد</h2>':''}${(plan.partners||[]).map(p=>`<section class="op-card approval-review-card"><h3>${e(name(p.id))}</h3>${p.profit_change==null?'':line('التغيّر في رصيده من هذه الفترة',p.profit_change)}<div class="op-row"><span>رصيد الأرباح المعتمدة</span><b>${m(p.prior_profit)}</b></div><div class="op-row"><span>رأس المال</span><b>${openingMoney(p.capital)}</b></div><div class="op-row"><span>دين الخسارة</span><b>${m(p.loss_debt)}</b></div></section>`).join('')}`;
    }
    else if(kind===SUPPLIER_COST_DISCOUNT){
      const lines=preview.product_lines??[preview];
      body=`<h2>مراجعة خصم تكلفة البضاعة</h2><section class="op-card"><h3>${e(preview.supplier_name)}</h3>
        ${line('الدين قبل الخصم',preview.debt_before)}${line('مبلغ الخصم',preview.amount)}${line('الدين بعد الخصم',preview.debt_after)}</section>
        ${lines.map(product=>`<section class="op-card"><h3>${e(product.product_name)}</h3>${line('تكلفة الوحدة قبل الخصم',product.old_unit_cost)}${line('تكلفة الوحدة بعد الخصم',product.new_unit_cost)}</section>`).join('')}`;
    }
    else if(movement){
      body=`<h2>مراجعة ${e(movement.action.title)}</h2><section class="op-card approval-review-card"><h3>${e(name(values.partner_id))}</h3>
      ${line('مبلغ الحركة',movement.amount)}<div class="op-row"><span>${movement.action.incoming?'الإيداع في':'الدفع من'}</span><b>${e(accountName(values.account_id)||'غير متاح')}</b></div>
      ${movement.settlement?line('المدفوع فعليًا',movement.settlement.cash_amount)+line('فرق الكسور المتروك للمحل',movement.settlement.discount_amount):''}${movement.blocked?'':partnerPaymentEffect(values.account_id,movement.settlement?.cash_amount??movement.amount,movement.action.incoming)}</section>
      <section class="op-card approval-review-card"><h3>${movement.action.balance}</h3>${line('قبل الحركة',movement.before)}${movement.blocked?'<p class="op-warn">المبلغ يتجاوز الرصيد المتاح لهذه الحركة.</p>':line('بعد الحركة',movement.after)}</section>`;
    }else if(kind==='exit'||kind==='shares'){
      const entitlement=preview.exit_entitlement;
      body=`<h2>${kind==='exit'?'مراجعة خروج الشريك':'مراجعة نسب الربح'}</h2>${kind==='exit'?`<section class="op-card approval-review-card"><h3>${e(name(values.partner_id))}</h3>${line(Number(entitlement)<0?'استحقاق للمحل على الشريك':'استحقاق الخروج للشريك',entitlement==null?null:Math.abs(Number(entitlement)))}<p class="muted small">اعتماد الخروج يثبّت الاستحقاق فقط. لتسجيل دفعة أو تحصيل، افتح حساب الشريك السابق.</p></section>`:''}
      <section class="op-card approval-review-card"><h3>نسب الربح بعد الاتفاق</h3><p class="muted small">تسري النسب الجديدة على العمليات اللاحقة للاتفاق.</p>${(values.shares||[]).map(partner=>`<div class="op-row"><span>${e(name(partner.id))}</span><b><bdi>${e(partner.share)}%</bdi></b></div>`).join('')}</section>`;
    }else if(exitPayment){
      const {incoming,before,after}=exitPayment;
      const account=accountName(values.account_id)||'غير متاح';
      body=`<h2>${incoming?'مراجعة تحصيل من رصيد الخروج':'مراجعة دفعة رصيد الخروج'}</h2><section class="op-card approval-review-card"><h3>${e(name(values.partner_id)||'الشريك السابق')}</h3>
      ${line(incoming?'المبلغ المحصّل':'المبلغ المدفوع',values.amount)}<div class="op-row"><span>${incoming?'الإيداع في':'الدفع من'}</span><b>${e(account)}</b></div>
      ${blocked?'':partnerPaymentEffect(values.account_id,values.amount,incoming)}</section>
      <section class="op-card approval-review-card"><h3>${incoming?'المتبقي للمحل على الشريك':'المتبقي للشريك على المحل'}</h3>
      ${line('قبل الحركة',before)}${blocked?'<p class="op-warn">حدّث كشف الشريك للتحقق من رصيد الخروج قبل التأكيد.</p>':line('بعد الحركة',after)}</section>`;
    }
    const label=kind==='approve'?'متابعة الاعتماد':kind==='exit'?'تأكيد خروج الشريك':exitPayment?(exitPayment.incoming?'تأكيد التحصيل':'تأكيد الدفعة'):'تأكيد بعد المراجعة';
    if(reviewPeriod)body+='<section class="op-card"><h3>حركات الفترة</h3><p class="muted small">نتيجة المراجعة محسوبة على الخادم.</p><div data-approval-review-ledger></div></section>';
    frame(body,`<button class="primary" data-commit ${blocked?'disabled':''}>${label}</button><button class="ghost" data-cancel>إلغاء المراجعة</button>`);
    if(reviewPeriod){
      const host=app.querySelector('[data-approval-review-ledger]');
      mountApprovalLedger({api,host,owner:app,projectId:project.id,isCurrent:()=>alive()&&host.isConnected,review:reviewPeriod});
    }
    on('[data-commit]',()=>{if(blocked)return;if(kind==='approve')return sheet('اعتماد نتائج الفترة؟','<p>راح تعتمد نتائج الفترة حسب المراجعة اللي قدامك.</p>',[['اعتماد النتائج',()=>{closeSheet();commitApproval();}],['رجوع',closeSheet]]);
      run(flow.commitFinance,()=>{say('تم تسجيل العملية مرة واحدة');if(origin==='suppliers')openDebts('suppliers');else reload(origin);});
    });
    on('[data-cancel]',()=>run(async()=>{await flow.cancel();return flow.load();},v=>{state=v;if(origin==='suppliers')openDebts('suppliers');else{page=origin;render();}}));
  }
  function reviewPeriodApproval(){
    if(busy)return;
    if(localMode())return say('اعتماد حسابات الفترة يحتاج اتصالًا بالإنترنت.');
    if(offline.hasPending())return say(offlineTradePendingMessage);
    const availability=ownerApprovalAvailability(state);
    if(!availability.available)return say(availability.status);
    prepareFinance({},'approve');
  }
  function commitApproval(){
    run(async()=>{
      const receipt=await flow.commitFinance();
      const latest=await flow.load().catch(()=>null);
      return {receipt,latest};
    },({receipt,latest})=>{
      page='accounts';state=latest||flow.snapshot();render();
      if(latest?.finance_events?.some(event=>event.kind==='approve'&&event.request_id===receipt.request_id)){
        openOwnerApprovals({api,owner:app,state:latest,project,requestId:receipt.request_id,isCurrent:()=>alive()&&page==='accounts'});
      }else{
        sheet('تم اعتماد الحسابات','<p>الاعتماد محفوظ. يمكنك فتح ملفه من سجل الاعتمادات بعد تحديث الحسابات.</p>',[['تم',()=>reload('accounts')]]);
      }
    });
  }
  function manageAccounts(initialView='list',accountId=''){
    if(busy)return;
    const fromPage=page,local=localMode();
    const editableAccounts=()=>accounts().filter(row=>row.active!==false).map(row=>({...row,balance:row.balance??decimalSum([row.opening_balance,row.movement_net])}));
    const offlineManager=local?{
      canRename:Number(state.offline_account_names_bridge)===1,
      canTransfer:Number(state.offline_transfers_bridge)===1,
      load:async()=>editableAccounts(),
      pending:()=>null,
      rename:(id,name)=>offline.enqueue(state,'account_rename',{account_id:id,expected_name:accountName(id),name}),
      transfer:values=>{
        const payload=transferValues(project.id,editableAccounts(),values);
        return offline.enqueue(state,'account_transfer',{from_account_id:payload.p_from_account_id,to_account_id:payload.p_to_account_id,amount:payload.p_amount,note:payload.p_note});
      }
    }:undefined;
    openOwnerAccountManager({owner:app,api,project,initialView,accountId,offline:offlineManager,ownerPathDevice,isCurrent:()=>alive()&&page===fromPage&&!busy,
      beforeWrite:async()=>{requireOnlineWrite();const fresh=await guardedLoad();requireOnlineWrite();if(!alive()||page!==fromPage)throw Error('تغيّرت الصفحة؛ لم يُرسل تعديل الحساب');state=fresh;},onSaved:()=>{if(local){say('حُفظت الحركة بانتظار المزامنة.');render();resumeOffline();}else reload(fromPage);}});
  }
  function accountsPage(){
    frame('<section class="owner-accounts" data-owner-accounts></section>');
    void renderOwnerAccounts({container:app.querySelector('[data-owner-accounts]'),api,project,state,
      isCurrent:()=>alive()&&page==='accounts'&&!busy,
      onApprove:reviewPeriodApproval,
      onHistory:()=>openOwnerApprovals({api,owner:app,state,project,isCurrent:()=>alive()&&page==='accounts'}),
      localMode:localMode(),pendingAccounts:offline.rows(),
      onManage:!localMode()||Number(state.offline_account_names_bridge)===1||Number(state.offline_transfers_bridge)===1?manageAccounts:undefined,
      onEditAccount:!localMode()||Number(state.offline_account_names_bridge)===1?id=>manageAccounts('edit',id):undefined,
      onTransfer:(localMode()?Number(state.offline_transfers_bridge)===1:api.config?.transfers)?id=>manageAccounts('transfer',id):undefined,
      onCustomers:()=>openDebts('customers'),onSuppliers:()=>openDebts('suppliers')});
  }
  function history(){
    const saveSale=saveDetail('sale');
    frame(`<section data-owner-history></section>${offlineSales()}`,'<button class="primary" data-goto>الرجوع للكاشير</button>');
    void renderOwnerHistory({...historyOptions('full','history','[data-owner-history]'),browse:historyBrowse,purchaseAttachments:{storage:window.sessionStorage,ownerPathDevice},
      onExpenseAmend:ownerExpenseAmend,expenseAmendment:state?.expense_amendment_bridge===1,descriptionAmendment:state?.expense_description_online_bridge===1,
      onSaleLoaded:sale=>saveSale(sale.id,sale),onReturn:Number(state.return_bridge)===1?id=>saleReturn(id):undefined});
    on('[data-goto]',()=>go('cashier'));
  }
  // ---------- operating actions after the start (Android OpeningCollectionFlow.execute) ----------
  function operating(action,capability,values,done,confirmedMessage=()=> 'تم الحفظ'){
    if(localMode())return showError('هذه العملية تحتاج اتصالًا بالخادم.');
    if(Number(state?.[capability])!==1)return showError('هذه العملية تحتاج تحديث السيرفر. لم تتغير البيانات.');
    run(async()=>{
      const fresh=await flow.load();state=fresh;
      if(fresh.pending)throw Error('تحقق من نتيجة الطلب السابق أولاً');
      if(Number(fresh[capability])!==1)throw Error('هذه العملية تحتاج تحديث السيرفر. لم تتغير البيانات.');
      try{return await flow.command(action,values);}
      catch(error){
        const message=action==='sale_return'&&ownerReturnRejection(error);
        if(message)throw Error(message);
        throw error;
      }
    },
      async receipt=>{say(confirmedMessage(receipt));closeSheet();await done?.(receipt);});
  }
  const defaultAccount=()=>accounts().find(a=>a.type==='cash')||accounts()[0];
  function expense(){
    const available=accounts().map(account=>({...account,balance:account.balance??decimalSum([account.opening_balance,account.movement_net])})),defaultId=defaultAccount()?.id;
    const unit=currencySymbol(currency());
    let reviewed=null;
    const d=sheet('مصروف جديد',`<div data-expense-fields class="transaction-fields">
      <div class="op-card"><h3>نوع الحركة</h3><div class="op-chips">${[['مصروفات','مصروف'],['يوميات','يوميات']].map(([v,l],i)=>`<button type="button" class="op-chip ${i===0?'on':''}" data-type="${v}" aria-pressed="${i===0}">${l}</button>`).join('')}</div>
      ${field('description','الوصف','','','placeholder="مثال: كهرباء، أجرة، مواصلات"')}${field('amount','المبلغ','',unit)}</div>
      <fieldset class="transaction-account-options"><legend>الدفع من حساب</legend>${available.map(account=>`<label class="choice"><input type="radio" name="account" value="${e(account.id)}" ${account.id===defaultId?'checked':''}><span>${e(account.name)}<small class="muted"> · المتاح ${e(m(account.balance))}</small></span></label>`).join('')}</fieldset>
      <p class="muted" data-expense-balance aria-live="polite"></p></div><section data-expense-review class="transaction-fields" hidden></section>`,
      [['مراجعة المصروف',box=>{
        if(reviewed){
          if(localMode()||offline.hasPending())return queueCashier('expense',reviewed);
          return operating('expense','expense_bridge',reviewed,()=>reload('cashier'));
        }
        let amount;try{amount=number(box.querySelector('[name=amount]').value,2,'1000000000000');if(dec(amount)<=0)throw new Error();}catch{return sheetError(box,'اكتب مبلغ المصروف');}
        const account=available.find(row=>row.id===box.querySelector('[name=account]:checked')?.value);
        if(!account)return sheetError(box,'اختر حساب الدفع');
        let settlement;
        try{settlement=ownerExpenseSettlement(amount,state);}catch(error){return sheetError(box,error.message);}
        const after=decimalSum([account.balance,-settlement.payable]);
        if(settlement.payable>0&&after<0)return sheetError(box,'رصيد حساب الدفع لا يكفي للمبلغ.');
        const category=box.querySelector('.op-chip.on').dataset.type,description=box.querySelector('[name=description]').value.trim()||(category==='يوميات'?'يوميات':'مصروف');
        reviewed={category:category==='يوميات'?'daily_wage':'operating_expense',description,account_id:account.id,amount,...settlement.fields};
        box.querySelector('[data-expense-review]').innerHTML=`<div class="op-card"><h3>مراجعة المصروف</h3><div class="op-row"><span>نوع الحركة</span><b>${category==='يوميات'?'يوميات':'مصروف'}</b></div><div class="op-row"><span>الوصف</span><b>${e(description)}</b></div><div class="op-row"><span>حساب الدفع</span><b>${e(account.name)}</b></div><div class="op-row"><span>المبلغ الأصلي</span><b>${e(m(amount))}</b></div>${settlement.discount>0?`<div class="op-row"><span>تسوية الكسور</span><b>${e(m(settlement.discount))}</b></div><div class="op-row"><span>المبلغ الفعلي من الحساب</span><b>${e(m(settlement.payable))}</b></div>`:''}<div class="op-row"><span>الرصيد بعد الدفع</span><b>${e(m(after))}</b></div></div>`;
        showReview(true);
      }],['رجوع',()=>{if(!reviewed)return closeSheet();reviewed=null;showReview(false);}]]);
    function showReview(show){
      d.querySelector('[data-expense-fields]').hidden=show;
      d.querySelector('[data-expense-review]').hidden=!show;
      d.querySelector('[data-sheet-error]').hidden=true;
      d.querySelector('[data-sheet-action="0"]').textContent=show?'حفظ المصروف':'مراجعة المصروف';
    }
    const balanceHint=d.querySelector('[data-expense-balance]');
    const updateBalance=()=>{
      balanceHint.textContent='';
      const account=available.find(row=>row.id===d.querySelector('[name=account]:checked')?.value);
      try{
        const amount=number(d.querySelector('[name=amount]').value,2,'1000000000000',true);
        if(!account||!amount)return;
        const {payable}=ownerExpenseSettlement(amount,state);
        const after=decimalSum([account.balance,-payable]);
        balanceHint.textContent=payable>0&&after<0?'رصيد حساب الدفع لا يكفي للمبلغ.':'الرصيد بعد الدفع: '+m(after);
        balanceHint.classList.toggle('negative',payable>0&&after<0);
      }catch{/* Keep incomplete input editable. */}
    };
    d.querySelector('[data-expense-fields]').addEventListener('input',updateBalance);
    d.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{d.querySelectorAll('[data-type]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b));});});
  }
  function canAdjustInvoice(context,action){
    if(!localMode())return true;
    if(action===INVOICE_DISCOUNT)return Number(state.offline_invoice_discount_bridge)===1;
    return Number(state.offline_purchase_returns_bridge)===1&&offlinePurchaseReturnEligible(context.purchase,context.invoice);
  }
  function supplierCostDiscount(context){
    const confirmed=state.stock?.products||[],available=supplierCostProducts(context.history,confirmed);
    if(!available.length)return showError('ما في أصناف من فواتير المورد لها مخزون متاح.');
    const multi=Number(state.supplier_multi_product_discount)===1;
    const dialog=sheet('خصم تكلفة البضاعة',`<p>${e(context.history.supplier.name)} · الدين المؤكد ${m(context.debt)}</p>
      ${field('amount','قيمة الخصم','',currencySymbol(currency()))}<label class="op-field">سبب الخصم<textarea name="reason" maxlength="500"></textarea></label>
      <fieldset class="transaction-account-options"><legend>الأصناف التي يخصها الخصم</legend>
      ${available.map((product,index)=>`<section class="op-card">
        <label class="choice"><input type="${multi?'checkbox':'radio'}" name="discount-product" value="${index}"><span>${e(product.name)}</span></label>
        ${multi?`<div data-discount-part hidden>${field('part-'+index,'خصم الصنف','',currencySymbol(currency()))}</div>`:''}</section>`).join('')}</fieldset>
      <label class="choice"><input type="checkbox" name="agreed">راجعت أن الخصم يخص تكلفة الأصناف المختارة</label>`,
      [['مراجعة الخصم',d=>{
        try{
          const selected=[...d.querySelectorAll('[name="discount-product"]:checked')].map(input=>Number(input.value));
          if(!selected.length)throw Error('اختر صنفًا واحدًا على الأقل.');
          if(!d.querySelector('[name=agreed]').checked)throw Error('أكّد مراجعة الأصناف المختارة.');
          const amount=number(d.querySelector('[name=amount]').value,2,'1000000000000');
          const values={kind:SUPPLIER_COST_DISCOUNT,supplier_id:context.history.supplier.id,amount,
            reason:d.querySelector('[name=reason]').value.trim(),partners_agreed:true};
          if(selected.length===1)values.product_id=available[selected[0]].id;
          else values.product_allocations=selected.map(index=>({
            product_id:available[index].id,amount:number(d.querySelector(`[name="part-${index}"]`).value,2,'1000000000000')
          }));
          supplierCostIntent(values,{state,basis:context,products:confirmed});
          if(localMode()){
            sheet('مراجعة خصم تكلفة البضاعة',`<p>الخصم: <b>${m(amount)}</b></p><p>${e(values.reason)}</p>
              <p class="muted small">يُحفظ الخصم بانتظار التأكيد. يعرض كشف الحساب هنا الدين المؤكد حتى تتم المزامنة.</p>`,
              [['حفظ بانتظار المزامنة',()=>submitCorrection(SUPPLIER_COST_DISCOUNT,values,context,()=>openDebts('suppliers'))],['رجوع',()=>supplierCostDiscount(context)]]);
          }else prepareFinance(values,SUPPLIER_COST_DISCOUNT);
        }catch(error){sheetError(d,friendly(error));}
      }],['رجوع',closeSheet]]);
    if(multi)dialog.querySelectorAll('[name="discount-product"]').forEach(input=>input.onchange=()=>{
      dialog.querySelector('[name=agreed]').checked=false;
      const chosen=dialog.querySelectorAll('[name="discount-product"]:checked').length>1;
      dialog.querySelectorAll('[name="discount-product"]').forEach(row=>{row.closest('section').querySelector('[data-discount-part]').hidden=!chosen||!row.checked;});
    });
  }
  function adjustSupplierInvoice(context,action){
    if(busy||state.pending||page!=='suppliers')return;
    const reopen=()=>{closeSheet();openDebts('suppliers',context.supplierId);};
    if(action===INVOICE_DISCOUNT&&!state.opening_locked)return showError('ثبّت أرقام البداية قبل تسجيل خصم الفاتورة.');
    try{
      if(!canAdjustInvoice(context,action))throw Error('هذا التعديل يحتاج اتصالًا بالخادم.');
      openOwnerInvoiceAdjustment({context,action,sheet,error:sheetError,offline:localMode(),onCancel:reopen,onSubmit:values=>{
        if(localMode()){
          const offlineAction=action===INVOICE_DISCOUNT?INVOICE_DISCOUNT:PURCHASE_RETURN;
          return submitCorrection(offlineAction,values,context,reopen);
        }
        return run(async()=>{
          const fresh=await flow.load();
          if(Number(fresh.supplier_invoice_adjustments_bridge)!==1)throw Error('تعديل الفاتورة يحتاج تحديث الخادم.');
          return flow.command(action,values);
        },()=>{closeSheet();say(action===INVOICE_DISCOUNT?'تم تسجيل خصم الفاتورة':'تم تسجيل المرتجع');reopen();});
      }});
    }catch(error){showError(friendly(error));}
  }
  function returnFromLedger(){
    ledgerPositions[page]=window.scrollY;
    go(ledgerOrigin);
    window.scrollTo(0,ledgerScroll);
  }
  async function readDebts(fresh){
    const debts=await api.rpc('get_sharikx2_debt_balances_v2',{p_project_id:project.id});
    try{offline.cacheDebts(fresh,debts);}catch{/* The live ledger can still render if local storage is unavailable. */}
    return debts;
  }
  const debtPendingMarkup=(kind,id)=>offlineDebtPaymentsMarkup(offline.pendingDebt(kind,id),accountName,offline.review());
  function submitDebtPayment(action,capability,values,done,confirmedMessage){
    if(!localMode())return operating(action,capability,values,done,confirmedMessage);
    return run(()=>offline.enqueue(state,action,values),()=>{
      closeSheet();
      say('حُفظت الدفعة بانتظار المزامنة.');
      done();
    });
  }
  function openDebts(kind,personId){
    if(busy)return;
    if(!['customers','suppliers'].includes(page)){ledgerOrigin=page;ledgerScroll=window.scrollY;}
    else if(debtData)ledgerPositions[page]=window.scrollY;
    page=kind;debtData=null;debtsPage(kind);
    run(async()=>{
      try{
        if(localMode()){
          const fresh=flow.offlineCached(),debts=offline.cachedDebts();
          if(!debts)throw Error('افتح حسابات الزبائن أو الموردين مرة وأنت متصل لتصبح متاحة دون اتصال.');
          return {debts,fresh};
        }
        const fresh=await flow.load();
        return {debts:await readDebts(fresh),fresh};
      }catch(error){return {error};}
    },({debts,fresh,error})=>{
      if(error){
        if(deviceError(error))throw error;
        app.querySelector('[data-debt-loading]')?.remove();
        app.querySelector('[data-debt-retry]')?.removeAttribute('hidden');
        showError(friendly(error));return;
      }
      state=fresh;debtData=debts;
      if(kind==='suppliers'&&personId&&!state.pending)debtsPage(kind,personId);else render();
      window.scrollTo(0,ledgerPositions[kind]);
      if(kind==='customers'&&personId&&page==='customers')openCustomerLedger(personId);
    });
  }
  function debtsPage(kind,personId){
    if(!debtData){
      const supplier=kind==='suppliers';
      frame(`<div class="op-two"><button class="primary" disabled>${supplier?'الحسابات العالقة':'ديون عالقة'}</button><button class="outline" disabled>أرشيف السداد</button></div><div class="op-search debt-search">${icon('search')}<input aria-label="بحث بالاسم أو رقم الجوال" placeholder="بحث بالاسم أو رقم الجوال" disabled></div><section data-debt-loading>${listSkeleton('جارٍ تحميل الحسابات')}</section><button type="button" class="outline" data-debt-retry hidden>إعادة المحاولة</button>`);
      on('[data-debt-retry]',()=>openDebts(kind));return;
    }
    if(kind==='suppliers'){
      frame('<section class="owner-suppliers debt-directory-stack" data-owner-suppliers></section>','<button class="outline" data-new>+ إضافة مورد</button>');
      renderOwnerSuppliers({container:app.querySelector('[data-owner-suppliers]'),api,projectId:project.id,snapshot:debtData,view:supplierView,isCurrent:()=>alive()&&page==='suppliers'&&!busy,offline:localMode(),initialSupplierId:personId,
        purchaseAttachments:{storage:window.sessionStorage,ownerPathDevice},pendingMarkup:id=>debtPendingMarkup('suppliers',id),onPay:Number(state.supplier_payment_bridge)===1?paySupplier:undefined,readHistory:id=>offline.details(state,'supplier').find(row=>row.id===id)?.data,saveHistory:saveDetail('supplier'),canInvoiceAdjust:canAdjustInvoice,
        supplierRefund:{storage:window.sessionStorage,ownerPathDevice,beforeWrite:async()=>{
          requireOnlineWrite();
          const fresh=await guardedLoad();
          if(fresh.pending)throw Error('تحقق من نتيجة الطلب السابق قبل استرداد الرصيد.');
        },onSaved:(id,recorded)=>{
          if(recorded)say('تم تسجيل الاسترداد وإضافته إلى الحساب');
          openDebts('suppliers',id);
        }},
        onCostDiscount:Number(state.supplier_adjustment_bridge)===1&&(!localMode()||Number(state.offline_supplier_discounts_bridge)===1)?supplierCostDiscount:undefined,
        onInvoiceAdjust:localMode()?adjustSupplierInvoice:Number(state.supplier_invoice_adjustments_bridge)===1?adjustSupplierInvoice:undefined});
      on('[data-new]',()=>newContact('supplier',()=>openDebts('suppliers')));return;
    }
    frame(`<div class="op-two"><button type="button" class="outline" data-customer-tab="active">ديون عالقة</button><button type="button" class="outline" data-customer-tab="archive">أرشيف السداد</button></div><div class="op-search debt-search">${icon('search')}<input type="search" data-customer-search aria-label="بحث بالاسم أو رقم الجوال" placeholder="بحث بالاسم أو رقم الجوال"></div><section class="debt-directory-summary" data-customer-summary></section><div class="debt-directory-stack" data-customer-rows aria-live="polite"></div><button type="button" class="outline" data-customer-more>تحميل المزيد</button>`,
      '<button type="button" class="outline" data-new>+ إضافة زبون</button>');
    const rows=app.querySelector('[data-customer-rows]'),search=app.querySelector('[data-customer-search]'),more=app.querySelector('[data-customer-more]');
    search.value=customerView.query;
    const draw=()=>{
      const data=debtDirectory(debtData,'customers',customerView);
      const summary=app.querySelector('[data-customer-summary]');
      summary.hidden=data.archived;
      summary.innerHTML=`<div class="op-card"><small>إجمالي ديون الزبائن</small><b class="debt-balance">${m(data.total)}</b></div><div class="op-card"><small>عدد المدينين</small><b>${data.count}</b></div>`;
      rows.innerHTML=data.rows.map(row=>`<article class="op-card debt-directory-card"><button type="button" class="debt-directory-open" data-customer-ledger="${e(row.id)}"><span><b>${e(row.name)}</b>${row.phone&&!row.phone.startsWith('manual-')?`<small class="muted"><bdi>${e(row.phone)}</bdi></small>`:''}</span><strong class="${data.archived?'debt-settled':'debt-balance'}">${data.archived?'مسدد بالكامل':m(row.debt)}</strong>${icon('back')}</button></article>`).join('')||`<p class="muted">${e(data.empty)}</p>`;
      more.hidden=!data.remaining;
      app.querySelectorAll('[data-customer-tab]').forEach(button=>{
        const active=(button.dataset.customerTab==='archive')===customerView.archived;
        button.classList.toggle('primary',active);button.setAttribute('aria-pressed',String(active));
      });
    };
    try{draw();}catch(error){showError(friendly(error));more.hidden=true;return;}
    search.oninput=()=>{customerView.query=search.value;customerView.limit=20;draw();};
    on('[data-customer-tab]',button=>{customerView.archived=button.dataset.customerTab==='archive';customerView.limit=20;draw();});
    on('[data-customer-more]',()=>{customerView.limit+=20;draw();});
    on('[data-new]',()=>newContact('customer',()=>openDebts(kind)));
    rows.onclick=event=>{
      const button=event.target.closest('[data-customer-ledger]');
      if(!busy&&button)openCustomerLedger(button.dataset.customerLedger);
    };
  }
  function openCustomerLedger(id){
    const person=normalizeDebtSnapshot(debtData,'customers').rows.find(row=>String(row.id)===String(id));
    if(!person)return;
    const correction=Number(state.debt_action_bridge)===1&&(!localMode()||Number(state.offline_corrections_bridge)===1);
    const saveLedger=saveDetail('customer');
    const cachedLedger=localMode()?offline.details(state,'customer').find(row=>row.id===person.id)?.data:undefined;
    openOwnerCustomerLedger({api,projectId:project.id,container:app,person,sheet,isCurrent:()=>alive()&&page==='customers'&&!busy,
      offline:localMode(),cachedLedger,saveLedger:ledger=>saveLedger(person.id,ledger),pendingMarkup:debtPendingMarkup('customers',person.id),
      onCollect:Number(state.collection_bridge)===1&&!offline.pendingDebt('customers',person.id).length?collect:undefined,
      onWriteoff:correction?customerCorrection:undefined,onTransfer:correction?customerCorrection:undefined,
      onReturn:Number(state.return_bridge)===1&&(!localMode()||Number(state.offline_corrections_bridge)===1)?saleReturn:undefined,
      onDebtSale:row=>{if(cart().length)flow.holdSale();flow.draft('payment',{as_debt:true,customer_id:row.id});go('sale');}});
  }
  function collect(person){
    openOwnerCustomerCollection({person,accounts:accounts().filter(account=>account.active!==false),defaultAccountId:defaultAccount()?.id,sheet,sheetError,
      onBack:()=>openCustomerLedger(person.id),
      onSubmit:values=>submitDebtPayment('collect_customer','collection_bridge',values,()=>openDebts('customers',person.id),receipt=>{
        if(receipt.remaining_debt==null||receipt.amount==null)return 'تم تسجيل الدفعة';
        return Number(receipt.remaining_debt)<=.009?'تم تسديد الدين بالكامل':`تم تسجيل دفعة ${m(receipt.amount)}، المتبقي ${m(receipt.remaining_debt)}`;
      })});
  }
  function customerCorrection(person,sale){
    const targets=sale?normalizeDebtSnapshot(debtData,'customers').rows.filter(row=>row.id!==person.id&&row.active!==false):[];
    openOwnerDebtCorrection({person,sale,targets,sheet,sheetError,
      onBack:()=>openCustomerLedger(person.id),
      onSubmit:values=>localMode()?submitCorrection('debt_action',values,sale,()=>openDebts('customers',person.id)):operating('debt_action','debt_action_bridge',values,()=>openDebts('customers',person.id))});
  }
  function paySupplier(row){
    if(offline.pendingDebt('suppliers',row.id).length)return say('في دفعة محفوظة لهذا المورد. زامنها قبل تسجيل دفعة ثانية.');
    const openPayment=person=>openOwnerSupplierPayment({person,accounts:accounts().filter(account=>account.active!==false),projectId:project.id,sheet,sheetError,isCurrent:()=>alive()&&page==='suppliers',
      onBack:()=>{closeSheet();openDebts('suppliers',row.id);},
      onSubmit:values=>submitDebtPayment('supplier_payment','supplier_payment_bridge',values,()=>openDebts('suppliers',row.id),receipt=>{
        if(receipt.remaining_debt==null||receipt.amount==null)return 'تم تسجيل دفعة المورد';
        return Number(receipt.remaining_debt)<=.009?'تم تسديد دين المورد بالكامل':`تم تسجيل دفعة ${m(receipt.amount)}، المتبقي ${m(receipt.remaining_debt)}`;
      })});
    run(async()=>{
      if(!localMode()){state=await flow.load();debtData=await readDebts(state);}
      const person=normalizeDebtSnapshot(debtData,'suppliers').rows.find(person=>person.id===row.id);
      if(!person)throw Error('المورد غير متاح الآن');
      return person;
    },openPayment);
  }
  function newContact(kind,created,{onBack=closeSheet,onSaved}={}){
    const customer=kind==='customer';
    sheet(customer?'زبون جديد':'مورد جديد',`${field('name','الاسم','')}${field('phone','رقم الجوال','','','dir="ltr" inputmode="tel" placeholder="05xxxxxxxx"')}`,
      [['حفظ',d=>{const id=crypto.randomUUID(),value={id,name:d.querySelector('[name=name]').value,phone:d.querySelector('[name=phone]').value};
        run(()=>{requireOnlineWrite();return customer?api.createCustomer(project.id,value):api.createSupplier(project.id,value);},async()=>{closeSheet();say('تم الحفظ');state=await flow.load();await created?.(id);if(onSaved)onSaved();else if(page==='sale'||page==='purchase')render();});}],['رجوع',onBack]]);
  }
  function splitPayment(subtotal,onSaved){
    const pay=flow.draft('payment'),draft=pay.split_draft||pay;
    const old=new Map((draft.payments||[]).map(x=>[x.account_id,x.amount]));
    const payable=accounts().filter(account=>account.active!==false);
    let total;try{total=ownerSaleTotal(subtotal,number(pay.discount||'0',2,'1000000000000'));}catch(error){return showError(error.message);}
    const dialog=sheet('تفاصيل الدفع',`<p class="muted">مجموع المبيعة ${m(total)}. اكتب المبلغ المدفوع من كل حساب، واختر الزبون إذا بقي دين.</p>
      ${payable.map(a=>field(`src-${a.id}`,a.name,old.get(a.id)??'',currencySymbol(currency()))).join('')}
      <label class="op-field">الزبون (للباقي)<select name="customer">${options(customers().filter(row=>row.active!==false),draft.customer_id,'بدون — الدفع كامل')}</select></label>
      ${!localMode()&&!offline.hasPending()?'<button type="button" class="outline" data-split-new-customer>+ إضافة زبون</button>':''}
      <div class="op-card" aria-live="polite"><div class="op-row"><span>المدفوع الآن</span><b data-split-paid></b></div>
      <div class="op-row"><span>المتبقي على الزبون</span><b data-split-debt></b></div><p class="muted" data-split-hint></p></div>`,
      [['حفظ طريقة الدفع',d=>{
        try{
          const {payments,customer_id}=readSplit(),sources=parseSplit(payments);
          ownerSalePayment(total,sources,customer_id,payable);
          const next={...flow.draft('payment'),payments:sources,customer_id,composed:true,as_debt:false};
          delete next.split_draft;flow.draft('payment',next);onSaved();
        }catch(error){sheetError(d,error.message==='INVALID_NUMBER'?'راجع مبالغ الدفع':error.message);}
      }],['رجوع',onSaved]]);
    const readSplit=()=>({
      payments:payable.map(account=>({account_id:account.id,amount:dialog.querySelector(`[name="src-${CSS.escape(account.id)}"]`).value})),
      customer_id:dialog.querySelector('[name=customer]').value
    });
    const parseSplit=rows=>rows.flatMap(row=>{
      if(!row.amount.trim())return [];
      const amount=number(row.amount,2,'1000000000000');
      return Number(amount)>0?[{account_id:row.account_id,amount}]:[];
    });
    const paint=split=>{
      const paid=dialog.querySelector('[data-split-paid]'),debt=dialog.querySelector('[data-split-debt]'),hint=dialog.querySelector('[data-split-hint]');
      try{
        const result=ownerSalePayment(total,parseSplit(split.payments),split.customer_id,payable,{requireCustomer:false});
        paid.textContent=m(result.paid);debt.textContent=m(result.debt);
        hint.textContent=result.debt>0&&!split.customer_id?'اختر الزبون لتسجيل المبلغ المتبقي عليه.':'';
      }catch(error){
        paid.textContent=debt.textContent='—';
        hint.textContent=error.message==='INVALID_NUMBER'?'راجع مبالغ الدفع':error.message;
      }
    };
    dialog.querySelector('.op-sheet-body').addEventListener('input',()=>{
      const split=readSplit();
      flow.draft('payment',{...flow.draft('payment'),split_draft:split});paint(split);
    });
    const reopen=()=>splitPayment(subtotal,onSaved);
    dialog.querySelector('[data-split-new-customer]')?.addEventListener('click',()=>{
      const split=readSplit();flow.draft('payment',{...flow.draft('payment'),split_draft:split});
      newContact('customer',id=>flow.draft('payment',{...flow.draft('payment'),split_draft:{...split,customer_id:id}}),{onBack:reopen,onSaved:reopen});
    });
    paint(readSplit());
  }
  function saleReturn(saleId,customerId){
    const saveSale=saveDetail('sale');
    const origin=page;
    const done=()=>customerId?openDebts('customers',customerId):reload(origin==='cashier'?'cashier':'history');
    run(async()=>{
      if(!localMode()){
        const sale=await api.sale(project.id,saleId);
        if(sale?.id===saleId&&sale.project_id===project.id)saveSale(saleId,sale);
        return sale;
      }
      if(Number(state[correctionProtocols.sale_return.capability])!==1)throw Error('إرجاع المبيعة يحتاج اتصالًا بالخادم.');
      const sale=cachedSale(saleId,customerId);
      if(!sale)throw Error('افتح تفاصيل المبيعة مرة وأنت متصل قبل تسجيل المرتجع دون اتصال.');
      return sale;
    },sale=>{
      openOwnerSaleReturn({sale,projectId:project.id,saleId,accounts:accounts().filter(account=>account.active!==false),sheet,sheetError,onBack:customerId?()=>openCustomerLedger(customerId):undefined,
        onSubmit:values=>localMode()||offline.hasPending()
          ?submitCorrection('sale_return',values,sale,done,'حُفظ المرتجع بانتظار المزامنة. ستتحدث الأرصدة المؤكدة بعد المزامنة.')
          :operating('sale_return','return_bridge',values,done,receipt=>{
            const refund=receipt.refund_total,remaining=receipt.sale_total_after_return;
            return 'تم تسجيل المرتجع'+(refund==null?'':' بقيمة '+m(refund))+(remaining==null?'':' · قيمة المبيعة الآن '+m(remaining));
          })});
    });
  }
  function shareAgreement(exiting){
    const people=activePartners().filter(p=>p.id!==exiting);
    const queueShares=()=>!exiting&&offlineSharesSupported(state)&&(localMode()||offline.hasPending());
    if(!people.length||(exiting?!canReviewExit(exiting):!canMovePartners()&&!queueShares()))return showError('لا يمكن مراجعة الاتفاق أو إخراج آخر شريك.');
    const sole=!!exiting&&people.length===1;
    const savedShares=new Map((exiting?flow.exitDraft(exiting)?.shares??[]:[]).map(row=>[row.id,row.share]));
    const saveOnly=()=>!!exiting&&(localMode()||offline.hasPending());
    sheet(exiting?'نسب الباقين بعد خروج الشريك':'اتفاق نسب الربح',`<p class="muted">النسب الجديدة للعمليات القادمة.</p>${exiting?'<p class="muted small">تراجع استحقاق الخروج من الخادم قبل الاعتماد. تسجيل أي دفعة يتم لاحقًا من حساب الشريك السابق.</p>':''}${queueShares()?'<p class="op-warn small">يُحفظ الاتفاق بعد العمليات المعلّقة. يلزم مزامنته قبل تسجيل حركات جديدة.</p>':''}<div class="transaction-fields">${people.map(p=>`<section class="op-card">${sole?`<div class="op-row"><b>${e(p.name)}</b><bdi>100%</bdi></div>`:field(`share-${p.id}`,p.name,exiting?savedShares.get(p.id)??'':p.share,'%')}</section>`).join('')}</div>`,
      [[saveOnly()?'حفظ مسودة الخروج':queueShares()?'حفظ الاتفاق للمزامنة':'مراجعة',d=>{let shares;try{shares=people.map(p=>({id:p.id,share:sole?'100':number(d.querySelector(`[name="share-${CSS.escape(p.id)}"]`).value,4,'101')}));if(!setupTotalMatches(shares,'share','100'))throw new Error();}
        catch{return sheetError(d,'أكمل النسب لكل الشركاء الباقين، ومجموعها 100%');}
        if(queueShares()){
          try{offlineSharesIntent(state,shares);}catch(error){return sheetError(d,error.message);}
          return run(()=>offline.enqueue(state,OFFLINE_SHARES,{shares}),()=>{
            closeSheet();say('حُفظ اتفاق النسب بانتظار المزامنة.');go('profits');
          });
        }
        if(!exiting)return prepareFinance({shares},'shares');
        let values;
        try{values=flow.canSaveExitDraft(exiting)?flow.saveExitDraft(exiting,shares):partnerExitDraft(state,exiting,shares);}
        catch(error){return sheetError(d,error.message);}
        if(saveOnly()){
          closeSheet();say('حُفظت مسودة الخروج على هذا الجهاز.');go('profits');return;
        }
        run(async()=>{
          state=await guardedLoad();requireOnlineWrite();
          return flow.command('prepare_finance',{...partnerExitDraft(state,exiting,values.shares),kind:'exit'});
        },()=>{closeSheet();state=flow.snapshot();render();});}],['رجوع',closeSheet]]);
  }
  function exitPayment(partnerId){
    const exit=state.profit?.exit_balances?.find(row=>row.partner_id===partnerId);
    if(exit)partnerMovementForm(partnerId,'exit_payment',exit);
  }
  function reportsPage(){
    frame('<div data-reports></div>');
    const cachedReport=offline.details(state,'report',{allowStale:true}).find(row=>row.id==='confirmed')?.data;
    const save=saveDetail('report');
    renderReports({api,project,container:app.querySelector('[data-reports]'),state:reportState,
      headingActions:app.querySelector('[data-heading-actions]'),isCurrent:()=>alive()&&page==='reports',
      onAccounts:()=>reload('accounts'),pendingCount:offline.rows().length,onPending:showPendingOperations,
      offline:localMode(),cachedReport,saveReport:report=>save('confirmed',report)})
      .catch(error=>showError(friendly(error)));
  }

  function deviceRequestPending(){try{return devices.pending();}catch{return true;}}
  function deviceScreen(){
    const d=deviceInfo||{},mine=d.requested_device_id===device,seen=v=>{try{return new Date(v).toLocaleString('ar-PS-u-nu-latn',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Hebron'});}catch{return '';}};
    app.innerHTML=`<section class="op-app"><header class="op-head"><div class="op-id"><b>${e(project.name||'محلي')}</b></div></header><main class="op-body"><p class="op-error" data-error hidden></p>
      <h2>التحكم بالمحل على جهاز آخر</h2><p class="muted">اطلب التحكم لفتح حسابات ${e(project.name||'المحل')} وإجراء التعديلات. الجهاز الحالي <b>${e(d.active_device_name||'جهاز آخر')}</b>${d.last_seen_at?` · آخر ظهور ${e(seen(d.last_seen_at))}`:''}.</p>
      ${mine?'<div class="op-banner warn"><b>طلبك وصل للجهاز الحالي</b><small>افتح المحل على الجهاز الحالي واضغط «موافقة»، ثم اضغط «تحقق الآن» هنا.</small></div>':'<p>اطلب نقل التحكم لهذا الجهاز، ووافق عليه من الجهاز الحالي.</p>'}
      </main><footer class="op-foot">${deviceRequestPending()?'<button class="primary" data-request>التحقق من الطلب السابق</button>':mine?'<button class="primary" data-check>تحقق الآن</button>':'<button class="primary" data-request>طلب نقل التحكم لهذا الجهاز</button>'}
      <button class="outline" data-takeover>الجهاز القديم ضاع أو تعطّل</button><button class="ghost" data-exit>تسجيل الخروج</button></footer></section>`;
    const go=()=>run(guardedLoad,value=>{openOwnerHome(value);resumeOffline();});
    on('[data-check]',go);
    on('[data-request]',requestDevice);
    on('[data-takeover]',()=>{if(!confirm('أخذ التحكم ممكن فقط إذا ما ظهر الجهاز القديم آخر 24 ساعة. متابعة؟'))return;
      run(()=>deviceRpc('takeover_sharikx2_device_control_v1',{p_device_name:DEVICE_NAME}),()=>go()).catch(()=>{});});
    on('[data-exit]',()=>onExit());
    const node=app.querySelector('[data-error]');void node;
  }
  function approvalBanner(){return ownerDeviceBanner(deviceInfo);}
  function bindDeviceActions(){
    on('[data-refresh-device]',()=>run(devices.load,value=>{deviceInfo=value;if(!value.is_active&&page==='cashier')page='device';render();}));
    on('[data-reject-device]',()=>{const observed=structuredClone(deviceInfo),from=page;run(()=>devices.reject(observed,()=>alive()&&page===from),value=>{deviceInfo=value;render();say('تم رفض طلب نقل التحكم');});});
    on('[data-approve-device]',()=>{
      if(!confirm('نقل التحكم للجهاز الجديد؟ هذا المتصفح يتوقف عن تسجيل العمليات.'))return;
      const observed=structuredClone(deviceInfo),from=page;
      run(()=>devices.approve(observed,()=>alive()&&page===from),value=>{deviceInfo=value;page='device';render();say('تم نقل التحكم للجهاز الجديد');});
    });
  }
  function requestDevice(){const from=page;run(()=>devices.request(()=>alive()&&page===from),value=>{deviceInfo=value;if(value.is_active){run(guardedLoad,fresh=>{openOwnerHome(fresh);resumeOffline();});return;}render();say('تم تأكيد طلب نقل التحكم');});}
  // ---------- settings (Figma 54 main, 55 share, 56 device) — same rows as the Android OwnerSettingsView ----------
  let settingsFrom='cashier',shareFrom='settings',sharing=null,sharingRead=null,ownerAccess=null,ownerAccessRead=null;
  const ownerPathDevice=Object.freeze({projectId:project.id,mode:'owner',identityStorage:window.localStorage});
  const sharingLabel=()=>sharing==='error'?'تعذر التحقق':!sharing?'جارٍ التحقق…':sharing.share_pin?'مفعّلة':'غير مفعّلة';
  const accessLabel=()=>ownerAccess==='error'?'تعذر التحقق':!ownerAccess?'جارٍ التحقق…':ownerAccess.googleLinked?'مرتبطة':'غير مرتبطة';
  function readSharing(){
    sharingRead??=api.sharingProject(project.id).then(value=>{sharing=value;},()=>{sharing='error';})
      .finally(()=>{sharingRead=null;});
    return sharingRead;
  }
  function readOwnerAccess(){
    ownerAccessRead??=ownerRecoveryStatus(api,project.id).then(value=>{ownerAccess=value;},()=>{ownerAccess='error';})
      .finally(()=>{ownerAccessRead=null;});
    return ownerAccessRead;
  }
  const appOnly=()=>say('هذه الخدمة متاحة من تطبيق SharikX2 على الجوال.');
  function settingsShell(heading,body,footer='',backTo='settings'){
    app.innerHTML=`<section class="op-app owner-settings"><header class="op-head"><button class="op-icon" data-sback aria-label="رجوع">${icon('back')}</button><b class="op-title">${e(heading)}</b></header><main class="op-body"><p class="op-error" data-error hidden></p>${body}</main>${footer?`<footer class="op-foot">${footer}</footer>`:''}</section>`;
    app.querySelector('[data-sback]').onclick=()=>{if(backTo==='settings')go('settings');else reload(backTo);};
  }
  const srow=(id,title,helper,value,tone='',action=true)=>`<button class="op-srow" ${action?`data-s="${id}"`:'disabled'}><span><span class="${id==='delete'?'danger':''}">${e(title)}</span>${helper?`<small>${e(helper)}</small>`:''}</span>${value?`<em class="${tone}">${e(value)}</em>`:''}${action?`<i class="op-chev">${icon('back')}</i>`:''}</button>`;
  const sgroup=(title,rows)=>`${title?`<p class="op-sgroup-title">${e(title)}</p>`:'<div style="height:12px"></div>'}<div class="op-sgroup">${rows.join('')}</div>`;
  function openSettings(){if(busy)return say('انتظر حتى ينتهي الطلب الحالي');settingsFrom=page;ownerAccess=null;sharing=null;go('settings');}
  function settingsPage(){
    const controls=!!deviceInfo?.is_active,paid=hasActiveSubscription(project);
    settingsShell('الإعدادات',`<h2>${e(project.name||'محلك')}</h2><p class="muted small">${controls?'أنت صاحب المحل · هذا الجهاز يتحكم بالمحل':'أنت صاحب المحل · جهاز آخر يتحكم بالمحل الآن'}</p>
      <div data-appearance></div>
      ${sgroup('المحل',[srow('name','اسم المحل','',project.name||'','',false),srow('business','نوع النشاط','يغيّر اقتراحات التصنيف فقط · على هذا الجهاز',readBusinessType(project.id,browserPreferenceStorage())?.label||'غير محدد'),srow('currency','العملة','',({ILS:'شيكل ₪',USD:'دولار $',JOD:'دينار'}[project.currency]||project.currency||'شيكل ₪')),
        srow('accounts','حسابات الدفع','',''),srow('share','مشاركة المحل','الشركاء يشاهدون فقط',sharingLabel(),sharing?.share_pin?'ok':'muted'),srow('history','السجل','','')])}
      ${sgroup('الأمان',[srow('pin','رمز الدخول','','تغيير'),srow('google','حماية Google','تستعيد به محلك إذا فقدت جوالك',accessLabel(),'muted'),srow('recovery','رمز الاستعادة','','إدارة الرمز','muted'),
        srow('device','التحكم بالمحل','جهاز واحد فقط يمكنه التسجيل',controls?'هذا الجهاز':'جهاز آخر')])}
      ${sgroup('الاشتراك',[srow('plan','الخطة',paid?'مبيعات وشركاء بلا حدود':'الخطة المجانية · 600 مبيعة شهريًا وشريكان',paid?'الاشتراك الشهري':'مجانية',paid?'ok':'')])}
      ${sgroup('التطبيق',[srow('faq','الأسئلة الشائعة','',''),srow('support','الدعم الفني','',''),srow('privacy','سياسة الخصوصية','','')])}
      ${sgroup('',[srow('logout','تسجيل الخروج','',''),srow('delete','حذف المحل والحساب','يحذف كل البيانات نهائياً','')])}`,'',settingsFrom);
    if(theme?.controller)renderThemeSettings({container:app.querySelector('[data-appearance]'),controller:theme.controller,isCurrent:()=>alive()&&page==='settings'});
    const current=()=>alive()&&page==='settings';
    const updateStatus=(key,label,ready)=>{const status=app.querySelector(`[data-s="${key}"] em`);if(current()&&status){status.textContent=label();status.className=ready()?'ok':'muted';}};
    if(!sharing)void readSharing().then(()=>updateStatus('share',sharingLabel,()=>!!sharing?.share_pin));
    if(!ownerAccess)void readOwnerAccess().then(()=>updateStatus('google',accessLabel,()=>!!ownerAccess?.googleLinked));
    const actions={business:()=>openBusinessType({owner:app,projectId:project.id,isCurrent:()=>alive()&&page==='settings',onSaved:()=>{say('تم حفظ نوع النشاط على هذا الجهاز');settingsPage();}}),currency:()=>go('set_currency'),accounts:manageAccounts,share:()=>openShare('settings'),history:()=>reload('history'),
      pin:()=>openOwnerPassword({api,projectId:project.id,mode:'owner',owner:app,isCurrent:current,ownerPathDevice}),google:()=>go('set_google'),recovery:()=>go('set_recovery'),device:()=>run(devices.load,value=>{deviceInfo=value;go('set_device');}),
      plan:plans,faq:()=>go('set_faq'),support:()=>go('set_support'),privacy:()=>go('set_privacy'),
      logout:()=>{if(confirm('تسجيل الخروج من المحل على هذا المتصفح؟'))onExit();},delete:appOnly};
    app.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>actions[b.dataset.s]?.());
  }
  function openShare(from){shareFrom=from;sharing=null;go('set_share');}
  function sharePage(){
    const current=()=>alive()&&page==='set_share';
    const pin=sharing?.share_pin;
    const sees=[['✓','قيمة المحل وحسابات الشركاء'],['✓','المبيعات والتقارير والأرباح'],['✓','البضاعة والديون'],['✗','يسجّل أو يعدّل','التسجيل لصاحب المحل فقط']];
    const footer=pin?'<button class="primary" data-share-pin>مشاركة الدعوة</button><button class="outline" data-copy-pin>نسخ الرمز</button><button class="outline" data-change-pin>تغيير الرمز</button>'
      :sharing==='error'?'<button class="outline" data-retry-share>إعادة المحاولة</button>'
      :sharing?'<button class="primary" data-enable>تفعيل المشاركة</button>':'';
    settingsShell('مشاركة المحل',`<h2>رمز المشاركة</h2><p class="muted">شاركه مع شركائك. يدخلون به من «عندي رمز مشاركة» في شاشة البداية.</p>
      <div class="op-card op-code"><b dir="ltr">${pin?e(pin.split('').join('  ')):'— — — —'}</b><small class="muted" role="status">${pin?'رمز من 4 أرقام':sharingLabel()}</small></div>
      <div class="op-card"><b>ماذا يرى الشريك</b>${sees.map(([mark,label,help])=>`<div class="op-row"><span>${e(label)}${help?`<br><small class="muted">${e(help)}</small>`:''}</span><b class="${mark==='✓'?'ok':'danger'}">${mark}</b></div>`).join('')}</div>
      <div class="op-card"><b>متاحة في الخطتين</b><small class="muted">تغيير الرمز يمنع استخدام الرمز القديم للدخول الجديد. يظل الشركاء الحاليون قادرين على المشاهدة.</small></div>`,footer,shareFrom);
    const view=app.firstElementChild;
    if(!sharing)void readSharing().then(()=>{if(current()&&view.isConnected)sharePage();});
    const edit=()=>{
      let changed=false;
      try{
        openProjectSharing({api,project:{...project,...sharing},mode:'owner',ownerPathDevice,isCurrent:()=>current()&&view.isConnected,
          onSaved:value=>{sharing=value;changed=true;},onClose:()=>{if(changed&&current()&&view.isConnected)sharePage();}});
      }catch(error){showError(friendly(error));}
    };
    const share=async invite=>{
      try{
        const text=invite?projectShareText(sharing,pin,window.location):pin;
        if(invite&&typeof navigator.share==='function')await navigator.share({text});
        else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);if(current())say(invite?'تم نسخ الدعوة':'تم نسخ الرمز');}
        else if(current())say('النسخ غير متاح في هذا المتصفح.');
      }catch(error){if(current()&&error.name!=='AbortError')say('تعذرت مشاركة الرمز.');}
    };
    on('[data-share-pin]',()=>share(true));
    on('[data-copy-pin]',()=>share(false));
    on('[data-change-pin], [data-enable]',edit);
    on('[data-retry-share]',()=>{sharing=null;sharePage();});
  }
  function protectionPage(){
    const target=page,recovery=target==='set_recovery',title=recovery?'رمز الاستعادة':'حماية Google';
    const description=recovery?'من تطبيق SharikX2، افتح الإعدادات ثم الأمان لإصدار رمز الاستعادة. احتفظ به لاستخدامه من شاشة الدخول عند فقدان الجوال أو نسيان رمز الدخول.'
      :'يمكنك ربط Google من قسم الأمان في تطبيق SharikX2. يساعدك الحساب المرتبط في استعادة المحل على جوال آخر.';
    const footer=ownerAccess==='error'?'<button class="outline" data-retry-access>إعادة التحقق</button>'
      :recovery?'<button class="outline" data-check-google>عرض حالة حماية Google</button>':'';
    settingsShell(title,`<div class="op-card"><b>حالة حماية Google</b><small class="muted" role="status">${accessLabel()}</small></div><div class="op-card"><p>${description}</p></div>`,footer);
    const view=app.firstElementChild;
    if(!ownerAccess)void readOwnerAccess().then(()=>{if(alive()&&page===target&&view.isConnected)protectionPage();});
    on('[data-retry-access]',()=>{ownerAccess=null;protectionPage();});
    on('[data-check-google]',()=>go('set_google'));
  }
  function devicePage(){
    const controls=!!deviceInfo?.is_active,mine=deviceInfo?.requested_device_id===device;
    let pending=null;try{pending=devices.count();}catch{}
    settingsShell('التحكم بالمحل',ownerDeviceDetails(deviceInfo,device,pending),
      `${!controls&&deviceRequestPending()?'<button type="button" class="primary" data-request>التحقق من الطلب السابق</button>':!controls&&!mine?'<button type="button" class="primary" data-request>طلب التحكم بهذا الجهاز</button>':''}<button type="button" class="outline" data-refresh-device>تحديث الحالة</button>`);
    on('[data-request]',requestDevice);bindDeviceActions();
  }
  function currencyPage(){
    settingsShell('العملة','<div data-box></div>');
    renderCurrencySettings({api,container:app.querySelector('[data-box]'),project,mode:'owner',isCurrent:()=>alive()&&page==='set_currency',
      onSaved:value=>{const next=typeof value==='string'?value:value?.currency;if(next){project.currency=next;setCurrency(next);}say('تم حفظ العملة');go('settings');}});
  }
  function faqPage(){settingsShell('الأسئلة الشائعة','<div data-box></div>');renderFaq({container:app.querySelector('[data-box]'),isCurrent:()=>alive()&&page==='set_faq',onBack:()=>go('settings')});}
  function privacyPage(){settingsShell('سياسة الخصوصية',`<p class="muted small">${e(PRIVACY_UPDATED)}</p>${PRIVACY_SECTIONS.map(x=>`<div class="op-card"><b>${e(x.title)}</b><p>${e(x.body)}</p></div>`).join('')}`);}
  function supportPage(){
    const types=['مشكلة حسابية','اقتراح','الحساب وكلمة المرور','أخرى'];
    settingsShell('تواصل معنا',`${field('phone','رقم جوال التواصل',project.owner_phone||'','','dir="ltr" inputmode="tel" placeholder="مثال: 0591234567"')}
      <label class="op-field">نوع المشكلة<select name="type">${types.map(t=>`<option>${t}</option>`).join('')}</select></label>
      <label class="op-field">وصف المشكلة<textarea name="message" rows="5" placeholder="اكتب المشكلة بالتفصيل"></textarea></label>`,'<button class="primary" data-send>إرسال الطلب</button>');
    app.querySelector('[data-send]').onclick=()=>{const v=n=>app.querySelector(`[name=${n}]`).value.trim();const phone=v('phone').replace(/[^0-9]/g,'');
      if(!/^[0-9]{9,15}$/.test(phone))return showError('اكتب رقم جوال صحيح');if(v('message').length<3)return showError('اكتب وصف المشكلة');
      run(()=>api.request('/rest/v1/sharikx2_support_requests',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({contact_phone:phone,issue_type:v('type'),message:v('message'),status:'new'})}).catch(error=>{if(error?.status===201||error?.status===204)return null;throw error;}),
        ()=>{say('تم إرسال طلب المساعدة');go('settings');});};
  }
  function render(){
    if(!alive())return;
    const settings={settings:settingsPage,set_share:sharePage,set_google:protectionPage,set_recovery:protectionPage,set_device:devicePage,set_currency:currencyPage,set_faq:faqPage,set_privacy:privacyPage,set_support:supportPage}[page];
    if(settings)return settings();
    if(page==='device')return deviceScreen();
    if(page==='money')return money();
    if(page==='goods')return goods();
    if(!state)return frame('<p>تعذر تحميل بيانات المحل</p>','<button class="primary" data-retry>إعادة المحاولة</button>'),on('[data-retry]',()=>reload(page));
    if(state.pending)return pending();
    if(page==='inventory')return dailyInventory();
    ({setup:setupHome,debts,partners:()=>partners(false),capital:()=>partners(true),retained,review,sale,purchase,profits:()=>profits(null),statement:()=>profits(selectedPartner),accounts:accountsPage,history,customers:()=>debtsPage('customers'),suppliers:()=>debtsPage('suppliers'),reports:reportsPage,plans:plansPage,my_subscription:mySubscriptionPage,partner_entry:partnerEntryPage}[page]||cashier)();
  }
  function openOwnerHome(value){state=value;page=state.opening_locked===false?'setup':'cashier';render();}
  app.innerHTML='<section class="op-app"><p class="op-lead">جارٍ تحميل بيانات المحل…</p></section>';
  function connectionLost(){
    if(alive()&&!busy&&syncPages()&&!app.querySelector('dialog[open]'))render();
  }
  function connectionRestored(){
    if(alive()&&!busy&&page==='money'&&!moneyState?.pending?.preview&&(moneyFlow.hasPending()||!moneyState)){
      openMoney(returnTo);return;
    }
    resumeOffline();
  }
  window.addEventListener('online',connectionRestored);
  window.addEventListener('pageshow',resumeOffline);
  window.addEventListener('focus',resumeOffline);
  window.addEventListener('offline',connectionLost);
  document.addEventListener('visibilitychange',resumeOffline);
  run(localMode()?flow.offlineCached:guardedLoad,value=>{
    if(initialPage==='money'&&value.opening_locked===false&&!value.pending){state=value;openMoney('setup');return;}
    openOwnerHome(value);resumeOffline();
  });
  return ()=>{
    closed=true;clearTimeout(saleConfirmationTimer);closeSheet();loading(false);
    window.removeEventListener('online',connectionRestored);
    window.removeEventListener('pageshow',resumeOffline);
    window.removeEventListener('focus',resumeOffline);
    window.removeEventListener('offline',connectionLost);
    document.removeEventListener('visibilitychange',resumeOffline);
  };
}
