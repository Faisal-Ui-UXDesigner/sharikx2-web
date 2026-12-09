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
  const state={project_id:project,accounting_version:2,revision:1,offline_generation:1,source_token:'project-stock',offline_actor_id:'owner',
   opening_locked:true,offline_operations_bridge:1,offline_sales_bridge:1,payment_composition_bridge:1,
   stock:{products:[{product:{id:'coffee',name:'قهوة',barcode:'0007',base_unit:'كغ',quantity_pieces:'1.5',default_sale_price:'20'},source_token:'stock',purchased:true}]},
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
 await page.locator('[name=q]').fill('0007');
 await page.locator('[data-search] [type=submit]').click();
 await page.locator('[data-weight-calculator]').click();
 const calculator=page.locator('.sale-quantity-edit');
 await calculator.locator('[data-edit-quick="0.5"]').click();
 await calculator.locator('[type=submit]').click();
 await page.locator('[data-sheet-action="0"]').click();
 assert.match(await page.locator('[data-measured]').innerText(),/0\.5/);
 await page.locator('[data-new-sale]').click();
 await page.getByText('علّق وابدأ',{exact:true}).click();
 await page.locator('[data-held]').click();
 await page.locator('[data-resume]').click();
 await page.locator('[data-sale-payment]').click();
 await page.locator('[name=discount]').fill('1');
 await page.locator('[data-split]').click();
 await page.locator('[name=src-cash]').fill('2');
 await page.getByRole('button',{name:'رجوع',exact:true}).last().click();
 await page.locator('[data-split]').click();
 assert.equal(await page.locator('[name=src-cash]').inputValue(),'2');
 await page.locator('[name=src-bank]').fill('3');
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
}finally{await browser.close();await server.close();}
