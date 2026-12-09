// All accounting RPCs below are synthetic fixtures. No production mutations.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {startPreviewServer} from '../scripts/preview-server.mjs';
import {ownerState} from './owner-approval-fixture.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const preview=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
try{for(const engine of ['edge','webkit']){
 const browser=await(engine==='edge'?chromium.launch({headless:true,channel:'msedge'}):webkit.launch({headless:true}));
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===preview.origin?route.continue():route.abort());await page.goto(preview.origin+'/styles.css');
  await page.setContent('<html dir="rtl" lang="ar"><head><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/native-layout.css"><link rel="stylesheet" href="/owner-path.css"><link rel="stylesheet" href="/shared-chrome.css"></head><body><main id="app"></main></body></html>');
  await page.evaluate(async initial=>{
   const {mountOwnerPath}=await import('/owner-path-ui.js');
   window.source=initial;source.opening_locked=false;source.source_token='opening-fixture';source.opening_debt_drafts=2;source.sections.goods={status:'in_progress'};
   source.debts=[{id:'incomplete',kind:'customer',name:'دين ناقص',amount:null,confirmed:false},{id:'vendor',kind:'supplier',name:'مورد قديم',amount:'4.25',confirmed:false}];source.partner_entry_bridge=1;
   source.profit.partners=[{id:'p',name:'فيصل',share:'100',capital:'100',total:'100',prior_profit:'0',period_profit:'0',retained_share:'0',debt:'0',cash_debt:'0',loan_payable:'0',reserved_profit:'0'}];
   source.profit.summary.accounts=[{id:'cash',name:'كاش',balance:'30'}];source.profit.allocation_complete=true;
   const product=(id,name,category)=>({product:{id,name,category,base_unit:'قطعة',quantity_pieces:'0',weighted_unit_cost:'0',default_sale_price:'2'},draft:{values_json:{product_id:id,name,category,unit:'قطعة',counted_quantity:'1',unit_cost:'2',sale_price:'3'}},source_token:'source-'+id,confirmation:null});
   window.stock={project_id:source.project_id,accounting_version:2,revision:1,opening_locked:false,confirmed_value:'8',new_source_token:'new',goods_review_supported:true,goods_review_ready:false,products:[product('a','شاي','مشروبات'),product('b','فلفل','بهارات')]};
   window.calls=[];window.pendingStock=null;window.stockPreview=null;window.cancelFails=false;window.financePreview=null;window.commits=0;
   window.api={config:{url:'https://fixture.invalid'},request:async()=>[],allRows:async()=>[],rpc:async(name,p)=>{
    calls.push({name,p:structuredClone(p)});if(name==='claim_sharikx2_device_control_v1')return {is_active:true};
    if(name==='sharikx2_opening_stock_v1'){
     const v=p.p_payload;
     if(p.p_action==='state')return structuredClone(stock);
     if(p.p_action==='status')return pendingStock===v.request_id?{status:'prepared',preview:structuredClone(stockPreview)}:{status:'not_found'};
     if(p.p_action==='prepare'){pendingStock=v.request_id;stockPreview={...stock,request_id:v.request_id,review_token:'a'.repeat(64),lines:v.product_ids.map(id=>({product_id:id,name:stock.products.find(row=>row.product.id===id).product.name,counted_quantity:'1',registered_quantity:'0',opening_quantity:'1',unit:'قطعة',opening_value:'2'}))};return structuredClone(stockPreview);}
     if(p.p_action==='cancel'){if(cancelFails)throw Error('تعذر الإلغاء');pendingStock=null;return {status:'cancelled'};}
     if(p.p_action==='commit'){const receipt={...stockPreview,status:'confirmed'};stock.products.forEach(row=>row.confirmation={opening_value:'2'});stock.confirmed_value='12';stock.goods_review_ready=true;stock.goods_review_token='reviewed';pendingStock=null;return receipt;}
     if(p.p_action==='finish_goods'){stock.goods_reviewed=true;source.sections.goods.status='done';return structuredClone(stock);}
    }
    if(name==='sharikx2_owner_path_v1'){
     if(p.p_action==='state')return structuredClone(source);
     if(p.p_action==='debt_delete'){
      source.debts=source.debts.filter(row=>row.id!==p.p_payload.values.id);
      return {...source,action:'debt_delete',status:'confirmed',request_id:p.p_payload.request_id};
     }
     if(p.p_action==='debts_confirm_all'){
      if(JSON.stringify(source.debts)!==JSON.stringify(p.p_payload.values.debts))throw Error('DEBT_REVIEW_CHANGED');
      source.debts=source.debts.map(row=>({...row,confirmed:true}));
      source.sections.debts={status:'done'};
      source.partners_saved=true;source.lock_ready=true;source.value_recorded_so_far='42.125';
      source.partners=[{id:'p',name:'فيصل',capital:'42.125',share:'100'}];
      return {...source,action:'debts_confirm_all',status:'confirmed',request_id:p.p_payload.request_id};
     }
     if(p.p_action==='prepare_lock'){
      window.openingPreview={project_id:source.project_id,accounting_version:2,request_id:p.p_payload.request_id,review_token:'c'.repeat(64),source_token:source.source_token,opening_value:'42.125',opening_breakdown:{money:'30',goods:'12.125'},partners:[{id:'p',name:'اسم الشريك وقت التثبيت',share:'100',capital:'42.125'}]};
      return structuredClone(openingPreview);
     }
     if(p.p_action==='commit_lock'){
      if(p.p_payload.request_id!==openingPreview.request_id||p.p_payload.review_token!==openingPreview.review_token)throw Error('Wrong reviewed request');
      source.opening_locked=true;source.locked_snapshot=openingPreview;source.value_recorded_so_far='999999';
      return {...openingPreview,status:'confirmed'};
     }
     if(p.p_action==='prepare_finance'){
      const values=p.p_payload.values,personal=values.entry_mode==='personal_purchase',moved=personal?Number(values.transfers[0].amount):Number(values.amount);
      financePreview={project_id:source.project_id,accounting_version:2,request_id:p.p_payload.request_id,review_token:'b'.repeat(64),kind:'partner_entry',values,plan:{entry_mode:values.entry_mode,amount:values.amount,capital_transferred:moved,cash_change:personal?0:Number(values.amount),account_balance_before:30,account_balance_after:30+Number(values.amount),retained_balance:10,new_partner_retained_entitlement_at_current_shares:4,partners:[{id:'p',name:'فيصل',capital_before:100,capital_after:personal?100-moved:100,share_before:100,share_after:60},{id:values.partner_id,name:values.name,capital_before:0,capital_after:moved,share_before:0,share_after:40}]}};return structuredClone(financePreview);
     }
     if(p.p_action==='cancel'){financePreview=null;return {status:'cancelled'};}
     if(p.p_action==='commit_finance'){commits++;return {project_id:source.project_id,accounting_version:2,request_id:p.p_payload.request_id,status:'confirmed',action:'finance',kind:'partner_entry'};}
    }
    throw Error('Unexpected RPC '+name+' '+p.p_action);
   }};
   window.dispose=mountOwnerPath({app:document.querySelector('#app'),api,project:{id:source.project_id,name:'محل الاختبار',currency:'ILS'},notice:()=>{}});
  },ownerState());
  await page.getByRole('heading',{name:'ماذا يوجد في محلك اليوم؟'}).waitFor();assert.equal(await page.locator('[data-setup-partners]').isDisabled(),true);
  await page.locator('[data-open=goods]').click();await page.locator('[data-opening-item]').first().waitFor();assert.equal(await page.locator('[data-pick]').count(),0);
  await page.locator('[data-opening-search]').fill('شاي');assert.equal(await page.locator('[data-opening-item]').count(),1);
  await page.locator('[data-confirm]').click();await page.locator('[data-review-edit]').first().waitFor();assert.equal(await page.locator('[data-review-edit]').count(),2);
  const request=await page.evaluate(()=>pendingStock);await page.locator('[data-back-stock-list]').click();await page.locator('[data-confirm]').click();await page.locator('[data-review-edit]').first().waitFor();assert.equal(await page.evaluate(()=>pendingStock),request);
  assert.equal(await page.evaluate(()=>calls.filter(call=>call.name==='sharikx2_opening_stock_v1'&&call.p.p_action==='prepare').length),1);
  await page.evaluate(()=>cancelFails=true);await page.locator('[data-review-edit]').first().click();await page.locator('[data-error]:not([hidden])').waitFor();assert.equal(await page.locator('dialog input[name=name]').count(),0);
  await page.evaluate(()=>cancelFails=false);await page.locator('[data-review-edit]').first().click();await page.locator('dialog input[name=name]').waitFor();assert.equal(await page.locator('dialog input[name=name]').inputValue(),'شاي');await page.keyboard.press('Escape');
  await page.locator('[data-confirm]').click();await page.locator('[data-commit]').waitFor();await page.locator('[data-commit]').evaluate(button=>{button.click();button.click();});await page.locator('[data-finish]').waitFor();
  assert.equal(await page.evaluate(()=>calls.filter(call=>call.name==='sharikx2_opening_stock_v1'&&call.p.p_action==='commit').length),1);
  await page.locator('[data-finish]').click();
  await page.locator('[data-open=debts]').click();
  await page.locator('[data-finish]').click();
  assert.match(await page.locator('[data-error]').innerText(),/أكمل مبلغ الدين/);
  await page.locator('[data-delete-opening-debt=incomplete]').click();
  await page.locator('[data-sheet-action="0"]').click();
  await page.locator('[data-delete-opening-debt=incomplete]').waitFor({state:'detached'});
  await page.locator('[data-finish]').click();
  await page.getByText('تأكيد الديون السابقة',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>calls.filter(call=>call.p.p_action==='debts_confirm_all').length),0);
  await page.locator('[data-sheet-action="0"]').click();
  await page.getByRole('heading',{name:'من يملك المحل؟'}).waitFor();
  assert.equal(await page.evaluate(()=>calls.filter(call=>call.p.p_action==='debts_confirm_all').length),1);
  await page.locator('[data-back]').click();
  await page.locator('[data-setup-partners]').click();
  assert.equal(await page.locator('[data-lock]').isDisabled(),true);
  await page.locator('[data-agree]').check();await page.locator('[data-lock]').click();
  assert.equal(await page.locator('dialog input[type=checkbox]').count(),0);
  assert.equal(await page.evaluate(()=>calls.some(call=>call.p.p_action==='prepare_lock')),false);
  await page.locator('[data-sheet-action="0"]').click();await page.getByText('تثبيت أرقام البداية؟',{exact:true}).waitFor();
  await page.locator('[data-sheet-action="0"]').evaluate(button=>{button.click();button.click();});
  await page.locator('[data-go=review]').click();
  assert.match(await page.locator('.op-body').innerText(),/42\.125.*اسم الشريك وقت التثبيت/s);
  assert.doesNotMatch(await page.locator('.op-body').innerText(),/999,999/);
  assert.equal(await page.evaluate(()=>calls.filter(call=>call.p.p_action==='commit_lock').length),1);
  await page.locator('[data-locked-back]').click();await page.locator('[data-nav=profits]').click();await page.locator('[data-add-partner]').click();
  await page.locator('[data-entry-field=name]').fill('الشريك الجديد');await page.locator('[data-entry-mode=shop_contribution]').click();await page.locator('[data-entry-next]').click();
  await page.locator('[data-entry-field=amount]').fill('20');await page.locator('[data-entry-account]').selectOption('cash');await page.locator('[data-entry-next]').click();
  const newId=await page.evaluate(()=>JSON.parse(localStorage.getItem('owner-path-v2:'+source.project_id))['draft:partner_entry'].partner_id);
  await page.locator('[data-entry-field="profit_shares.p"]').fill('60');await page.locator(`[data-entry-field="profit_shares.${newId}"]`).fill('40');await page.locator('[data-entry-next]').click();await page.locator('[data-entry-commit]').waitFor();
  assert.equal(await page.locator('[data-entry-commit]').isDisabled(),true);assert.match(await page.locator('.op-body').innerText(),/رصيد الحساب بعد.*50/s);
  for(const theme of ['light','dark']){await page.evaluate(async mode=>(await import('/theme.js')).createThemeController({document}).set(mode),theme);for(const width of [320,390,1440]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}}
  await page.setViewportSize({width:390,height:844});await mkdir('tests/screenshots/opening-partners',{recursive:true});await page.screenshot({path:`tests/screenshots/opening-partners/${engine}-entry-review.png`,fullPage:true});
  await page.locator('[data-entry-edit]').click();await page.locator('[data-entry-field="profit_shares.p"]').waitFor();assert.equal(await page.locator('[data-entry-field="profit_shares.p"]').inputValue(),'60');await page.locator('[data-entry-next]').click();
  await page.locator('[data-entry-agree]').check();await page.locator('[data-entry-commit]').evaluate(button=>{button.click();button.click();});await page.locator('[data-add-partner]').waitFor();assert.equal(await page.evaluate(()=>commits),1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('owner-path-v2:'+source.project_id))['draft:partner_entry']),undefined);
  await page.locator('[data-add-partner]').click();await page.locator('[data-entry-field=name]').fill('شراء حصة');await page.locator('[data-entry-mode=personal_purchase]').click();await page.locator('[data-entry-next]').click();
  await page.locator('[data-entry-field=amount]').fill('80');await page.locator('[data-entry-field="capital_transfers.p"]').fill('12.5');await page.locator('[data-entry-next]').click();
  const buyer=await page.evaluate(()=>JSON.parse(localStorage.getItem('owner-path-v2:'+source.project_id))['draft:partner_entry'].partner_id);
  await page.locator('[data-entry-field="profit_shares.p"]').fill('60');await page.locator(`[data-entry-field="profit_shares.${buyer}"]`).fill('40');await page.locator('[data-entry-next]').click();await page.locator('[data-entry-commit]').waitFor();
  assert.equal(await page.evaluate(()=>financePreview.plan.cash_change),0);assert.equal(await page.evaluate(()=>financePreview.values.account_id),undefined);assert.equal(await page.evaluate(()=>financePreview.values.transfers[0].amount),'12.5');assert.equal(await page.evaluate(()=>commits),1);
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: opening totals/search/all-pending review/resume/cancel-before-edit/finish, both partner entry modes/back/consent/single commit, RTL light/dark 320/390/1440; synthetic RPCs only`);
 }finally{await browser.close();}
}}finally{await preview.close();}
