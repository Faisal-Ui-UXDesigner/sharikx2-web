// Local synthetic browser checks. No live accounts, auth identities or financial writes.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {startPreviewServer} from '../scripts/preview-server.mjs';
const require=createRequire(import.meta.url);
const {chromium,webkit}=require('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await (process.argv.includes('--webkit')?webkit.launch():chromium.launch({headless:true,channel:'msedge'}));
const preview=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Hebron',serviceWorkers:'block'});
const page=await context.newPage(),errors=[],calls=[];
const setDate=(field,value)=>page.locator(field).evaluate((input,date)=>{
  input.value=date;input.dispatchEvent(new Event('change',{bubbles:true}));
},value);
const deviceId='web-v1-22222222-2222-4222-8222-222222222222';
await page.addInitScript(id=>localStorage.setItem('sharikx2-device:v1:'+encodeURIComponent('https://fixture.invalid'),id),deviceId);
page.on('pageerror',error=>errors.push(error.message));
let active=false,slow=false,malformedDebt=false;
let holdFinance=false,onFinanceStarted,releaseFinance;
const product={id:'viewer-item',name:'صنف مشترك',category:'مشروبات',barcode:'5900001',quantity:4,quantity_pieces:4,unit:'piece',sale_price:4,cost_price:2,weighted_unit_cost:2,active:true};
const finance={revision:7,state:{revenues:[{id:'cashier-0',date:'2026-10-01',amount:999},{id:'cashier-46',date:'2026-10-02',amount:999}],
  entries:[{date:'2026-10-01',expenses:3}],
  partners:[{id:'partner-1',name:'شريك الاختبار',capital:100,share:60,active:true}],
  expenses:[{date:'2026-10-01',type:'مشتريات',amount:40},{sharikx2ExpenseId:'wage',date:'2026-10-01',type:'يوميات',amount:999},
    {sharikx2ExpenseId:'expense',date:'2026-10-01',type:'مصروفات',amount:999},
    {sharikx2ExpenseId:'rent',date:'2026-10-02',type:'مصروفات',amount:999}]}};
await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.pathname==='/config.js')return route.fulfill({contentType:'text/javascript',body:'window.SHARIKX2_CONFIG={url:"https://fixture.invalid",publicKey:"fixture-public"};'});
  if(url.origin===preview.origin)return route.continue();
  if(url.host!=='fixture.invalid')return route.abort();
  calls.push(url.pathname+url.search);
  let data;
  if(url.pathname==='/auth/v1/signup')data={access_token:'fixture-token',refresh_token:'fixture-refresh',expires_in:3600};
  else if(url.pathname.endsWith('/restore_sharikx2_owner_project_v2')||url.pathname.endsWith('/join_sharikx2_project_v1'))data={id:'11111111-1111-4111-8111-111111111111',name:'مشروع اختبار محلي',project_number:83733,currency:'JOD',subscription_status:active?'active':'trial'};
  else if(url.pathname.endsWith('/sharikx2_project_accounting_mode_v1'))data={project_id:'11111111-1111-4111-8111-111111111111',accounting_version:1,enabled:false};
  else if(url.pathname==='/rest/v1/sharikx2_projects'){
    assert.equal(request.method(),'GET');assert.equal(url.searchParams.get('id'),'eq.11111111-1111-4111-8111-111111111111');
    assert.ok(['id,created_at','id,name,share_pin,subscription_status,subscription_expires_at,archived_at','id,name,project_number,currency,subscription_status,subscription_expires_at'].includes(url.searchParams.get('select')));
    data=[{id:'11111111-1111-4111-8111-111111111111',name:'مشروع اختبار محلي',currency:'JOD',project_number:83733,share_pin:'1234',subscription_status:active?'active':'trial',subscription_expires_at:null,archived_at:null,created_at:'2026-09-01T00:00:00Z'}];
  }
  else if(url.pathname==='/rest/v1/sharikx2_products'){
    assert.equal(request.method(),'GET');assert.equal(url.searchParams.get('project_id'),'eq.11111111-1111-4111-8111-111111111111');assert.equal(url.searchParams.get('active'),'eq.true');data=url.searchParams.get('select')==='*'?[product]:[];
  }
  else if(url.pathname.endsWith('/get_sharikx2_financial_summary_v2'))data={net_project_value:120,liquidity:50,inventory_cost:63,customer_debt:12,supplier_debt:5,accounts:[{id:'cash',name:'النقد',balance:50}]};
  else if(url.pathname.endsWith('/get_sharikx2_debt_balances_v2'))data=malformedDebt?{customers:[],customer_debt:null}:{customer_debt:12.345,supplier_debt:5,customers:[{id:'debtor',name:'Test <img src=x>',phone:'0590000000',calculated_debt:'12.345'},{id:'settled',name:'مسدد',calculated_debt:'0.009'}],suppliers:[{id:'supplier-fixture',name:'مورد اختبار',calculated_debt:5}]};
  else if(url.pathname.endsWith('/get_sharikx2_supplier_history_v1'))data={supplier:{id:'supplier-fixture',project_id:'11111111-1111-4111-8111-111111111111',name:'مورد اختبار',opening_debt:5},purchases:[],payments:[],old_debts:[{id:'old-fixture',amount:5,description:'رصيد سابق',created_at:'2026-10-01T10:00:00Z'}],credits:[],purchase_returns:[],allocation_snapshot:{version:1,allocations:[]}};
  else if(['/rest/v1/sharikx2_account_movements','/rest/v1/sharikx2_customer_payments','/rest/v1/sharikx2_sale_items','/rest/v1/sharikx2_debt_actions'].includes(url.pathname))data=[];
  else if(url.pathname==='/rest/v1/sharikx2_supplier_old_debts')data=[{id:'old-fixture',amount:5,description:'رصيد سابق',created_at:'2026-10-01T10:00:00Z'}];
  else if(url.pathname==='/rest/v1/sharikx2_supplier_credit_refunds'){
    assert.equal(request.method(),'GET');assert.equal(url.searchParams.get('project_id'),'eq.11111111-1111-4111-8111-111111111111');assert.equal(url.searchParams.get('supplier_id'),'eq.supplier-fixture');data=[];
  }
  else if(['/rest/v1/sharikx2_supplier_payments','/rest/v1/sharikx2_supplier_credits'].includes(url.pathname))data=[];
  else if(url.pathname.endsWith('/get_sharikx2_financial_activity_v2'))data={sales:50,purchases:40,expenses:3,cash_in:50,cash_out:43,movements:[{account_id:'cash',account_name:'النقد',direction:'in',amount:50,movement_type:'sale',occurred_at:'2026-10-01T10:00:00Z'}]};
  else if(url.pathname.endsWith('/get_sharikx2_finance_state_v1')){
    if(slow)await new Promise(resolve=>setTimeout(resolve,250));data=finance;
  }
  else if(url.pathname==='/rest/v1/sharikx2_sales'){
    if(holdFinance){holdFinance=false;onFinanceStarted();await new Promise(resolve=>{releaseFinance=resolve;});}
    if(slow)await new Promise(resolve=>setTimeout(resolve,250));
    const offset=Number(url.searchParams.get('offset'));
    data=[...Array.from({length:45},(_,i)=>({id:String(i),sale_number:i,status:'debt',created_at:'2026-10-01T12:00:00Z',debt_amount:1,total:i===0?32:2,cost_total:1,customer_id:'debtor',payment_account_id:null,returns:[]})),
      {id:'46',sale_number:46,status:'paid',created_at:'2026-10-02T12:00:00Z',debt_amount:0,total:30,cost_total:10,returns:[]}].filter(row=>(!url.searchParams.has('id')||'eq.'+row.id===url.searchParams.get('id'))&&(!url.searchParams.has('customer_id')||'eq.'+row.customer_id===url.searchParams.get('customer_id'))).slice(offset,offset+20);
  }else if(url.pathname==='/rest/v1/sharikx2_purchases')data=url.searchParams.has('supplier_id')?[]:[{id:'purchase',invoice_number:1,status:'received',total:40,purchased_at:'2026-10-01T12:00:00Z',created_at:'2026-10-01T12:00:00Z',returns:[],payments:[{amount:10}],credits:[{amount:5}]}];
  else if(['/rest/v1/sharikx2_debt_writeoffs','/rest/v1/sharikx2_purchase_returns'].includes(url.pathname))data=[];
  else if(url.pathname==='/rest/v1/sharikx2_expenses')data=[
    {id:'expense',category:'operating_expense',amount:7,occurred_at:'2026-10-01T10:00:00Z',created_at:'2026-10-01T10:00:00Z',description:'<img src=x onerror=alert(1)>'},
    {id:'wage',category:'daily_wage',amount:10,occurred_at:'2026-10-01T10:00:00Z',created_at:'2026-10-01T10:00:00Z'},
    {id:'rent',category:'operating_expense',amount:50,occurred_at:'2026-10-02T10:00:00Z',created_at:'2026-10-02T10:00:00Z'}];
  else if(url.pathname==='/rest/v1/sharikx2_device_control')data=[{project_id:'11111111-1111-4111-8111-111111111111',active_device_id:deviceId,active_device_name:'متصفح الاختبار',generation:1,last_seen_at:'2026-10-14T14:08:00Z',requested_device_id:null,requested_device_name:null,requested_at:null}];
  else throw new Error(`Unexpected synthetic request ${url.pathname}`);
  await route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
});
try{
  await page.goto(preview.origin);
  await page.locator('[data-login]').click();
  await page.locator('[data-phone-country]').selectOption('PS');
  await page.locator('input[name=phone]').fill('0590000000');
  await page.locator('input[name=password]').fill('1234');
  await page.getByRole('button',{name:'دخول',exact:true}).click();
  await page.locator('[data-page=reports]').click();
  await setDate('[data-start]','2026-10-01');
  await page.waitForFunction(()=>document.querySelector('[data-customer-debt]')?.textContent.includes('120'));
  assert.match(await page.locator('.report-net').innerText(),/58.*د\.أ/s);
  assert.equal(await page.locator('[data-report-operation]').count(),48);
  assert.equal(await page.locator('[data-report-operation] img').count(),0);
  assert.match(await page.locator('[data-report-rows]').innerText(),/<img src=x/);
  await page.getByRole('button',{name:'فترة',exact:true}).click();
  await setDate('[data-end]','2026-10-02');
  await page.waitForFunction(()=>document.querySelectorAll('[data-report-operation]').length===50);
  assert.match(await page.locator('.report-net').innerText(),/28.*د\.أ/s);
  await page.locator('[data-type]').selectOption({label:'المشتريات'});
  await page.waitForFunction(()=>document.querySelectorAll('[data-report-operation]').length===1);
  assert.match(await page.locator('.report-net').innerText(),/28.*د\.أ/s);
  await mkdir('tests/screenshots',{recursive:true});
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:'tests/screenshots/reports-mobile.png',fullPage:true});
  const overflowing=await page.evaluate(()=>[...document.querySelectorAll('*')].filter(node=>{const r=node.getBoundingClientRect();return r.width&& (r.left < -1 || r.right > innerWidth+1);}).map(node=>({tag:node.tagName,class:node.className,width:node.getBoundingClientRect().width})).slice(0,15));
  assert.deepEqual(overflowing,[],'No content may overflow the mobile viewport: '+JSON.stringify(overflowing));
  // A stale response must not overwrite the next screen or day.
  slow=true;
  await setDate('[data-start]','2026-10-03');
  await setDate('[data-start]','2026-10-01');
  await page.waitForFunction(()=>document.querySelector('.report-net')?.textContent.includes('28'));
  slow=false;
  await page.locator('[data-page=accounts]').click();
  await page.locator('[data-home-statistics]').waitFor();
  await page.locator('.account-details>summary').click();
  await page.getByRole('heading',{name:'الحسابات المالية',exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'حفظ العملة',exact:true}).count(),1);
  await page.locator('[data-page=partners]').click();
  await page.locator('.partner-secondary>summary').click();
  await page.locator('[data-edit-partner="partner-1"]').waitFor();
  assert.equal(await page.locator('[data-edit-partner]').count(),1);
  await page.locator('[data-page=cashier]').click();
  await page.locator('[data-customers]').click();
  await page.locator('[data-person="debtor"]').waitFor();
  assert.equal(await page.locator('[data-person]').count(),1);
  assert.equal(await page.locator('[data-collect]').count(),1);
  assert.equal(await page.locator('[data-add-customer]').count(),1);
  assert.equal(await page.locator('[data-edit-customer="debtor"]').count(),1);
  await page.locator('[data-debt-back]').click();await page.locator('[data-suppliers]').click();
  await page.locator('.debt-directory-manage>summary').click();
  await page.locator('[data-new-purchase]').waitFor();
  assert.equal(await page.locator('[data-new-purchase]').count(),1);
  await page.locator('[data-open-person="supplier-fixture"]').click();
  await page.locator('[data-old-debt]').waitFor();
  assert.match(await page.locator('dialog .details').innerText(),/رصيد سابق/);
  await page.locator('dialog [data-close]').click();
  await page.locator('[data-debt-back]').click();await page.locator('[data-customers]').click();
  await page.locator('[data-person="debtor"]').waitFor();
  assert.equal(await page.locator('#rows img').count(),0);
  await page.locator('#search').fill('  TEST  ');
  assert.equal(await page.locator('[data-person]').count(),1);
  await page.locator('#search').fill('');
  await page.locator('[data-tab=archive]').click();
  assert.equal(await page.locator('[data-person="settled"]').count(),1);
 assert.equal(await page.locator('[data-debt-summary]').getAttribute('hidden'),'');
  assert.equal(await page.locator('[data-collect]').count(),0);
  malformedDebt=true;
  await page.locator('[data-debt-back]').click();await page.locator('[data-customers]').click();
  await page.getByRole('alert').waitFor();assert.match(await page.getByRole('alert').innerText(),/تعذر قراءة بيانات الديون/);
  malformedDebt=false;await page.locator('[data-debt-retry]').click();
  await page.locator('[data-person="settled"]').waitFor();
  assert.equal(await page.locator('[data-tab=archive]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-tab=active]').click();
  await page.locator('[data-person="debtor"]').waitFor();
  // Android viewer starts on accounts and sees four read-only destinations.
  await page.locator('[data-debt-back]').click();
  await page.locator('[data-menu]').click();await page.locator('[data-logout]').click();
  await page.reload();
  await page.locator('[data-viewer]').click();
  await page.locator('input[name=pin]').fill('1234');
  await page.getByRole('button',{name:'دخول للاطلاع',exact:true}).click();
  await page.locator('[data-viewer-accounts]').waitFor();
  const joinCall=calls.findIndex(path=>path.endsWith('/join_sharikx2_project_v1'));
  assert.deepEqual(await page.locator('nav button').evaluateAll(nodes=>nodes.map(node=>node.dataset.page)),['accounts','products','partners','reports']);
  assert.equal(await page.locator('[data-sale],[data-expense],[data-purchase]').count(),0);
  await page.locator('[data-home-statistics]').waitFor();
  await page.locator('[data-viewer-month] summary').waitFor();
  await page.locator('[data-viewer-profit="partner-1"]').waitFor();
  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('.account-details>summary').click();
  await page.getByRole('heading',{name:'الحسابات المالية',exact:true}).waitFor();
  assert.equal(await page.locator('[data-home-transfer]').count(),0);
  await page.locator('[data-customers]').click();
  await page.locator('[data-person="debtor"]').waitFor();
  assert.equal(await page.locator('[data-collect],[data-add-customer],[data-edit-customer]').count(),0);
  await page.locator('[data-debt-back]').click();
  await page.locator('[data-page=products]').click();
  await page.locator('[data-inventory-row="viewer-item"]').waitFor();
  await page.locator('[data-inventory-search]').fill('5900001');
  await page.locator('[data-inventory-row="viewer-item"]').waitFor();
  assert.equal(await page.locator('[data-inventory-add],[data-category-settings],[data-edit-product]').count(),0);
  await page.locator('[data-page=partners]').click();
  await page.getByText('شريك الاختبار',{exact:true}).first().waitFor();
  assert.equal(await page.locator('[data-edit-partner],[data-add-partner],[data-edit-retention]').count(),0);
  await page.locator('[data-page=reports]').click();
  await page.locator('[data-mode=range]').click();
  await setDate('[data-start]','2026-10-01');
  await setDate('[data-end]','2026-10-02');
  await page.locator('[data-report-filter]').click();
  await page.locator('[data-filter="صافي الربح"]').click();
  await page.waitForFunction(()=>document.querySelector('.report-net')?.textContent.includes('28'));
  await page.locator('[data-report-operation]').first().click();
  await page.locator('.native-report-movement-dialog').waitFor();
  assert.equal(await page.locator('[data-return]').count(),0);
  await page.locator('[data-close-movement]').click();
  await page.locator('[data-report-operation]').filter({hasText:'مبيعة #1'}).first().click();
  await page.locator('[data-open-ledger]').click();
  const linkedLedger=page.locator('.native-report-movement-dialog dialog');
  await linkedLedger.locator('[data-customer-movements]').waitFor();
  assert.match(await linkedLedger.innerText(),/الرصيد الحالي/);
  await linkedLedger.locator('[data-close]').click();
  await page.locator('[data-close-movement]').click();
  assert.equal(await page.locator('[data-start]').inputValue(),'2026-10-01');
  assert.match(await page.locator('[data-report-filter]').innerText(),/صافي الربح/);
  const started=new Promise(resolve=>{onFinanceStarted=resolve;});holdFinance=true;
  await setDate('[data-start]','2026-10-04');await started;
  await page.locator('[data-menu]').click();await page.locator('[data-leave-shared]').click();await page.locator('[data-confirm-leave]').click();
  const completed=page.waitForResponse(response=>new URL(response.url()).pathname==='/rest/v1/sharikx2_sales');
  releaseFinance();await completed;
  await page.locator('[data-login]').waitFor();
  assert.equal(await page.locator('.report-net').count(),0);
  assert.equal(await page.evaluate(()=>Object.keys(sessionStorage).some(key=>key.startsWith('sharikx2-auth:'))),true);
  assert.ok(joinCall>=0);
  assert.ok(!calls.slice(joinCall+1).some(path=>/accounting_mode|device_control|inventory_preferences|\/save_/.test(path)),calls.slice(joinCall+1).join('\n'));
  assert.equal(errors.length,0,errors.join('; '));
  assert.ok(calls.some(path=>path.includes('offset=40')));
  console.log('PASS: owner/viewer reports, pagination, currency, filters, stale responses, logout during pending reads, safe text and mobile layout');
}finally{await browser.close();await preview.close();}
