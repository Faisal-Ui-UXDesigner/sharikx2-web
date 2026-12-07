import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {startPreviewServer} from '../scripts/preview-server.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const server=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
try{for(const [engine,launch] of [['edge',()=>chromium.launch({channel:'msedge'})],['webkit',()=>webkit.launch()]]){
 const browser=await launch();
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  await page.goto(server.origin+'/styles.css');
  await page.setContent('<html lang="ar" dir="rtl"><head><link rel="stylesheet" href="/styles.css"></head><body><main id="app"></main></body></html>');
  await page.evaluate(async()=>{
   const {Api}=await import('/api.js');
   const {deviceIdentityKey}=await import('/device-control.js');
   const {renderSubscriptionPlans}=await import('/subscription-ui.js');
   const projectId='11111111-1111-4111-8111-111111111111',userId='22222222-2222-4222-8222-222222222222';
   const device='web-v1-33333333-3333-4333-8333-333333333333',url='https://fixture.invalid';
   const ownerPathDevice={projectId,mode:'owner',identityStorage:localStorage};
   const api=new Api({url,publicKey:'fixture'});
   localStorage.setItem(deviceIdentityKey(url),device);
   api.session=async()=> 'fixture';
   api.assertDeviceWrite=async(id,context)=>{if(id!==projectId||context!==ownerPathDevice)throw Error('bad device');return device;};
   window.uploads=[];window.inserts=[];window.requestRow=null;window.blockReadback=true;window.loseUpload=true;let stored;
   const network=window.fetch;
   window.fetch=async(input,options)=>{
    const dest=new URL(input,location.href);
    if(dest.origin!==url)return network(input,options);
    if(options.method==='POST'){
     uploads.push(dest.pathname);
     if(options.headers['x-upsert']!=='false'||!dest.pathname.startsWith('/storage/v1/object/payment-receipts/'+userId+'/'+projectId+'/'))throw Error('bad upload scope');
     stored=options.body;
     if(loseUpload){window.loseUpload=false;throw Error('lost upload response');}
     return new Response('',{status:200});
    }
    return stored?new Response(stored,{headers:{'Content-Type':stored.type}}):new Response('',{status:404});
   };
   api.fetch=async(path,options)=>{
    if(path==='/auth/v1/user')return {id:userId};
    const dest=new URL(path,url);
    if(dest.pathname.endsWith('/sharikx2_projects'))return [{id:projectId,project_number:'00142'}];
    if(!dest.pathname.endsWith('/sharikx2_subscription_requests'))throw Error('Unexpected API path');
    if(options.method==='POST'){
     const body=JSON.parse(options.body);inserts.push(body);
     window.requestRow={...body,created_at:'2026-12-07T12:00:00Z',reviewed_at:null};
     throw Error('lost request response');
    }
    if(!requestRow||blockReadback)return [];
    return [{...requestRow}];
   };
   api.subscriptionPaymentSettings=async()=>({price:30,currency:'ILS',wallet_name:'بال باي',wallet_phone:'0590000000'});
   await renderSubscriptionPlans({api,projectId,mode:'owner',ownerPathDevice,container:document.querySelector('#app')});
  });
  await page.locator('[data-open-subscription-proof]').click();
  await page.locator('[name=method]').check();
  const png=await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=8;canvas.height=8;
   const context=canvas.getContext('2d');context.fillStyle='#174067';context.fillRect(0,0,8,8);
   return canvas.toDataURL('image/png').split(',')[1];
  });
  const buffer=Buffer.from(png,'base64');
  const dialog=page.locator('.subscription-submit-dialog');
  await dialog.locator('[data-image-file]').setInputFiles({name:'proof.png',mimeType:'image/png',buffer});
  await dialog.locator('[data-image-preview] img').waitFor();
  await dialog.locator('[data-submit-proof]').evaluate(button=>{button.click();button.click();});
  await dialog.getByRole('alert').filter({hasText:'تعذر تأكيد'}).waitFor();
  assert.deepEqual(await page.evaluate(()=>[uploads.length,inserts.length]),[1,1]);
  await dialog.locator('[data-close-proof]').click();
  await page.evaluate(()=>blockReadback=false);
  await page.locator('[data-open-subscription-proof]').click();
  await dialog.getByRole('button',{name:'التحقق من الطلب المحفوظ'}).click();
  await dialog.locator('[data-proof-status]').filter({hasText:'قيد المراجعة'}).waitFor();
  const [payload]=await page.evaluate(()=>inserts);
  assert.equal(payload.amount,30);assert.equal(payload.currency,'ILS');assert.equal(payload.project_number,'00142');
  assert.equal(payload.status,'pending');assert.match(payload.receipt_path,new RegExp(payload.id+'\\.png$'));
  assert.deepEqual(await page.evaluate(()=>[uploads.length,inserts.length,localStorage.length]),[1,1,1]);
  await dialog.locator('[data-close-proof]').click();
  await page.locator('[data-open-subscription-requests]').click();
  await page.locator('[data-request-status=pending]').waitFor();
  assert.match(await page.locator('[data-request-status=pending]').innerText(),/30 ₪/);
  await page.evaluate(()=>{requestRow.status='approved';requestRow.reviewed_at='2026-12-07T13:00:00Z';});
  await page.locator('[data-refresh-requests]').click();
  await page.locator('[data-request-status=approved]').waitFor();
  console.log(`PASS ${engine}: payment proof, lost upload and insert responses, double-click, resume without replay, ILS and refreshed review status`);
 }finally{await browser.close();}
}}finally{await server.close();}
