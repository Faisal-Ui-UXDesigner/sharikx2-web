import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {startPreviewServer} from '../scripts/preview-server.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({headless:true,channel:'msedge'});
const server=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});

try {
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>new URL(route.request().url()).origin===server.origin?route.continue():route.abort());
 await page.goto(server.origin+'/styles.css');
 await page.setContent('<html dir="rtl"><head><link rel="stylesheet" href="/styles.css"></head><body><main id="fixture"></main></body></html>');
 await page.evaluate(async()=>{
  window.calls=[];
  window.opened=[];
  let moneyPreview;
  const api={
   config:{url:'https://fixture.invalid'},request:async()=>[],
   async rpc(name,payload){
    calls.push({name,payload});
    if(name==='sharikx2_opening_creation_status_v1')return {status:'not_found'};
    if(name==='sharikx2_create_opening_project_v1'){
     const id='11111111-1111-4111-8111-111111111111';
     return {status:'created',accounting_version:2,request_id:payload.p_request,project_id:id,project:{id,name:payload.p_name}};
    }
    if(name==='claim_sharikx2_device_control_v1')return {is_active:true};
    if(name==='sharikx2_owner_path_v1')return {project_id:payload.p_project,accounting_version:2,opening_locked:false};
    const state={project_id:payload.p_project,accounting_version:2,revision:1,source_token:'opening',confirmed:[],
      accounts:[{id:'cash',name:'كاش',type:'cash'},{id:'bank',name:'بنك',type:'bank'}]};
    if(name==='sharikx2_opening_money_state_v1'||name==='sharikx2_save_opening_money_draft_v1')return state;
    if(name==='sharikx2_opening_money_request_status_v1')return moneyPreview?{status:'prepared',preview:moneyPreview}:{status:'not_found'};
    if(name==='sharikx2_prepare_opening_money_v1'){
     moneyPreview={...state,request_id:payload.p_request,review_token:'a'.repeat(64),accounts:[]};
     throw Error('انقطع الرد أثناء تجهيز المراجعة');
    }
    throw Error('Unexpected call '+name);
   }
  };
  const {openOnboarding}=await import('/onboarding.js');
  const {mountOwnerPath}=await import('/owner-path-ui.js');
  const app=document.querySelector('#fixture');
  openOnboarding({app,api,onOpen:(project,role,options)=>{
   opened.push({project,role,options});
   mountOwnerPath({app,api,project,...options});
  }});
 });
 await page.locator('[data-create]').click();
 await page.locator('[data-phone-country]').selectOption('PS');
 const form=page.locator('[data-entry-form]');
 await form.locator('[data-entry-business]').click();
 await page.getByRole('option',{name:'دكانة',exact:true}).click();
 await form.locator('[name=name]').fill('مشروع تجريبي');
 await form.locator('[name=phone]').fill('059123456');
 await form.locator('[name=password]').fill('4321');
 await form.locator('[name=confirm]').fill('4321');
 assert.equal(await form.locator('button[type=submit]').isDisabled(),true);
 assert.equal(await form.locator('[name=phone]').evaluate(input=>input.checkValidity()),false);
 assert.equal(await page.evaluate(()=>calls.length),0);
 await form.locator('[name=phone]').fill('٠٥٩١٢٣٤٥٦٧');
 await form.locator('[name=confirm]').fill('1234');
 assert.equal(await form.locator('button[type=submit]').isDisabled(),true);
 assert.match(await page.locator('[role=alert]').innerText(),/غير متطابقين/);
 assert.equal(await page.evaluate(()=>calls.length),0);
 await form.locator('[name=confirm]').fill('4321');
 await form.evaluate(element=>{
  element.requestSubmit();
  element.requestSubmit();
 });
 await page.waitForFunction(()=>opened.length===1);
 const {calls,opened,journals}=await page.evaluate(()=>({
  calls,opened,journals:Object.keys(localStorage).filter(key=>key.startsWith('opening-creation-v2:'))
 }));
 assert.equal(calls.filter(call=>call.name.includes('opening_creat')||call.name.includes('create_opening')).length,2);
 assert.equal(calls[0].payload.p_request,calls[1].payload.p_request);
 assert.equal(calls[1].payload.p_phone,'0591234567');
 assert.equal(opened[0].role,'owner');
 assert.equal(opened[0].project.accounting_version,2);
 assert.deepEqual(journals,[]);
 assert.equal(opened[0].options.initialPage,'money');
 assert.equal(await page.evaluate(id=>localStorage.getItem('shopBusinessType:'+id),opened[0].project.id),'grocery');
 await page.getByRole('heading',{name:'كم في حسابات المحل اليوم؟'}).waitFor();
 await page.locator('[name=acc-cash]').fill('12.50');
 await page.locator('[data-save]').click();
 await page.waitForFunction(()=>calls.some(call=>call.name==='sharikx2_save_opening_money_draft_v1'));
 const save=await page.evaluate(()=>calls.find(call=>call.name==='sharikx2_save_opening_money_draft_v1'));
 assert.deepEqual(save.payload.p_values,[{account_id:'cash',counted_amount:12.5},{account_id:'bank',counted_amount:0}]);
 await page.locator('[data-error]:not([hidden])').waitFor();
 await page.evaluate(()=>window.dispatchEvent(new Event('online')));
 await page.getByText('مراجعة أرصدة المحل',{exact:true}).waitFor();
 const requests=await page.evaluate(()=>calls.filter(call=>call.name==='sharikx2_opening_money_request_status_v1'||call.name==='sharikx2_prepare_opening_money_v1').map(call=>call.payload.p_request));
 assert.equal(requests.length,3);
 assert.equal(new Set(requests).size,1);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);
 console.log('PASS: current project registration, Palestinian phone normalization, mismatched PIN rejection, one V2 request and correct owner handoff');
}finally{
 await browser.close();
 await server.close();
}
