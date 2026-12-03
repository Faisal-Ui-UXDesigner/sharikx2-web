import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {startPreviewServer} from '../scripts/preview-server.mjs';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({headless:true,channel:'msedge'}),server=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));await page.route('**/*',route=>new URL(route.request().url()).origin===server.origin?route.continue():route.abort());
 async function mount(options={}){
  await page.goto(server.origin+'/styles.css');await page.setContent('<html dir="rtl"><head><link rel="stylesheet" href="/styles.css"></head><body><main id="fixture"></main></body></html>');
  await page.evaluate(async options=>{
   window.id='11111111-1111-4111-8111-111111111111';window.creates=0;window.saves=0;window.restores=0;window.opened=[];window.finance=options.finance||{revision:0,state:null,capital_posted:0};
   window.api={createProject:async()=>{creates++;if(options.unknown)throw Error('lost creation response');return {id,name:'مشروع تجريبي'};},financeState:async()=>structuredClone(finance),saveFinanceState:async(project,state,revision)=>{saves++;if(options.forbidSave)throw Error('must not dispatch seed');if(revision!==0||finance.revision!==0)throw Error('conflict');finance={revision:1,state:structuredClone(state),capital_posted:100.25};if(options.lostSeed)throw Error('lost seed response');return {revision:1};},summary:async()=>({liquidity:100.25,accounts:[{id:'22222222-2222-4222-8222-222222222222',type:'cash',name:'الكاش',balance:100.25}]}),restore:async()=>{restores++;return {id,name:'مشروع تجريبي'};}};
   window.mount=async storage=>(await import('/onboarding.js')).openOnboarding({app:document.querySelector('#fixture'),api,storage:storage??sessionStorage,onOpen:(project,role)=>opened.push({id:project.id,role})});await mount();
  },options);
 }
 async function simulateOldAttempt(message){
  const failure=await page.evaluate(async()=>{
   const {createOnboardingCreation}=await import('/onboarding-creation.js');
   const operation=createOnboardingCreation({api,storage:sessionStorage});
   try{
    await operation.run({name:'مشروع تجريبي',phone:'0591234567',country:'PS',password:'4321',state:{
     partners:[{id:'33333333-3333-4333-8333-333333333333',name:'شريك تجريبي',capital:100.25,share:80}]
    }});
    return '';
   }catch(error){return error.message;}
  });
  assert.match(failure,message);
 }
 // An old session can already contain a journal when the current UI starts.
 await mount({lostSeed:true});await simulateOldAttempt(/lost seed/);
 assert.equal(await page.evaluate(()=>creates),1);assert.equal(await page.evaluate(()=>saves),1);
 assert.equal(await page.evaluate(()=>finance.state.partners[0].share),80);
 const saved=await page.evaluate(()=>structuredClone(finance));assert.doesNotMatch(await page.evaluate(()=>sessionStorage.getItem('sharikx2-pending-onboarding')),/"password"|"0591234567"|"4321"/);
 await page.reload();await mount({finance:saved,forbidSave:true});await page.locator('[data-create]').click();assert.equal(await page.locator('[name=share-0]').inputValue(),'80');assert.equal(await page.locator('[name=share-0]').isDisabled(),true);await page.locator('[data-step] .primary').click();await page.locator('[name=target-0]').waitFor();assert.equal(await page.evaluate(()=>creates+saves),0);assert.equal(await page.evaluate(()=>sessionStorage.length),0);
 // Same pending request may also be verified through the owner login path.
 await page.evaluate(()=>sessionStorage.clear());await mount({lostSeed:true});await simulateOldAttempt(/lost seed/);
 const loginState=await page.evaluate(()=>structuredClone(finance));await page.reload();await mount({finance:loginState,forbidSave:true});await page.locator('[data-login]').click();await page.locator('[data-phone-country]').selectOption('PS');await page.locator('[name=phone]').fill('0591234567');await page.locator('[name=password]').fill('1234');await page.locator('form .primary').click();await page.waitForFunction(()=>opened.length===1);assert.equal(await page.evaluate(()=>saves+creates),0);assert.equal(await page.evaluate(()=>restores),1);assert.equal(await page.evaluate(()=>sessionStorage.length),0);
 // Ambiguous creation is never silently re-created or used to seed an existing project.
 await page.evaluate(()=>sessionStorage.clear());await mount({unknown:true});await simulateOldAttempt(/lost creation/);assert.equal(await page.evaluate(()=>creates),1);
 await page.reload();await mount({unknown:true,forbidSave:true});await page.locator('[data-create]').click();assert.match(await page.locator('[role=alert]').innerText(),/غير مؤكدة/);assert.equal(await page.evaluate(()=>creates+saves),0);await page.locator('[data-login]').click();await page.locator('[data-phone-country]').selectOption('PS');await page.locator('[name=phone]').fill('0591234567');await page.locator('[name=password]').fill('1234');await page.locator('form .primary').click();await page.waitForFunction(()=>opened.length===1);assert.equal(await page.evaluate(()=>saves),0);assert.equal(await page.evaluate(()=>sessionStorage.length),1);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
 console.log('PASS: legacy onboarding pending seed, actual reload/read-only original verification, owner-login recovery, ambiguous creation no replay/no existing-project seed, secret-free journal and mobile RTL');
}finally{await browser.close();await server.close();}
