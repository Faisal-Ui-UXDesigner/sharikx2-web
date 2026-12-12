// Synthetic API only: no production login, financial writes or quota consumption.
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
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===preview.origin?route.continue():route.abort());
  await page.goto(preview.origin+'/styles.css');
  await page.setContent('<html dir="rtl" lang="ar"><head><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/native-layout.css"><link rel="stylesheet" href="/owner-path.css"></head><body><main id="app"></main><section id="fixture" class="op-app"></section></body></html>');
  await page.evaluate(async state=>{
   const {mountOwnerPath}=await import('/owner-path-ui.js'),{renderNativeReports}=await import('/native-report-ui.js'),{renderMonthlyPlan}=await import('/monthly-plan-ui.js');
   window.writes=0;window.fail=false;window.hold=false;window.active=true;
   window.usage={version:2,project_id:state.project_id,paid:false,sales_used:590,period_start:'2026-11-17T08:00:00Z',period_end:'2026-12-17T08:00:00Z',server_time:'2026-12-02T08:00:00Z',expires_at:null,plan_policy_version:3,sales_limit:600,free_partner_limit:2,products_unlimited:true,purchases_unlimited:true,suppliers_unlimited:true,customer_debts_unlimited:true,period_reports_available:true,sharing_available:true};
   window.project={id:state.project_id,name:'مشروع الاختبار',currency:'ILS'};
   window.api={config:{url:'https://fixture.invalid'},request:async()=>[],rpc:async(name,p)=>{
    if(name==='claim_sharikx2_device_control_v1')return {is_active:true};
    if(name==='sharikx2_owner_path_v1'&&p.p_action==='state')return structuredClone(state);
    writes++;throw Error('Unexpected write');
   },sharingProject:async()=>({}),rows:async()=>[],allRows:async(table)=>{
    if(fail)throw Error('قراءة مرفوضة');if(hold)await new Promise(resolve=>{window.releases??=[];releases.push(resolve);});
    if(table==='sales')return Array.from({length:61},(_,i)=>({id:'s'+i,sale_number:i,status:'completed',total:.3,cost_total:.1,created_at:'2026-12-02',customer_id:null}));
    return [];
   },planUsage:async()=>{if(fail)throw Error('قراءة مرفوضة');return structuredClone(usage);}};
   window.reportState={start:'2026-12-02',range:false};
   window.showReport=(offline=false,useCache=true)=>renderNativeReports({api,project,state:reportState,
    container:document.querySelector('#fixture'),isCurrent:()=>active,offline,
    cachedReport:useCache?window.confirmedReport:undefined,saveReport:report=>{window.confirmedReport=report;}});
   window.showPlan=()=>renderMonthlyPlan({api,projectId:project.id,container:document.querySelector('#fixture'),isCurrent:()=>active,onPlans:()=>window.upgraded=true});
   mountOwnerPath({app:document.querySelector('#app'),api,project,notice:()=>{}});
  },ownerState());
  // Actual owner navigation now reaches the server-sourced page for free and paid.
  await page.locator('[data-plans]').click();await page.locator('[data-my-subscription] [data-plan-remaining]').waitFor();
  assert.match(await page.locator('[data-my-subscription]').innerText(),/10 مبيعة متبقية/);
  await page.evaluate(()=>document.querySelector('#app').replaceChildren());
  await page.evaluate(()=>showReport());const report=page.locator('#fixture');
  assert.equal(await report.locator('[data-report-operation]').count(),50);await report.locator('[data-report-more]').click();assert.equal(await report.locator('[data-report-operation]').count(),61);
  const filterButton=report.locator('[data-report-filter]');
  await filterButton.click();assert.equal(await filterButton.getAttribute('aria-expanded'),'true');
  await page.keyboard.press('Escape');assert.equal(await filterButton.getAttribute('aria-expanded'),'false');
  assert.equal(await filterButton.evaluate(button=>document.activeElement===button),true);
  await filterButton.click();await report.locator('[data-filter="صافي الربح"]').click();
  await page.waitForFunction(()=>document.querySelector('#fixture [data-summary]').textContent.includes('تكلفة البضاعة'));
  assert.match(await report.locator('[data-report-operation]').first().innerText(),/الأثر في صافي الربح/);
  await report.locator('[data-report-operation]').first().press('Enter');
  const movement=report.locator('.native-report-movement-dialog');
  assert.match(await movement.innerText(),/التاريخ والوقت/);
  assert.match(await movement.innerText(),/الأثر في صافي الربح/);
  await movement.locator('[data-close-movement]').click();
  assert.equal(await movement.count(),0);
  for(const width of [320,390,1440]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
  await page.evaluate(()=>{fail=true;return showReport();});
  assert.match(await report.locator('.report-read-status').innerText(),/تعذّر التحديث/);
  assert.equal(await report.locator('[data-report-operation]').count(),50);
  await page.evaluate(()=>showReport(true));
  assert.match(await report.locator('.report-read-status').innerText(),/بدون إنترنت/);
  assert.equal(await report.locator('[data-report-operation]').count(),50);
  await page.evaluate(()=>showReport(false,false));assert.match(await report.locator('[role=alert]').innerText(),/قراءة مرفوضة/);assert.equal(await report.locator('[data-report-operation]').count(),0);
  await page.evaluate(()=>fail=false);await report.locator('[data-retry-report]').click();await report.locator('.report-net').waitFor();
  // A later tab render wins over a slow previous request.
  await page.evaluate(()=>{hold=true;window.old=showReport();});await page.waitForFunction(()=>releases?.length===11);
  await report.locator('[data-mode=range]').click();await page.waitForFunction(()=>releases.length===22);
  await page.evaluate(()=>{hold=false;releases.splice(11).forEach(fn=>fn());});await report.locator('.report-net').waitFor();
  await page.evaluate(async()=>{releases.forEach(fn=>fn());await old;});assert.equal(await report.locator('[data-end]').count(),1);
  await page.evaluate(()=>showPlan());assert.match(await report.innerText(),/10 مبيعة متبقية/);assert.equal(await report.locator('progress').getAttribute('value'),'10');
  for(const theme of ['light','dark']){
   await page.evaluate(async theme=>(await import('/theme.js')).createThemeController({document}).set(theme),theme);
   for(const width of [320,390,1440]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
  }
  await page.evaluate(()=>{usage.paid=true;usage.expires_at='2026-12-05T08:00:00Z';return showPlan();});assert.match(await report.innerText(),/باقي 3 يوم/);assert.equal(await report.locator('[data-plan-upgrade]').getAttribute('class'),'primary');
  await page.evaluate(()=>{usage.expires_at='2026-12-06T08:00:00Z';return showPlan();});assert.equal(await report.locator('[data-plan-upgrade]').getAttribute('class'),'outline');
  await page.setViewportSize({width:390,height:844});await mkdir('tests/screenshots/native-report-plan',{recursive:true});await page.screenshot({path:`tests/screenshots/native-report-plan/${engine}-paid.png`,fullPage:true});
  await page.evaluate(()=>{fail=true;return showPlan();});assert.equal(await report.locator('[data-plan-upgrade]').count(),0);assert.match(await report.locator('[role=alert]').innerText(),/قراءة مرفوضة/);
  await page.evaluate(()=>fail=false);await report.locator('[data-plan-retry]').click();await report.locator('[data-plan-upgrade]').waitFor();
  assert.equal(await page.evaluate(()=>writes),0);assert.deepEqual(errors,[]);
  console.log(`PASS ${engine}: owner plan navigation, free/paid usage and server-clock expiry, failed-read retry, report 50-row pagination/profit impacts/stale response, light/dark RTL 320/390/1440, zero writes`);
 }finally{await browser.close();}
}}finally{await preview.close();}
