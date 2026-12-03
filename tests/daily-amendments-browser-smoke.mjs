// Synthetic server only. No production login, writes or real customer data.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {ownerState} from './owner-approval-fixture.mjs';
import {startPreviewServer} from '../scripts/preview-server.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const preview=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
try{for(const engine of ['edge','webkit']){
 const browser=await(engine==='edge'?chromium.launch({headless:true,channel:'msedge'}):webkit.launch({headless:true}));
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===preview.origin?route.continue():route.abort());await page.goto(preview.origin+'/styles.css');
  await page.setContent('<html dir="rtl" lang="ar"><head><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/native-layout.css"><link rel="stylesheet" href="/owner-path.css"><link rel="stylesheet" href="/shared-chrome.css"></head><body><main id="app"></main></body></html>');
  await page.evaluate(async initial=>{
   const {mountOwnerPath}=await import('/owner-path-ui.js'),{stockCorrectionDelta}=await import('/stock-correction.js');
   window.source=initial;source.correction_supported=true;source.expense_amendment_bridge=1;source.partner_movement_amendment_bridge=1;
   const account='22222222-2222-4222-8222-222222222222';source.profit.summary.accounts=[{id:account,name:'كاش',balance:'100'}];source.profit.allocation_complete=true;
   source.profit.partners=[{id:'p',name:'فيصل',share:'100',capital:'50',total:'50',prior_profit:'0',period_profit:'0',retained_share:'0',debt:'0',cash_debt:'0',loan_payable:'10',reserved_profit:'0'}];
   source.finance_events=[{kind:'partner_loan',partner_id:'p',request_id:'44444444-4444-4444-8444-444444444444',occurred_at:'2026-12-02T10:00:00Z',snapshot:{review:{values:{amount:'10',account_id:account}}}}];
   const product={id:'product',name:'شاي',barcode:'001',base_unit:'علبة',quantity_pieces:'2',weighted_unit_cost:'3',default_sale_price:'5'};
   window.stock={project_id:source.project_id,accounting_version:2,revision:1,opening_locked:true,confirmed_value:'6',correction_supported:true,omitted_stock_supported:true,correction_partners:[{id:'p',name:'فيصل',capital:'50'}],new_source_token:'new',products:[{product,confirmation:{opening_value:'6'},source_token:'source'}]};
   window.expense={id:'55555555-5555-4555-8555-555555555555',project_id:source.project_id,account_id:account,account:{name:'كاش'},amount:'10',description:'كهرباء',category:'operating_expense',occurred_at:new Date().toISOString(),created_at:new Date().toISOString(),cancelled_at:null};
   window.calls=[];window.correction=null;window.correctionStatus='not_found';window.lost=false;window.posts=0;
   window.api={config:{url:'https://fixture.invalid'},request:async()=>[],allRows:async table=>table==='expenses'?[structuredClone(expense)]:[],rows:async()=>[structuredClone(expense)],updateProduct:async(id,values)=>{calls.push({metadata:values});Object.assign(product,values);return structuredClone(product);},rpc:async(name,p)=>{
    calls.push({name,p:structuredClone(p)});if(name==='claim_sharikx2_device_control_v1')return {is_active:true};
    if(name==='sharikx2_opening_stock_v1'){
     if(p.p_action==='state')return structuredClone(stock);
     if(p.p_action==='status')return correction?.request_id===p.p_payload.request_id?{status:correctionStatus,preview:correction,receipt:correction}:{status:'not_found'};
     if(p.p_action==='prepare_correction'){const values=p.p_payload;correction={...values,kind:'opening_stock_correction',project_id:source.project_id,accounting_version:2,review_token:'a'.repeat(64),registered_quantity:values.new_product?'0':'2',old_unit_cost:values.new_product?'0':'3',name:values.new_product?.name||'شاي',unit:'علبة',value_delta:stockCorrectionDelta(values.new_product?{quantity_pieces:'0',weighted_unit_cost:'0'}:product,values.quantity,values.unit_cost),partners_after:[{id:'p',name:'فيصل',capital:'52'}]};correctionStatus='prepared';return structuredClone(correction);}
     if(p.p_action==='commit_correction'){posts++;correctionStatus='confirmed';correction.status='confirmed';if(lost)throw Error('رد ضائع');return structuredClone(correction);}
     if(p.p_action==='cancel'){correctionStatus='cancelled';return {status:'cancelled'};}
    }
    if(name==='sharikx2_owner_path_v1'){
     if(p.p_action==='state')return structuredClone(source);
     if(['expense_amendment','partner_movement_amendment'].includes(p.p_action))return {project_id:source.project_id,accounting_version:2,request_id:p.p_payload.request_id,status:'confirmed',action:p.p_action};
    }
    throw Error('Unexpected RPC '+name+' '+p.p_action);
   }};
   window.dispose=mountOwnerPath({app:document.querySelector('#app'),api,project:{id:source.project_id,name:'محل الاختبار',currency:'ILS'},notice:()=>{}});
  },ownerState());
  await page.locator('[data-go=review]').click();await page.locator('[data-open=goods]').click();await page.locator('[data-opening-item]').click();await page.locator('[data-sheet-action="0"]').click();
  await page.locator('dialog [name=name]').fill('شاي ممتاز');await page.locator('dialog [data-sheet-action="0"]').click();await page.locator('[data-opening-item]').waitFor();
  assert.deepEqual(await page.evaluate(()=>Object.keys(calls.find(call=>call.metadata).metadata).sort()),['category','default_sale_price','low_stock_level','name','notes'].sort());
  await page.locator('[data-opening-item]').click();await page.locator('[data-sheet-action="1"]').click();
  await page.locator('dialog [name=quantity]').fill('4');await page.locator('dialog [name=cost]').fill('2');await page.locator('dialog [name=reason]').fill('تصحيح تكلفة البداية');await page.locator('[data-remainder=p]').click();assert.equal(await page.locator('dialog [name=allocation-p]').inputValue(),'2');
  await page.locator('[data-correction-agreed]').check();await page.locator('dialog [data-sheet-action="0"]').click();await page.locator('[data-correction-commit]').waitFor();
  for(const theme of ['light','dark']){await page.evaluate(async mode=>(await import('/theme.js')).createThemeController({document}).set(mode),theme);for(const width of [320,390,1440]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}}
  await page.setViewportSize({width:390,height:844});await mkdir('tests/screenshots/daily-amendments',{recursive:true});await page.screenshot({path:`tests/screenshots/daily-amendments/${engine}-correction.png`,fullPage:true});
  await page.evaluate(()=>lost=true);await page.locator('[data-correction-commit]').evaluate(button=>{button.click();button.click();});await page.locator('[data-error]:not([hidden])').waitFor();assert.equal(await page.evaluate(()=>posts),1);
  await page.locator('[data-correction-back]').click();await page.locator('[data-correction-resume]').click();await page.locator('[data-opening-item]').waitFor();assert.equal(await page.evaluate(()=>posts),1);assert.equal(await page.locator('[data-correction-resume]').count(),0);
  await page.locator('[data-later]').click();await page.locator('[data-goto=cashier]').click();await page.locator('[data-nav=profits]').click();await page.locator('[data-statement=p]').click();await page.locator('[data-partner-amend]').click();await page.locator('dialog [data-sheet-action="0"]').click();await page.locator('dialog [name=amount]').fill('15');await page.locator('dialog [name=reason]').fill('تصحيح قيمة القرض');await page.locator('dialog [data-sheet-action="0"]').click();
  assert.match(await page.locator('dialog').innerText(),/التغير في حساب الحركة الأصلي.*5/s);await page.locator('dialog [data-sheet-action="0"]').evaluate(button=>{button.click();button.click();});await page.locator('[data-backp]').waitFor();
  assert.equal(await page.evaluate(()=>calls.filter(call=>call.p?.p_action==='partner_movement_amendment').length),1);
  await page.locator('[data-backp]').click();await page.locator('[data-nav=cashier]').click();await page.locator('[data-owner-operation]').click();await page.locator('[data-owner-expense-amend=edit]').click();await page.locator('dialog [name=amount]').fill('12');await page.locator('dialog [name=reason]').fill('تصحيح المبلغ المسجل');await page.locator('dialog [data-sheet-action="0"]').click();assert.match(await page.locator('dialog').innerText(),/التغير في كاش.*2/s);
  await page.locator('dialog [data-sheet-action="0"]').evaluate(button=>{button.click();button.click();});await page.locator('[data-nav=cashier]').waitFor();assert.equal(await page.evaluate(()=>calls.filter(call=>call.p?.p_action==='expense_amendment').length),1);
  await page.evaluate(()=>{lost=false;const key='owner-path-v2:'+source.project_id,journal=JSON.parse(localStorage.getItem(key));journal['draft:cart']={items:[{product_id:'existing',name:'صنف محفوظ',quantity:'1',unit_sale_price:'5',source_token:'original'}]};localStorage.setItem(key,JSON.stringify(journal));});
  await page.locator('[data-go=sale]').click();await page.locator('[data-search] [name=q]').fill('999');await page.locator('[data-search] button').click();await page.locator('dialog [data-sheet-action="0"]').click();await page.locator('dialog [name=barcode]').waitFor();assert.equal(await page.locator('dialog [name=barcode]').inputValue(),'999');
  await page.locator('dialog [name=name]').fill('بضاعة منسية');await page.locator('dialog [name=unit]').fill('علبة');await page.locator('dialog [name=price]').fill('4');await page.locator('dialog [name=quantity]').fill('2');await page.locator('dialog [name=cost]').fill('3');await page.locator('[data-remainder=p]').click();await page.locator('[data-correction-agreed]').check();await page.locator('dialog [data-sheet-action="0"]').click();await page.locator('[data-correction-commit]').waitFor();assert.equal(await page.evaluate(()=>correction.new_product.barcode),'999');
  await page.locator('[data-correction-commit]').click();await page.locator('[data-search]').waitFor();assert.match(await page.locator('.op-body').innerText(),/صنف محفوظ/);
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: confirmed stock metadata allowlist, exact correction review and lost-reply recovery without repost, partner and expense amendment cash reviews/single dispatch, RTL light/dark 320/390/1440; synthetic only`);
 }finally{await browser.close();}
}}finally{await preview.close();}
