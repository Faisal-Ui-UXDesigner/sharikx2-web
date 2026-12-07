import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {startPreviewServer} from '../scripts/preview-server.mjs';
import {ownerState} from './owner-approval-fixture.mjs';

const {chromium,webkit}=createRequire(import.meta.url)('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const preview=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
try{
 for(const engine of (process.env.SHARIK_TEST_ENGINE?[process.env.SHARIK_TEST_ENGINE]:['edge','webkit'])){
  const browser=await(engine==='edge'?chromium.launch({headless:true,channel:'msedge'}):webkit.launch({headless:true}));
  try{
   const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
   const errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',route=>new URL(route.request().url()).origin===preview.origin?route.continue():route.abort());
   await page.goto(preview.origin+'/styles.css');
   await page.setContent('<html lang="ar" dir="rtl"><head><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/native-layout.css"><link rel="stylesheet" href="/owner-path.css"><link rel="stylesheet" href="/shared-chrome.css"></head><body><main id="app"></main></body></html>');
   await page.evaluate(async state=>{
    const {mountOwnerPath}=await import('/owner-path-ui.js');
    const {createThemeController}=await import('/theme.js');
    window.theme=createThemeController({document});
    window.calls=[];window.holdDebts=false;window.failPreferences=false;window.debt=4;window.transferred=false;window.collections=[];window.debtActions=[];
    state.collection_bridge=1;state.debt_action_bridge=1;
    const products=[
     {id:'p',name:'شاي',barcode:'001',category:'مشروبات',base_unit:'علبة',quantity_pieces:'54',default_sale_price:'18',weighted_unit_cost:'10'},
     {id:'q',name:'فلفل أسمر',barcode:'002',category:'بهارات',base_unit:'كغم',quantity_pieces:'3.75',default_sale_price:'40',weighted_unit_cost:'18'}
    ];
    state.stock.products=products.map(product=>({product,purchased:true,source_token:'source-'+product.id}));
    state.money={accounts:[{id:'cash',name:'كاش',type:'cash',opening_balance:'100',movement_net:'0'}]};
    window.source=state;
    window.api={config:{url:'https://fixture.invalid'},generation:1,deviceEpoch:1,
     request:async()=>[],
     allRows:async(table,id,select,filters)=>{
      if(id!==source.project_id)throw Error('Foreign project');
      if(table==='sales'&&filters?.customer_id==='eq.c'&&!transferred)return [{id:'sale',sale_number:7,total:2,debt_amount:2,paid_amount:0,status:'debt',created_at:'2026-12-06T09:00:00Z',items:[]}];
      if(table==='customer_payments'&&filters?.customer_id==='eq.c')return structuredClone(collections);
      if(table==='debt_actions'&&filters?.or?.includes('from_customer_id.eq.c'))return structuredClone(debtActions);
      if(table==='products')return structuredClone(products.filter(row=>
       (!filters?.id||`eq.${row.id}`===filters.id)&&(!filters?.barcode||`eq.${row.barcode}`===filters.barcode)));
      return [];
     },
     productPurchaseHistory:async()=>[],
     updateProduct:async(id,changes,scope)=>{
      if(scope.projectId!==source.project_id||scope.activeOnly!==true)throw Error('Wrong product scope');
      if(window.failMetadataOnce){window.failMetadataOnce=false;throw Error('تعذر حفظ بيانات الصنف');}
      const product=products.find(row=>row.id===id);
      if(!product)throw Error('Missing product');
      Object.assign(product,changes);return structuredClone(product);
     },
     rpc:async(name,p)=>{
      calls.push({name,p:structuredClone(p)});
      if(name==='claim_sharikx2_device_control_v1')return {is_active:true};
      if(name==='sharikx2_opening_stock_v1'){
       const {p_action,p_payload}=p;
       if(p_action==='state')return {project_id:source.project_id,accounting_version:2,opening_locked:true,correction_supported:true,revision:1,products:structuredClone(source.stock.products),correction_partners:[{id:'partner',name:'فيصل',capital:'100'}]};
       if(p_action==='status')return {status:'not_found'};
       if(p_action==='prepare_correction'){
        window.stockPreview={...p_payload,project_id:source.project_id,accounting_version:2,kind:'opening_stock_correction',status:'prepared',review_token:'a'.repeat(64),name:'شاي',unit:'علبة',registered_quantity:'54',old_unit_cost:'10',value_delta:'-10',partners_after:[{name:'فيصل',capital:'90'}]};
        return structuredClone(stockPreview);
       }
       if(p_action==='commit_correction'){
        if(p_payload.request_id!==stockPreview.request_id||p_payload.review_token!==stockPreview.review_token)throw Error('Correction review changed');
        products.find(row=>row.id==='p').quantity_pieces=stockPreview.quantity;
        return {...stockPreview,status:'confirmed'};
       }
      }
      if(name==='sharikx2_owner_path_v1'&&p.p_action==='state')return structuredClone(source);
      if(name==='sharikx2_owner_path_v1'&&p.p_action==='product_create'){
       const {id,name,unit,sale_price,barcode}=p.p_payload.values;
       const product={id,project_id:source.project_id,name,barcode,base_unit:unit,purchase_unit:unit,default_sale_price:sale_price,quantity_pieces:'0',weighted_unit_cost:'0',active:true};
       products.push(product);source.stock.products.push({product,source_token:'source-'+id});
       return {...source,revision:++source.revision,status:'confirmed',request_id:p.p_payload.request_id,action:p.p_action};
      }
      if(name==='get_sharikx2_inventory_preferences_v2'){
       if(failPreferences)throw Error('Preferences unavailable');
       return {project_id:source.project_id,revision:3,settings:{custom:[],hidden:[],names:[{key:'مشروبات',name:'المشروبات'}]}};
      }
      if(name==='get_sharikx2_debt_balances_v2'){
       if(holdDebts)await new Promise(resolve=>window.releaseDebts=resolve);
       return {customer_debt:debt+(transferred?2:0),supplier_debt:0,customers:[{id:'c',name:'زبون',phone:'0591234567',calculated_debt:debt},{id:'target',name:'الزبون الثاني',calculated_debt:transferred?2:0}],suppliers:[]};
      }
      if(name==='sharikx2_owner_path_v1'&&['collect_customer','debt_action'].includes(p.p_action)){
       const {values,request_id}=p.p_payload;
       debt-=Number(values.amount);
       if(p.p_action==='collect_customer')collections.push({id:'collection-'+collections.length,customer_id:'c',amount:values.amount,note:values.note,created_at:'2026-12-06T10:00:00Z'});
       else{
        if(values.kind==='transfer')transferred=true;
        debtActions.push({id:'action-'+debtActions.length,from_customer_id:'c',sale_id:values.sale_id,kind:values.kind,to_customer_id:values.target_id,to_name:'الزبون الثاني',amount:values.amount,reason:values.reason,created_at:'2026-12-06T11:00:00Z'});
       }
       return {...source,revision:++source.revision,status:'confirmed',request_id,action:p.p_action};
      }
      throw Error('Unexpected RPC '+name);
     }};
    mountOwnerPath({app:document.querySelector('#app'),api,project:{id:source.project_id,name:'بقالة فيصل',owner_phone:'0595555555',currency:'ILS'},notice:()=>{}});
   },ownerState());
   await page.locator('[data-go=sale]').waitFor();
   assert.equal(await page.locator('.cashier-heading').count(),1);
   assert.equal(await page.locator('.subscription-cta').evaluate(node=>getComputedStyle(node).fontSize),'12px');
   assert.equal(await page.locator('.cashier-plan [data-plans]').isVisible(),true);
   assert.equal(await page.locator('.cashier-plan [data-owner-subscribe]').isVisible(),true);
   assert.equal(await page.locator('[data-nav=cashier] .nav-icon').evaluate(node=>getComputedStyle(node).clipPath),'none');
   assert.equal(await page.locator('[data-nav=cashier]').evaluate(node=>getComputedStyle(node).borderRadius),'50%');
   assert.equal(await page.locator('.op-tiles button').count(),4);
   await page.locator('[data-nav=goods]').click();
   await page.locator('.inventory-product-table').waitFor();
   await page.locator('[data-inventory-row=p] td').first().click();
   await page.locator('[data-correct-product]').click();
   const correction=page.locator('.op-sheet');
   await correction.locator('[name=quantity]').fill('53');
   await correction.locator('[name=reason]').fill('تصحيح العد الأول');
   await correction.locator('[data-remainder]').click();
   await correction.locator('[data-correction-agreed]').check();
   await correction.locator('[data-sheet-action="0"]').click();
   await page.locator('[data-correction-commit]').waitFor();
   assert.match(await page.locator('.op-body').innerText(),/تصحيح العد الأول/);
   assert.equal(await page.evaluate(()=>calls.filter(call=>call.p?.p_action==='commit_correction').length),0);
   await page.locator('[data-correction-commit]').click();
   await page.locator('.inventory-product-table').waitFor();
   assert.match(await page.locator('[data-inventory-row=p]').innerText(),/53/);
   assert.equal(await page.locator('[data-inventory-tab]').count(),0);
   assert.equal(await page.locator('.op-plan,.cashier-heading').count(),0);
   assert.equal(await page.locator('.primary-page-title').innerText(),'البضاعة الحالية');
   assert.equal(await page.locator('[data-heading-actions] button').count(),2);
   assert.equal(await page.locator('.inventory-product-table tbody tr').count(),2);
   await page.locator('[data-inventory-search]').fill('002');
   assert.equal(await page.locator('.inventory-product-table tbody tr').count(),1);
   await page.locator('[data-inventory-search]').fill('');
   await page.locator('[data-inventory-add]').click();
   await page.locator('[data-entry=manual]').click();
   assert.equal(await page.locator('.owner-inventory-editor [name=name]').count(),1);
   await page.keyboard.press('Escape');
   await page.locator('[data-heading-actions] [data-category-settings]').click();
   await page.locator('[data-category-row]').first().waitFor();
   await page.locator('[data-category-settings] [data-close]').click();
   await page.locator('[data-inventory-add]').click();
   await page.locator('[data-entry=scan]').click();
   await page.locator('[data-manual-barcode]').fill('003');
   await page.locator('[data-barcode-scanner] [data-manual]').click();
   const editor=page.locator('.owner-inventory-editor');
   assert.equal(await editor.locator('[name=barcode]').getAttribute('readonly'),'');
   await editor.locator('[name=name]').fill('عصير جديد');
   await editor.locator('[data-choose-category]').click();
   await editor.locator('[data-choice-position]').filter({hasText:'المشروبات'}).click();
   await editor.locator('[data-purchase-calculator=price]').click();
   await page.locator('.purchase-calculator [name=expression]').fill('10÷4');
   await page.locator('.purchase-calculator [type=submit]').click();
   assert.equal(await editor.locator('[name=salePrice]').inputValue(),'2.5');
   await editor.locator('[name=lowStock]').fill('٠٫٥');
   await editor.locator('[name=notes]').fill('عبوة صغيرة');
   await page.evaluate(()=>{window.failMetadataOnce=true;});
   await editor.locator('form > .inventory-editor-actions [type=submit]').click();
   await page.locator('[data-resume-inventory-product]').click();
   await page.getByText('تمت إضافة الصنف',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>calls.filter(call=>call.p?.p_action==='product_create').length),1);
   const [created]=await page.evaluate(()=>source.stock.products.filter(row=>row.product.barcode==='003').map(row=>row.product));
   assert.equal(created.quantity_pieces,'0');assert.equal(created.category,'مشروبات');assert.equal(created.low_stock_level,.5);assert.equal(created.notes,'عبوة صغيرة');
   await page.getByRole('button',{name:'تسجيل عملية شراء',exact:true}).click();
   await page.locator('[data-owner-entry]').waitFor();
   assert.match(await page.locator('[data-choose-owner-product]').innerText(),/عصير جديد/);
   await page.locator('[data-purchase-exit]').click();
   await page.locator('[data-nav=cashier]').click();
   await page.locator('[data-go=sale]').click();
   await page.locator('[data-owner-sale-picker]').click();
   await page.locator('[data-pick-row=p] [data-step="1"]').click();
   await page.locator('[data-pick-row=q] [data-step="1"]').click();
   await page.locator('[data-picker-category="بهارات"]').click();
   assert.equal(await page.locator('[data-pick-row]:visible').count(),1);
   await page.locator('[data-sheet-action="1"]').click();
   assert.equal(await page.locator('.op-cart').count(),0);
   await page.locator('[data-owner-sale-picker]').click();
   await page.locator('[data-pick-row=p] [data-step="1"]').click();
   await page.locator('[data-pick-row=q] input').fill('0.125');
   await page.locator('[data-sheet-action="0"]').click();
   await page.locator('.op-cart').first().waitFor();
   assert.equal(await page.locator('.op-cart').count(),2);
   assert.match(await page.locator('[data-total]').innerText(),/23/);
   await page.locator('[data-sale-payment]').click();
   assert.equal(await page.locator('[name=discount]').isVisible(),true);
   await page.locator('[data-sheet-action="1"]').click();
   assert.equal(await page.locator('[name=discount]').isVisible(),false);
   assert.equal(await page.locator('.op-cart').count(),2);
   await page.locator('[data-back]').click();
   assert.match(await page.locator('[data-go=sale]').innerText(),/متابعة المبيعة الحالية/);
   await page.locator('[data-expense]').click();
   await page.locator('.op-sheet [name=description]').fill('أجرة النقل');
   await page.locator('.op-sheet [name=amount]').fill('12.50');
   await page.locator('[data-sheet-action="0"]').click();
   assert.match(await page.locator('[data-expense-review]').innerText(),/أجرة النقل/);
   assert.equal(await page.evaluate(()=>calls.some(call=>call.p?.p_action==='expense')),false);
   await page.locator('[data-sheet-action="1"]').click();
   assert.equal(await page.locator('.op-sheet [name=amount]').inputValue(),'12.50');
   await page.locator('[data-sheet-action="1"]').click();
   await page.evaluate(()=>holdDebts=true);
   await page.locator('[data-debts=customers]').click();
   await page.locator('.list-loading-card').first().waitFor();
   assert.equal(await page.locator('.list-loading-card').count(),5);
   assert.notEqual(await page.locator('.list-loading-card i').first().evaluate(node=>getComputedStyle(node).animationName),'none');
   await page.evaluate(()=>{holdDebts=false;releaseDebts();});
   await page.locator('[data-customer-rows] .op-card').waitFor();
   await page.locator('[data-customer-tab=archive]').click();
   assert.equal(await page.locator('[data-customer-rows] .op-card').count(),1);
   await page.locator('[data-customer-ledger=target]').click();
   await page.locator('.owner-customer-ledger [data-customer-movements]').getByText(/لا توجد حركات/).waitFor();
   await page.locator('[data-ledger-back]').click();
   await page.locator('[data-customer-tab=active]').click();
   await page.locator('[data-customer-ledger=c]').click();
   const ledger=page.locator('.owner-customer-ledger'),operation=page.locator('.op-sheet');
   await ledger.locator('[data-customer-sale-actions]').click();
   await operation.getByRole('button',{name:'نقل الدين إلى زبون آخر'}).click();
   await operation.locator('[name=target]').selectOption('target');
   await operation.locator('[name=reason]').fill('تصحيح الزبون');
   await operation.locator('[data-sheet-action="0"]').click();
   await ledger.locator('[data-customer-movements]').getByText('تصحيح الزبون').waitFor();
   assert.deepEqual(await page.evaluate(()=>calls.find(call=>call.p?.p_payload?.values?.kind==='transfer').p.p_payload.values),{customer_id:'c',kind:'transfer',amount:'2',reason:'تصحيح الزبون',sale_id:'sale',target_id:'target'});
   await ledger.locator('[data-ledger-collect]').click();
   await operation.locator('[data-collection-full]').click();
   assert.equal(await operation.locator('[name=amount]').inputValue(),'2');
   await operation.locator('[name=amount]').fill('١٫٢٥');
   await operation.locator('[data-sheet-action="0"]').click();
   assert.match(await operation.locator('[data-collection-review]').innerText(),/0\.75/);
   assert.equal(await page.evaluate(()=>collections.length),0);
   await operation.locator('[data-sheet-action="0"]').evaluate(button=>{button.click();button.click();});
   await ledger.locator('[data-customer-movements]').getByText(/تسديد دفعة/).waitFor();
   assert.equal(await page.evaluate(()=>collections.length),1);
   await ledger.locator('[data-ledger-writeoff]').click();
   await operation.locator('[name=amount]').fill('0.50');
   await operation.locator('[name=reason]').fill('تعذر التحصيل');
   await operation.locator('[data-sheet-action="0"]').click();
   await ledger.locator('[data-customer-movements]').getByText('تعذر التحصيل').waitFor();
   assert.deepEqual(await page.evaluate(()=>calls.find(call=>call.p?.p_payload?.values?.kind==='writeoff').p.p_payload.values),{customer_id:'c',kind:'writeoff',amount:'0.50',reason:'تعذر التحصيل'});
   await ledger.locator('[data-ledger-back]').click();
   await page.locator('[data-back]').click();
   await page.locator('[data-nav=accounts]').click();
   assert.equal(await page.locator('.primary-page-title').innerText(),'الحسابات');
   assert.equal(await page.locator('.cashier-plan').count(),0);
   await page.locator('[data-account-section-link=inventory]').click();
   assert.equal(await page.locator('[data-account-section=inventory]').evaluate(node=>node===document.activeElement),true);
   await page.locator('[data-nav=profits]').click();
   assert.equal(await page.locator('.primary-page-title').innerText(),'الشركاء');
   await page.locator('[data-nav=reports]').click();
   assert.equal(await page.locator('.primary-page-title').innerText(),'التقارير');
   await page.locator('[data-mode=range]').click();
   assert.equal(await page.locator('[data-preset=custom]').isVisible(),true);
   assert.equal(await page.locator('.native-report-date').count(),2);
   await page.locator('[data-nav=goods]').click();
   await page.locator('.inventory-product-table').waitFor();
   await mkdir('tests/screenshots/primary-parity',{recursive:true});
   for(const mode of ['light','dark']){
    await page.evaluate(value=>theme.set(value),mode);
    for(const width of [320,390,1440]){
     await page.setViewportSize({width,height:844});
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
     if(width===1440)assert.ok(await page.locator('.primary-workspace').evaluate(node=>node.getBoundingClientRect().width>700));
    }
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:`tests/screenshots/primary-parity/${engine}-${mode}-inventory.png`,fullPage:true,animations:'disabled'});
   }
   await page.locator('[data-nav=cashier]').click();
   await page.screenshot({path:`tests/screenshots/primary-parity/${engine}-cashier.png`,fullPage:true,animations:'disabled'});
   assert.equal(await page.evaluate(()=>calls.some(call=>call.name==='get_sharikx2_finance_state_v1'||call.name==='save_sharikx2_finance_state_v1')),false);
   assert.deepEqual(errors,[]);
   console.log(`PASS ${engine}: native primary headings, daily inventory routing/search/settings, multi-item picker cancel/confirm, payment return, animated loading, debt tabs, RTL light/dark 320/390/1440; synthetic API`);
  }finally{await browser.close();}
 }
}finally{await preview.close();}
