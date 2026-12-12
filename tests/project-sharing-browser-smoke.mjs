import {createRequire} from 'node:module';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {startPreviewServer} from '../scripts/preview-server.mjs';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'),browser=await chromium.launch({headless:true,channel:'msedge'}),server=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];page.on('pageerror',error=>errors.push(error.message));await page.route('**/*',route=>new URL(route.request().url()).origin===server.origin?route.continue():route.abort());
 const initial={id:'project',name:'<svg>',share_pin:'0123',subscription_status:'active',subscription_expires_at:'2099-01-01T00:00:00Z',archived_at:null};
 async function mount(project=initial,mode='owner'){
  await page.goto(server.origin+'/styles.css');await page.setContent('<html dir="rtl"><head><link rel="stylesheet" href="/styles.css"></head><body><main id="fixture"></main></body></html>');await page.evaluate(async({project,mode})=>{
   window.project=project;window.active=true;window.reads=0;window.writes=0;window.hold=false;window.lose=false;window.failRead=false;window.copies=[];window.shares=[];
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>copies.push(text)}});Object.defineProperty(navigator,'share',{configurable:true,value:async data=>shares.push(data.text)});
   window.api={sharingProject:async()=>{reads++;if(failRead)throw Error('sharing read failed');return structuredClone(window.project);},setSharingPin:async(id,pin)=>{writes++;if(hold)await new Promise(resolve=>window.release=resolve);window.project.share_pin=pin;if(lose)throw Error('lost share reply');return {id,share_pin:pin};}};
   const {renderProjectSharing}=await import('/project-sharing-ui.js');window.show=selected=>{document.querySelector('#fixture').innerHTML='';return renderProjectSharing({api,container:document.querySelector('#fixture'),project,mode:selected||mode,isCurrent:()=>active});};show();
  },{project,mode});
 }
 await mount();assert.equal(await page.evaluate(()=>reads),0);await page.locator('[data-open-sharing]').evaluate(button=>{button.click();button.click();});await page.waitForSelector('[data-sharing-pin]');assert.equal(await page.locator('.project-sharing-dialog').count(),1);assert.equal(await page.locator('[data-sharing-pin]').innerText(),'0123');assert.equal(await page.evaluate(()=>writes),0);await page.locator('[data-copy-sharing]').click();assert.deepEqual(await page.evaluate(()=>copies),['0123']);await page.locator('[data-share-project]').click();assert.match(await page.evaluate(()=>shares[0]),/<svg>/);assert.match(await page.evaluate(()=>shares[0]),/مشاهدة المشروع/);assert.match(await page.evaluate(()=>shares[0]),/\?join=shared/);assert.equal(await page.locator('.project-sharing-dialog svg').count(),0);
 await page.locator('[name=pin]').fill('4567');await page.locator('[data-save-sharing]').click();assert.equal(await page.locator('[data-sharing-confirmation]').count(),1);assert.match(await page.locator('[data-sharing-confirmation]').innerText(),/لا يلغي عضويات/);assert.equal(await page.evaluate(()=>writes),0);assert.equal(await page.evaluate(()=>sessionStorage.length),0);assert.equal(await page.evaluate(()=>localStorage.length),0);await page.locator('[data-back-sharing]').click();assert.equal(await page.locator('[name=pin]').inputValue(),'4567');await page.locator('[data-save-sharing]').click();await page.evaluate(()=>{hold=true;lose=true;});await page.locator('[data-confirm-sharing]').evaluate(button=>{button.click();button.click();});await page.waitForFunction(()=>writes===1);await page.keyboard.press('Escape');assert.equal(await page.locator('.project-sharing-dialog').count(),1);assert.equal(await page.locator('[data-close-sharing]').isDisabled(),true);await page.evaluate(()=>release());await page.waitForSelector('[data-verify-sharing]');assert.equal(await page.locator('[name=pin]').count(),0);assert.equal(await page.evaluate(()=>sessionStorage.length),0);
 await page.keyboard.press('Escape');await page.locator('[data-open-sharing]').click();await page.waitForSelector('[data-verify-sharing]');await page.locator('[data-verify-sharing]').evaluate(button=>{button.click();button.click();});await page.waitForSelector('[data-sharing-pin]');assert.equal(await page.locator('[data-sharing-pin]').innerText(),'4567');assert.equal(await page.evaluate(()=>writes),1);
 const saved=await page.evaluate(()=>structuredClone(project));await page.reload();await mount(saved);await page.locator('[data-open-sharing]').click();await page.waitForSelector('[data-sharing-pin]');assert.equal(await page.locator('[data-sharing-pin]').innerText(),'4567');assert.equal(await page.evaluate(()=>writes),0);assert.equal(await page.evaluate(()=>sessionStorage.length),0);await page.keyboard.press('Escape');
 await page.evaluate(()=>failRead=true);await page.locator('[data-open-sharing]').click();await page.waitForSelector('[data-retry-sharing]');await page.evaluate(()=>failRead=false);await page.locator('[data-retry-sharing]').click();await page.waitForSelector('[data-sharing-pin]');await page.locator('[name=pin]').fill('5678');await page.locator('[data-save-sharing]').click();await page.evaluate(()=>project.archived_at='2020-01-01T00:00:00Z');await page.locator('[data-confirm-sharing]').click();await page.waitForFunction(()=>document.querySelector('.project-sharing-dialog [role=alert]').textContent.includes('غير متاح'));assert.equal(await page.evaluate(()=>writes),0);assert.equal(await page.locator('[data-sharing-pin]').count(),0);await page.keyboard.press('Escape');
 await mount();await page.evaluate(async()=>{
  const {openProjectSharing}=await import('/project-sharing-ui.js');
  window.savedPin=null;window.closedPin=null;
  openProjectSharing({api,project,mode:'owner',onSaved:value=>savedPin=value.share_pin,onClose:()=>closedPin=savedPin});
 });
 await page.locator('[name=pin]').fill('0010');await page.locator('[data-save-sharing]').click();
 await page.locator('[data-confirm-sharing]').click();await page.waitForFunction(()=>savedPin==='0010');
 await page.locator('[data-close-sharing]').click();assert.equal(await page.evaluate(()=>closedPin),'0010');
 await mount({...initial,share_pin:null});await page.locator('[data-open-sharing]').click();await page.waitForSelector('[name=pin]');assert.equal(await page.locator('[data-sharing-pin]').count(),0);await page.locator('[name=pin]').fill('0001');await page.locator('[data-save-sharing]').click();assert.equal(await page.evaluate(()=>writes),0);await page.locator('[data-confirm-sharing]').click();await page.waitForSelector('[data-sharing-pin]');assert.equal(await page.locator('[data-sharing-pin]').innerText(),'0001');assert.equal(await page.evaluate(()=>writes),1);assert.equal(await page.evaluate(()=>sessionStorage.length),0);await page.keyboard.press('Escape');
 await mount({...initial,subscription_status:'free',subscription_expires_at:null});
 assert.equal(await page.locator('[data-open-sharing]').isDisabled(),false);
 assert.match(await page.locator('[data-sharing-availability]').innerText(),/الخطة المجانية والمدفوعة/);
 assert.equal(await page.evaluate(()=>reads),0);
 await page.evaluate(()=>show('viewer'));assert.equal(await page.locator('[data-open-sharing]').count(),0);
 await mount();await page.locator('[data-open-sharing]').click();await page.waitForSelector('[data-sharing-pin]');await page.evaluate(()=>{active=false;document.querySelector('#fixture').innerHTML='انتهى';});await page.waitForFunction(()=>!document.querySelector('.project-sharing-dialog'));assert.equal(await page.evaluate(()=>writes),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
 await page.unroute('**/*');
 let sharedAccess=true,joins=0,signups=0,projectReads=0,rejectPin=true;
 const methods=[];
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  const json=(value,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(value)});
  if(url.origin===server.origin){
   if(url.pathname==='/config.js')return route.fulfill({contentType:'text/javascript',body:'window.SHARIKX2_CONFIG={url:"https://share.test.invalid",publicKey:"fixture-public"};'});
   return route.continue();
  }
  if(url.host!=='share.test.invalid')return route.abort();
  methods.push([request.method(),url.pathname]);
  if(url.pathname==='/auth/v1/signup'){
   signups++;
   return json({access_token:'fixture-access',refresh_token:'fixture-refresh',expires_in:3600});
  }
  if(url.pathname.endsWith('/join_sharikx2_project_v1')){
   joins++;
   assert.deepEqual(request.postDataJSON(),{p_share_pin:'0123'});
   return rejectPin?json({message:'PROJECT_NOT_FOUND'},400):json({id:'shop',name:'مشروع مشترك',role:'viewer'});
  }
  if(url.pathname==='/rest/v1/sharikx2_projects'){
   projectReads++;
   assert.equal(url.searchParams.get('archived_at'),'is.null');
   assert.doesNotMatch(url.searchParams.get('select'),/share_pin|owner_phone/);
   return json(sharedAccess?[{id:'shop',name:'مشروع مشترك',currency:'ILS',subscription_status:'free'}]:[]);
  }
  if(url.pathname.endsWith('/get_sharikx2_financial_summary_v2'))return json({accounts:[],net_project_value:0,liquidity:0,inventory_cost:0,customer_debt:0,supplier_debt:0});
  if(url.pathname.endsWith('/get_sharikx2_financial_activity_v2'))return json({movements:[]});
  if(url.pathname.endsWith('/get_sharikx2_finance_state_v1'))return json({revision:0,state:{partners:[]}});
  return json([]);
 });
 await page.goto(server.origin+'/?join=shared');
 assert.equal(new URL(page.url()).search,'');
 await page.locator('[name=pin]').fill('0123');
 await page.locator('form button[type=submit]').click();
 await page.getByText('رمز المشاركة غير صحيح أو لم يعد متاحًا.').waitFor();
 assert.equal(projectReads,0);
 rejectPin=false;
 await page.locator('form button[type=submit]').click();
 await page.locator('[data-viewer-accounts]').waitFor();
 assert.deepEqual(await page.locator('nav button').evaluateAll(nodes=>nodes.map(node=>node.dataset.page)),['accounts','products','partners','reports']);
 await page.locator('[data-page=products]').click();
 await page.locator('[data-inventory-body]').waitFor();
 assert.equal(await page.locator('[data-menu]').count(),1);
 await page.locator('[data-page=reports]').click();
 await page.locator('[data-report-filter]').waitFor();
 await page.locator('[data-menu]').click();
 await page.locator('[data-leave-shared]').click();
 await page.locator('[data-confirm-leave]').click();
 await page.locator('[data-viewer]').click();
 await page.locator('[name=pin]').fill('0123');
 await page.locator('form button[type=submit]').click();
 await page.locator('[data-viewer-accounts]').waitFor();
 assert.equal(signups,1);
 assert.equal(joins,3);
 const readsBeforeRevoke=projectReads;
 sharedAccess=false;
 await page.locator('[data-page=products]').click();
 await page.getByText('المحل غير متاح للاطلاع. اطلب رمز مشاركة صالحًا من صاحب المحل.').waitFor();
 assert.equal(projectReads,readsBeforeRevoke+1);
 assert.equal(await page.locator('[data-page]').count(),0);
 assert.ok(!methods.some(([method,path])=>['PATCH','DELETE'].includes(method)||/device_control|\/save_/.test(path)));
 console.log('PASS: owner free/paid sharing lazy scoped read, leading-zero pin, explicit copy/native viewer invite, secret-free storage, confirmation/back without writes, duplicate/busy Escape, lost-reply reopen read-only verification and actual-reload current pin without replay, read retry/archive/free/stale cleanup, mobile viewer invitation, denied PIN, read-only navigation, local exit, and revoked access');
}finally{await browser.close();await server.close();}
