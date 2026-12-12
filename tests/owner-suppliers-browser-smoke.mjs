import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {startPreviewServer} from '../scripts/preview-server.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const preview=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
try{for(const engine of ['edge','webkit']){
 const browser=await(engine==='edge'?chromium.launch({headless:true,channel:'msedge'}):webkit.launch({headless:true}));
 try{for(const recovery of ['direct','retry','status']){
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===preview.origin?route.continue():route.abort());
  await page.goto(preview.origin+'/styles.css');await page.setContent('<html dir="rtl" lang="ar"><head><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/native-layout.css"><link rel="stylesheet" href="/owner-path.css"></head><body><main id="app"></main></body></html>');
  await page.evaluate(async recovery=>{
   localStorage.clear();const {mountOwnerPath}=await import('/owner-path-ui.js'),{createThemeController}=await import('/theme.js');window.theme=createThemeController({document});
   window.projectId='11111111-1111-4111-8111-111111111111';window.calls=[];window.lose=recovery!=='direct';window.posted=false;window.failHistory=false;window.holdHistory=false;window.overrideDebt=null;
   const supplier={id:'supplier',project_id:projectId,name:'المورد الحالي',phone:'0591234567',opening_debt:3,active:true};
   window.ledger={supplier,purchases:[{id:'invoice',project_id:projectId,supplier_id:'supplier',invoice_number:'104',total:10.01,paid_amount:3.70,debt_amount:6.31,status:'partially_paid',created_at:'2026-11-05T11:00:00Z',payments:[{amount:3.70,account:{name:'البنك الأصلي'}}],credit_applications:[],items:[{purchase_id:'invoice',quantity_pieces:1,line_total:10.01,product:{name:'صنف مسجل',base_unit:'علبة'}}]}],payments:[{id:'old-payment',amount:.10,payment_kind:'cash',paid_at:'2026-11-05T12:00:00Z',sources:[{amount:.10,account:{name:'كاش'}}]},{id:'discount',amount:.21,payment_kind:'discount',paid_at:'2026-11-05T13:00:00Z',sources:[],note:'خصم محفوظ'}],old_debts:[],credits:[{id:'credit',remaining_amount:.4}],purchase_returns:[],allocation_snapshot:{version:1,allocations:[{id:'a',payment_id:'old-payment',target_type:'purchase',purchase_id:'invoice',amount:.10,legacy:false},{id:'b',payment_id:'discount',target_type:'purchase',purchase_id:'invoice',amount:.21,legacy:false}]}};
   window.originalLedger=JSON.stringify(ledger);
   window.state={project_id:projectId,accounting_version:2,revision:1,opening_locked:true,supplier_payment_bridge:1,expense_bridge:1,fraction_settlement_bridge:1,fraction_settlement_actions:['expense'],sections:{money:{status:'done'}},stock:{products:[]},money:{accounts:[{id:'cash',name:'كاش',opening_balance:'0.30',movement_net:'0'},{id:'bank',name:'بنك',opening_balance:'10.00',movement_net:'0'}]}};
   const balances=()=>({supplier_debt:posted?10.90:11.20,customer_debt:0,customers:[],suppliers:[{...supplier,calculated_debt:overrideDebt??(posted?'8.70':'9.00'),available_supplier_credit:.4},...Array.from({length:22},(_,i)=>({id:`s${i}`,name:`مورد ${i}`,calculated_debt:.1,available_supplier_credit:0})),{id:'settled',name:'مورد مسدد',calculated_debt:0,available_supplier_credit:0},{id:'credit-only',name:'رصيد لدى المورد',calculated_debt:0,available_supplier_credit:1}]});
   const api={config:{url:'https://fixture.invalid'},request:async()=>[],allRows:async()=>[],supplierRefundHistory:async()=>window.refunds??[],supplierRefundSnapshot:async()=>({projectId,supplierId:supplier.id,available:.4,accounts:[{id:'bank',name:'بنك'}]}),supplierHistory:async()=>{if(holdHistory)await new Promise(resolve=>window.releaseHistory=resolve);if(failHistory)throw Error('تعذر تحميل سجل المورد');return structuredClone(ledger);},rpc:async(name,p,scope)=>{
    calls.push({name,p:structuredClone(p)});
    if(name==='refund_sharikx2_supplier_credit_v1'){
     if(scope?.projectId!==projectId||scope.mode!=='owner')throw Error('Missing owner scope');
     ledger.credits[0].remaining_amount=.15;
     window.refunds=[{id:'refund',project_id:projectId,supplier_id:supplier.id,account_id:'bank',amount:.25,account:{name:'بنك'},created_at:'2026-11-06T15:00:00Z'}];
     return {id:'refund',amount:.25,remaining_credit:.15,replayed:false};
    }if(name==='claim_sharikx2_device_control_v1')return {is_active:true};if(name==='get_sharikx2_debt_balances_v2')return balances();if(name!=='sharikx2_owner_path_v1')throw Error('Unexpected RPC');
    if(p.p_action==='state')return structuredClone(state);if(p.p_action==='status')return {status:'confirmed',receipt:structuredClone(window.receipt)};
    if(['supplier_invoice_discount','purchase_return_online'].includes(p.p_action)){
     const pending=JSON.parse(localStorage.getItem('owner-path-v2:'+projectId)).pending;
     if(pending.payload.request_id!==p.p_payload.request_id)throw Error('Missing durable invoice request');
     const values=p.p_payload.values;
     const impact=p.p_action==='supplier_invoice_discount'?{amount:.5,remaining_due:5.2}:{return_total:10.01,debt_reduction:5.91,credit_added:4.1,remaining_due:0};
     window.receipt={...state,...impact,status:'confirmed',action:p.p_action,request_id:p.p_payload.request_id,id:'adjustment',purchase_id:values.purchase_id};
     if(window.loseAdjustment){window.loseAdjustment=false;throw Error('Lost reply');}
     return structuredClone(receipt);
    }
    if(p.p_action==='expense'){
     const {values,request_id}=p.p_payload;
     return {...state,status:'confirmed',action:'expense',request_id,id:'wage',amount:Math.floor(Number(values.amount))};
    }
    if(p.p_action==='supplier_payment'){
     const pending=JSON.parse(localStorage.getItem('owner-path-v2:'+projectId)).pending;if(pending.payload.request_id!==p.p_payload.request_id)throw Error('Missing durable request');
     if(!posted){posted=true;state.revision++;state.money.accounts[0].movement_net='-0.10';state.money.accounts[1].movement_net='-0.20';ledger.payments.push({id:'new-payment',amount:.30,payment_kind:'cash',paid_at:'2026-11-06T11:00:00Z',sources:[{amount:.10,account:{name:'كاش'}},{amount:.20,account:{name:'بنك'}}]});ledger.allocation_snapshot.allocations.push({id:'new-link',payment_id:'new-payment',target_type:'purchase',purchase_id:'invoice',amount:.30,legacy:false});}
     window.receipt={...state,status:'confirmed',action:'supplier_payment',request_id:p.p_payload.request_id,id:'new-payment',amount:.30};if(lose){lose=false;throw Error('Lost reply');}return structuredClone(receipt);
    }throw Error('Unexpected action');
   }};
   window.dispose=mountOwnerPath({app:document.querySelector('#app'),api,project:{id:projectId,name:'محل الاختبار',currency:'ILS'},notice:()=>{},onExit:()=>{}});
  },recovery);
  await page.locator('[data-debts=suppliers]').click();const directory=page.locator('[data-owner-suppliers]');await directory.locator('[data-owner-supplier]').first().waitFor();assert.equal(await directory.locator('[data-owner-supplier]').count(),20);
  await directory.locator('[data-supplier-more]').click();assert.equal(await directory.locator('[data-owner-supplier]').count(),24);await directory.locator('[data-supplier-archive="true"]').click();assert.equal(await directory.locator('[data-owner-supplier]').count(),1);assert.match(await directory.innerText(),/مورد مسدد/);
  await directory.locator('[data-supplier-archive="false"]').click();await directory.locator('input').fill('0591234567');assert.equal(await directory.locator('[data-owner-supplier]').count(),1);await directory.locator('[data-supplier-details]').click();const account=page.locator('.supplier-account-page');await account.locator('[data-details-collect]').waitFor();
  assert.match(await account.innerText(),/0\.4/);assert.match(await account.innerText(),/10\.01/);assert.match(await account.innerText(),/خصم من الدين.*0\.21/s);assert.equal(await account.locator('[data-attach-receipt],[data-supplier-discount],[data-purchase-return],[data-old-debt],[data-details-edit-supplier]').count(),0);assert.equal(await account.locator('[data-supplier-refund]').count(),1);assert.equal(await account.locator('[data-contact-call]').getAttribute('href'),'tel:0591234567');
  await account.locator('[data-invoice-details]').click();await page.locator('.supplier-invoice-details').waitFor();assert.match(await page.locator('.supplier-invoice-details').innerText(),/3\.7/);assert.match(await page.locator('.supplier-invoice-details').innerText(),/0\.21/);await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('[data-supplier-back]').disabled);
  for(const mode of ['light','dark']){await page.evaluate(mode=>theme.set(mode),mode);for(const width of [320,390,1440]){await page.setViewportSize({width,height:844});assert.equal(await account.evaluate(node=>node.scrollWidth>node.clientWidth),false);}}
  assert.equal(await page.evaluate(()=>JSON.stringify(ledger)===originalLedger),true);await account.locator('[data-supplier-back]').click();
  await page.evaluate(()=>failHistory=true);await directory.locator('[data-supplier-details]').click();await account.locator('[data-retry-details]').waitFor();await page.evaluate(()=>failHistory=false);await account.locator('[data-retry-details]').click();await account.locator('[data-details-collect]').waitFor();assert.equal(await account.locator('[data-supplier-discount]').count(),0);await account.locator('[data-supplier-back]').click();
  await page.evaluate(()=>holdHistory=true);await directory.locator('[data-supplier-details]').click();await page.waitForFunction(()=>typeof releaseHistory==='function');await account.locator('[data-supplier-back]').click();await page.evaluate(async()=>{holdHistory=false;releaseHistory();await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});assert.equal(await account.count(),0);
  // Re-read debt and account sources before review; a stale directory amount is not enough.
  await page.evaluate(()=>overrideDebt='0.20');await directory.locator('[data-owner-supplier-pay]').click();const sheet=page.locator('.op-sheet');await sheet.locator('[name=source-1]').waitFor();await sheet.locator('[name=source-1]').fill('0.21');await sheet.locator('[data-sheet-action="0"]').click();assert.match(await sheet.locator('[data-sheet-error]').innerText(),/الدين الحالي/);await page.keyboard.press('Escape');await page.evaluate(()=>overrideDebt=null);
  await directory.locator('[data-owner-supplier-pay]').click();await sheet.locator('[name=source-0]').waitFor();await sheet.locator('[name=source-0]').fill('0.31');await sheet.locator('[data-sheet-action="0"]').click();assert.match(await sheet.locator('[data-sheet-error]').innerText(),/الرصيد/);
  await sheet.locator('[name=source-0]').fill('٠٫١٠');await sheet.locator('[name=source-1]').fill('0.20');await sheet.locator('[name=note]').fill(' ملاحظة محفوظة ');await sheet.locator('[data-sheet-action="0"]').click();const review=page.locator('.supplier-payment-review');await review.waitFor();assert.match(await review.innerText(),/8\.7/);assert.equal(await page.evaluate(()=>calls.filter(call=>call.p?.p_action==='supplier_payment').length),0);await review.locator('[data-back-payment]').click();assert.equal(await sheet.locator('[name=source-1]').inputValue(),'0.20');
  await sheet.locator('[data-sheet-action="0"]').click();await review.locator('[data-confirm-payment]').evaluate(button=>{button.click();button.click();});
  if(recovery!=='direct'){await page.locator('[data-retry]').waitFor();await page.locator(recovery==='retry'?'[data-retry]':'[data-check]').click();}
  await directory.locator('[data-owner-supplier]').waitFor();assert.match(await directory.locator('[data-owner-supplier]').innerText(),/8\.7/);const commands=await page.evaluate(()=>calls.filter(call=>call.p?.p_action==='supplier_payment'));assert.equal(commands.length,recovery==='retry'?2:1);if(recovery==='retry')assert.deepEqual(commands[0],commands[1]);assert.deepEqual(commands[0].p.p_payload.values,{supplier_id:'supplier',sources:[{account_id:'cash',amount:.1},{account_id:'bank',amount:.2}],note:'ملاحظة محفوظة'});
  await account.locator('[data-details-collect]').waitFor();assert.match(await account.locator('.supplier-account-summary').innerText(),/8\.7/);assert.match(await account.innerText(),/5\.7/);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('owner-path-v2:'+projectId)).pending),undefined);assert.deepEqual(errors,[]);
  if(recovery==='direct'){
   await account.locator('[data-supplier-back]').click();
   await page.evaluate(()=>{state.supplier_invoice_adjustments_bridge=1;window.loseAdjustment=true;});
   await page.locator('[data-back]').click();
   await page.locator('[data-debts=suppliers]').click();
   await directory.locator('[data-supplier-details]').click();
   await account.locator('[data-invoice-adjustment=supplier_invoice_discount]').click();
   assert.equal(await account.count(),0);
   await sheet.locator('[name=amount]').fill('0.50');
   await sheet.locator('[name=reason]').fill('خصم خاص بالفاتورة');
   await sheet.locator('[data-sheet-action="0"]').click();
   assert.match(await sheet.innerText(),/5\.2/);
   await sheet.locator('[data-sheet-action="0"]').evaluate(button=>{button.click();button.click();});
   await page.locator('[data-check]').click();
   await directory.locator('[data-supplier-details]').waitFor();
   assert.equal(await page.evaluate(()=>calls.filter(call=>call.p?.p_action==='supplier_invoice_discount').length),1);
   await page.evaluate(()=>{
    ledger.payments=ledger.payments.filter(row=>row.id!=='discount');
    ledger.allocation_snapshot.allocations=ledger.allocation_snapshot.allocations.filter(row=>row.payment_id!=='discount');
    Object.assign(ledger.purchases[0].items[0],{id:'line',product_id:'product',unit_cost:10.01,product:{id:'product',project_id:projectId,name:'صنف مسجل',quantity_pieces:1}});
   });
   await account.locator('[data-supplier-back]').click();
   await directory.locator('[data-supplier-details]').click();
   await account.locator('[data-invoice-adjustment=purchase_return_online]').click();
   await sheet.locator('[data-invoice-quantity]').fill('1');
   await sheet.locator('[data-sheet-action="0"]').click();
   assert.match(await sheet.innerText(),/4\.1/);
   await sheet.locator('[data-sheet-action="0"]').click();
   await account.waitFor();
   assert.deepEqual(await page.evaluate(()=>calls.find(call=>call.p?.p_action==='purchase_return_online').p.p_payload.values),
    {purchase_id:'invoice',supplier_id:'supplier',expected_total:'10.01',expected_due:'5.91',items:[{purchase_item_id:'line',product_id:'product',quantity_pieces:'1'}]});
   await account.locator('[data-supplier-refund]').click();
   const refund=page.locator('.supplier-refund-dialog');
   await refund.locator('[name=amount]').fill('0.25');
   await refund.locator('[type=submit]').evaluate(button=>{button.click();button.click();});
   await account.locator('.supplier-refund-record').waitFor();
   assert.match(await account.locator('.supplier-account-credit').innerText(),/0\.15/);
   assert.equal(await page.evaluate(()=>calls.filter(call=>call.name==='refund_sharikx2_supplier_credit_v1').length),1);
   await account.locator('[data-supplier-back]').click();
   await page.locator('[data-back]').click();
   await page.locator('[data-expense]').click();
   await sheet.locator('[data-type="يوميات"]').click();
   await sheet.locator('[name=amount]').fill('0.75');
   await sheet.locator('[data-sheet-action="0"]').click();
   assert.match(await sheet.locator('[data-expense-review]').innerText(),/تسوية الكسور/);
   await sheet.locator('[data-sheet-action="0"]').click();
   await sheet.waitFor({state:'detached'});
   assert.deepEqual(await page.evaluate(()=>calls.find(call=>call.p?.p_action==='expense').p.p_payload.values),
    {category:'daily_wage',description:'يوميات',account_id:'cash',amount:'0.75',fraction_settlement_version:1});
   assert.deepEqual(errors,[]);
  }
  await page.close();
 }
 console.log(`PASS ${engine}: owner supplier paging/search/archive/credits, immutable stored invoice allocations and discount details, safe action policy/retry/late close, fresh debt and balances, exact split payment review/cancel/one confirmation, direct/retry/status recovery, targeted invoice discount and return with lost-response recovery, RTL 320/390/1440; synthetic only`);
 }finally{await browser.close();}
}}finally{await preview.close();}
