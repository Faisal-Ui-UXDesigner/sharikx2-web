import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {startPreviewServer} from '../scripts/preview-server.mjs';

const {chromium}=createRequire(import.meta.url)('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const server=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 page.setDefaultTimeout(9000);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>new URL(route.request().url()).origin===server.origin?route.continue():route.abort());
 await page.goto(server.origin+'/styles.css');
 await page.setContent('<html dir="rtl"><head><link rel="stylesheet" href="/styles.css"></head><body><main id="app"></main></body></html>');
 await page.evaluate(async()=>{
  const {mountOwnerPath}=await import('/owner-path-ui.js');
  window.project='11111111-1111-4111-8111-111111111111';
  window.scanCode='0008';window.scanFrames=0;window.cameraOpens=0;
  navigator.mediaDevices.getUserMedia=async()=>{cameraOpens++;return new MediaStream();};
  HTMLMediaElement.prototype.play=async()=>{};
  window.BarcodeDetector=class{async detect(){scanFrames++;return scanCode?[{rawValue:scanCode}]:[];}};
  const state={project_id:project,accounting_version:2,revision:1,offline_generation:1,source_token:'project-stock',offline_actor_id:'owner',
   opening_locked:true,offline_operations_bridge:1,offline_sales_bridge:1,payment_composition_bridge:1,
   stock:{products:[{product:{id:'coffee',name:'قهوة',barcode:'0007',base_unit:'كغ',quantity_pieces:'1.5',default_sale_price:'20'},source_token:'stock',purchased:true},
    {product:{id:'tins',name:'علبة شاي',barcode:'0008',base_unit:'قطعة',quantity_pieces:'4',default_sale_price:'7'},source_token:'tins-stock',purchased:true}]},
   money:{accounts:[{id:'cash',name:'كاش',type:'cash',balance:'10'},{id:'bank',name:'بنك',type:'bank',balance:'10'}]}};
  const api={config:{url:'https://fixture.invalid'},auth:{access_token:'x.'+btoa('{"sub":"owner"}')+'.x'},
   request:async path=>path.includes('customers')?[{id:'customer',name:'زبون'}]:[],allRows:async()=>[],
   rpc:async(name,p)=>{
    if(name==='claim_sharikx2_device_control_v1')return {is_active:true};
    if(p.p_action==='state')return state;
    throw Error('Unexpected request '+name);
   }};
  mountOwnerPath({app:document.querySelector('#app'),api,project:{id:project,name:'محل تجريبي',currency:'ILS'}});
 });
 await page.locator('[data-go=sale]').click();
 await page.context().setOffline(true);
 await page.locator('[data-scan]').click();
 await page.locator('[data-cart-feedback]').getByText(/آخر إضافة: علبة شاي/).waitFor();
 await page.waitForFunction(()=>scanFrames>=5);
 assert.equal(await page.locator('.op-stepper b').innerText(),'1');
 await page.evaluate(()=>scanCode='0007');
 const calculator=page.locator('.sale-quantity-edit');
 await calculator.locator('[data-edit-quick="0.5"]').click();
 await calculator.locator('[type=submit]').click();
 assert.equal(await page.evaluate(()=>cameraOpens),1);
 await page.locator('[data-camera-stage] [data-close]').click();
 await page.locator('[data-minus="0"]').click();
 assert.match(await page.locator('[data-measured]').innerText(),/0\.5/);
 await page.locator('[data-new-sale]').click();
 await page.getByText('علّق وابدأ',{exact:true}).click();
 await page.locator('[data-held]').click();
 await page.locator('[data-resume]').click();
 await page.locator('[data-sale-payment]').click();
 assert.equal(await page.locator('[name=discount]').isDisabled(),true);
 await page.locator('[data-discount-enabled]').check();
 await page.locator('[name=discount]').fill('1');
 await page.locator('[data-split]').click();
 await page.locator('[name=src-cash]').fill('2');
 await page.getByRole('button',{name:'رجوع',exact:true}).last().click();
 await page.locator('[data-split]').click();
 assert.equal(await page.locator('[name=src-cash]').inputValue(),'2');
 await page.locator('[name=src-bank]').fill('3');
 assert.match(await page.locator('[data-split-paid]').innerText(),/^5/);
 assert.match(await page.locator('[data-split-debt]').innerText(),/^4/);
 assert.match(await page.locator('[data-split-hint]').innerText(),/اختر الزبون/);
 await page.locator('[name=customer]').selectOption('customer');
 await page.getByText('حفظ طريقة الدفع',{exact:true}).click();
 await page.locator('[data-finish]').evaluate(button=>{button.click();button.click();});
 await page.getByText('حُفظت المبيعة · بانتظار المزامنة',{exact:true}).waitFor();
 assert.match(await page.locator('.op-done').innerText(),/دفع جزئي/);
 const rows=await page.evaluate(()=>JSON.parse(localStorage.getItem('owner-path-v2:'+project)).offline_trade.payload.sales);
 assert.equal(rows.length,1);
 assert.deepEqual(rows[0].values.payments,[{account_id:'cash',amount:'2'},{account_id:'bank',amount:'3'}]);
 assert.equal(rows[0].values.items[0].quantity,'0.5');
 assert.equal(rows[0].values.customer_id,'customer');
 assert.equal(rows[0].values.discount,'1');
 assert.deepEqual(errors,[]);
 console.log('PASS Edge: weighted sale, held cart, split payment draft, discount and offline partial-debt acknowledgement');
 await page.close();
 const checkout=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 checkout.setDefaultTimeout(9000);
 checkout.on('pageerror',error=>errors.push(error.message));
 await checkout.route('**/*',route=>new URL(route.request().url()).origin===server.origin?route.continue():route.abort());
 await checkout.goto(server.origin+'/styles.css');
 await checkout.setContent('<html dir="rtl"><head><link rel="stylesheet" href="/styles.css"></head><body><main id="app"></main></body></html>');
 await checkout.evaluate(async()=>{
  const {mountOwnerPath}=await import('/owner-path-ui.js');
  const {setCurrency}=await import('/ui.js');setCurrency('JOD');
  const project='11111111-1111-4111-8111-111111111111';
  const stock={product:{id:'p',name:'صنف مؤكد',barcode:'078',base_unit:'قطعة',quantity_pieces:'4',default_sale_price:'10'},source_token:'original',purchased:true};
  const cash={id:'cash',name:'النقد',type:'cash',balance:'0'};
  const state={project_id:project,accounting_version:2,revision:1,opening_locked:true,collection_bridge:1,debt_action_bridge:1,payment_composition_bridge:1,stock:{products:[stock]},money:{accounts:[cash]}};
  let contact,debt=0,attempt=0;
  const history={customer_payments:[],debt_actions:[]};
  window.posted=[];window.notices=[];
  const api={config:{url:'https://fixture.invalid'},request:async path=>path.includes('customers')&&contact?[contact]:[],
   createCustomer:async(_id,value)=>(contact={...value,active:true}),
   allRows:async table=>structuredClone(history[table]||[]),
   rpc:async(name,p)=>{
    if(name==='claim_sharikx2_device_control_v1')return {is_active:true};
    if(name==='get_sharikx2_debt_balances_v2')return {customers:contact?[{...contact,calculated_debt:debt}]:[],customer_debt:debt,suppliers:[],supplier_debt:0};
    if(p.p_action==='state')return structuredClone(state);
    const {values,request_id}=p.p_payload;posted.push({name:p.p_action,values,request_id});
    if(p.p_action==='sale'){
     if(++attempt===1){stock.source_token='refreshed';state.revision++;throw Object.assign(Error('STOCK_SOURCE_CHANGED'),{status:400});}
     debt=6;stock.product.quantity_pieces='3';cash.balance='4';
     return {...state,status:'confirmed',request_id,action:'sale',total:10,paid_amount:4,debt_amount:debt};
    }
    if(p.p_action==='collect_customer'){
     debt=3;cash.balance='7';
     history.customer_payments.push({id:'payment',customer_id:contact.id,amount:3,account:{name:cash.name}});
     return {...state,status:'confirmed',request_id,action:p.p_action,amount:3,remaining_debt:debt};
    }
    if(p.p_action==='debt_action'){
     debt=1;
     history.debt_actions.push({id:'writeoff',kind:'writeoff',from_customer_id:contact.id,amount:2,reason:values.reason});
     return {...state,status:'confirmed',request_id,action:p.p_action};
    }
    throw Error('Unexpected action '+p.p_action);
   }};
  mountOwnerPath({app:document.querySelector('#app'),api,project:{id:project,name:'محل',currency:'JOD'},notice:message=>notices.push(message)});
 });
 await checkout.locator('[data-go=sale]').click();
 await checkout.locator('[name=q]').fill('078');
 await checkout.locator('[data-search] [type=submit]').click();
 await checkout.locator('[data-sheet-action="0"]').click();
 await checkout.locator('[data-sale-payment]').click();
 await checkout.locator('[data-split]').click();
 await checkout.locator('[name=src-cash]').fill('4');
 await checkout.locator('[data-split-new-customer]').click();
 await checkout.locator('[name=name]').fill('زبون جديد');
 await checkout.locator('[name=phone]').fill('0591234567');
 await checkout.locator('[data-sheet-action="0"]').click();
 await checkout.locator('[name=src-cash]').waitFor();
 assert.equal(await checkout.locator('[name=src-cash]').inputValue(),'4');
 assert.match(await checkout.locator('[data-split-debt]').innerText(),/^6.*د\.أ/s);
 await checkout.getByText('حفظ طريقة الدفع',{exact:true}).click();
 await checkout.locator('[data-split]').click();
 await checkout.locator('[name=src-cash]').fill('5');
 await checkout.getByRole('button',{name:'رجوع',exact:true}).last().click();
 await checkout.locator('[data-finish]').click();
 await checkout.getByText(/راجع مسودة الدفع المقسّم/).waitFor();
 assert.equal(await checkout.evaluate(()=>posted.length),0);
 await checkout.locator('[data-split]').click();
 await checkout.locator('[name=src-cash]').fill('4');
 await checkout.getByText('حفظ طريقة الدفع',{exact:true}).click();
 await checkout.locator('[data-finish]').click();
 await checkout.getByText(/السلة محفوظة/).waitFor();
 assert.equal(await checkout.locator('[data-edit="0"]').count(),1);
 await checkout.locator('[data-refresh]').click();
 await checkout.getByText('راجعت الكميات، أكمل',{exact:true}).click();
 await checkout.locator('[data-sale-payment]').click();
 await checkout.locator('[data-finish]').click();
 await checkout.locator('[data-a=cashier]').click();
 await checkout.locator('[data-debts=customers]').click();
 await checkout.locator('[data-customer-ledger]').click();
 const ledger=checkout.locator('.owner-customer-ledger');
 assert.match(await ledger.locator('.debt-ledger-summary').innerText(),/6/);
 await ledger.locator('[data-ledger-collect]').click();
 await checkout.locator('[name=amount]').fill('3');
 await checkout.locator('[data-sheet-action="0"]').click();
 await checkout.locator('[data-sheet-action="0"]').click();
 await ledger.getByText('تسديد دفعة',{exact:true}).last().waitFor();
 await ledger.getByText('تفاصيل الدفعة',{exact:true}).click();
 assert.match(await checkout.locator('.customer-payment-details').innerText(),/النقد/);
 await checkout.locator('[data-close-payment]').click();
 await ledger.locator('[data-ledger-writeoff]').click();
 await checkout.locator('[name=amount]').fill('2');
 await checkout.locator('[name=reason]').fill('تعذر التحصيل');
 assert.match(await checkout.locator('[data-writeoff-remaining]').innerText(),/1/);
 await checkout.locator('[data-sheet-action="0"]').click();
 await ledger.getByText('شطب دين — خسارة مسجلة',{exact:true}).waitFor();
 const result=await checkout.evaluate(()=>({posted,notices}));
 assert.deepEqual(result.posted.map(row=>row.name),['sale','sale','collect_customer','debt_action']);
 assert.notEqual(result.posted[0].request_id,result.posted[1].request_id);
 assert.equal(result.posted[1].values.items[0].source_token,'refreshed');
 assert.equal(result.posted[2].values.account_id,'cash');
 assert.equal(result.posted[3].values.kind,'writeoff');
 assert.match(result.notices.join(' '),/تم تسجيل دفعة/);
 assert.deepEqual(errors,[]);
 await checkout.close();
 console.log('PASS Edge: new customer in split checkout, saved cart after stock rejection, successful retry after refresh, collection and writeoff in the same ledger');
}finally{await browser.close();await server.close();}
