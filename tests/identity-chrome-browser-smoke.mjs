// Local preview, synthetic authentication and data. No production access.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {startPreviewServer} from '../scripts/preview-server.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('C:/Users/HP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const preview=await startPreviewServer({root:fileURLToPath(new URL('..',import.meta.url))});
try{
 for(const engine of ['edge','webkit']){
  const browser=await(engine==='edge'?chromium.launch({headless:true,channel:'msedge'}):webkit.launch({headless:true}));
  try{
   const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',route=>route.request().url()==='https://ipapi.co/country/'?route.fulfill({status:200,contentType:'text/plain',body:'PS'}):new URL(route.request().url()).origin===preview.origin?route.continue():route.abort());
   await page.goto(preview.origin+'/styles.css');await page.setContent('<html lang="ar" dir="rtl"><head><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/native-layout.css"><link rel="stylesheet" href="/owner-path.css"><link rel="stylesheet" href="/shared-chrome.css"></head><body><main id="app"></main></body></html>');
   await page.evaluate(async()=>{
    const {openOnboarding}=await import('/onboarding.js'),{createThemeController}=await import('/theme.js');window.theme=createThemeController({document});window.calls=[];window.opens=[];
    const api={restore:async(phone,pin,country)=>{calls.push({phone,pin,country});await new Promise(resolve=>window.loginReply=resolve);throw Error('بيانات الدخول غير صحيحة');},join:async pin=>{calls.push({pin});return {id:'11111111-1111-4111-8111-111111111111'};},config:{url:'https://fixture.invalid'},rpc:()=>{throw Error('Unexpected write');}};
    openOnboarding({app:document.querySelector('#app'),api,storage:sessionStorage,onOpen:(project,mode)=>opens.push({project,mode})});
   });
   await page.evaluate(()=>document.fonts.ready);assert.match(await page.locator('h1').innerText(),/اعرف ربح محلك/);assert.equal(await page.locator('.entry-benefits li').count(),3);
   await mkdir('tests/screenshots/identity-v190',{recursive:true});
   for(const mode of ['light','dark']){
    await page.evaluate(mode=>theme.set(mode),mode);
    assert.equal(await page.locator(mode==='dark'?'.brand-dark':'.brand-light').isVisible(),true);
    for(const size of [{width:320,height:568},{width:390,height:844},{width:1440,height:900}]){
     await page.setViewportSize(size);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
     assert.equal(await page.locator('[data-create]').evaluate(node=>node.getBoundingClientRect().height>=52),true);
    }
    await page.setViewportSize({width:390,height:844});await page.screenshot({path:`tests/screenshots/identity-v190/${engine}-${mode}-welcome.png`,fullPage:true});
   }
   await page.locator('[data-create]').click();await page.locator('[data-phone-country]').selectOption('PS');assert.match(await page.locator('h1').innerText(),/لنبدأ بمعلومات محلك/);
   assert.equal(await page.locator('.entry-header [data-back]').evaluate(node=>node.getBoundingClientRect().width),48);
   await page.locator('[name=phone]').fill('٠٥٩١٢٣٤٥٦٧');assert.equal(await page.locator('[name=phone]').inputValue(),'0591234567');
   await page.locator('[data-back]').click();await page.locator('[data-login]').click();await page.locator('[data-phone-country]').selectOption('PS');
   await page.locator('[name=phone]').fill('0591234567');await page.locator('[name=password]').fill('1234');
   const input=page.locator('[name=phone]');assert.equal(await input.evaluate(node=>getComputedStyle(node).textAlign),'left');
   assert.equal(await page.locator('[name=password]').count(),1);assert.equal(await page.locator('.entry-pin-cells i.filled').count(),4);
   await page.locator('form .primary').click();await page.locator('.native-loading[open]').waitFor();assert.equal(await page.locator('.native-loading-bars i').count(),5);assert.ok(await page.locator('.native-loading-box').evaluate(node=>node.getAnimations({subtree:true}).length>=7));
   assert.deepEqual(await page.locator('.native-loading-box').evaluate(node=>({width:node.offsetWidth,height:node.offsetHeight,radius:getComputedStyle(node).borderRadius})),{width:72,height:72,radius:'22px'});
   assert.equal(await page.locator('#app').evaluate(node=>node.inert),true);assert.equal(await page.locator('.native-loading').innerText(),'');
   await page.keyboard.press('Escape');assert.equal(await page.locator('.native-loading[open]').count(),1);assert.equal(await page.evaluate(()=>calls.length),1);
   await page.screenshot({path:`tests/screenshots/identity-v190/${engine}-dark-loading.png`});
   await page.evaluate(()=>loginReply());await page.waitForFunction(()=>!document.querySelector('.native-loading'));
   assert.match(await page.locator('[role=alert]').innerText(),/بيانات الدخول/);assert.equal(await page.locator('#app').evaluate(node=>node.inert),false);assert.equal(await page.locator('[name=phone]').inputValue(),'0591234567');
   await page.setViewportSize({width:320,height:568});await page.locator('[name=password]').focus();await page.locator('form .primary').scrollIntoViewIfNeeded();
   assert.equal(await page.locator('form .primary').evaluate(node=>{const r=node.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}),true);
   await page.setViewportSize({width:390,height:844});await page.evaluate(()=>theme.set('light'));await page.screenshot({path:`tests/screenshots/identity-v190/${engine}-light-login.png`,fullPage:true});
   await page.locator('[data-back]').click();await page.locator('[data-viewer]').click();await page.locator('[name=pin]').fill('1234');await page.locator('form .primary').click();await page.waitForFunction(()=>opens.length===1);assert.equal(await page.evaluate(()=>opens[0].mode),'viewer');assert.equal(await page.locator('.native-loading').count(),0);
   // Multiple users of the loading service: old release cannot remove a newer overlay.
   await page.evaluate(async()=>{
    const {createLoadingController}=await import('/loading-ui.js');window.loader=createLoadingController({document});window.first=loader.begin();window.second=loader.begin();first();
   });assert.equal(await page.locator('.native-loading[open]').count(),1);
   await page.evaluate(()=>{second();second();});assert.equal(await page.locator('.native-loading').count(),0);
   // Blocking layer stays above modal dialogs and restores their controls and focus.
   await page.evaluate(()=>{const dialog=document.createElement('dialog');dialog.id='underlying';dialog.innerHTML='<input value="نص محفوظ"><button>حفظ</button>';document.body.append(dialog);dialog.showModal();dialog.querySelector('input').focus();window.third=loader.begin();});
   assert.equal(await page.evaluate(()=>{const node=document.elementFromPoint(innerWidth/2,innerHeight/2);return !!node.closest('.native-loading');}),true);
   await page.evaluate(()=>third());assert.equal(await page.locator('#underlying').evaluate(node=>node.open&&!node.inert),true);assert.equal(await page.locator('#underlying input').inputValue(),'نص محفوظ');
   await page.evaluate(()=>document.querySelector('#underlying').remove());
   await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>{window.last=loader.begin();});
   assert.equal(await page.locator('.native-loading-bars i').first().evaluate(node=>getComputedStyle(node).animationName),'none');assert.equal(await page.locator('.native-loading-shine').evaluate(node=>getComputedStyle(node).display),'none');await page.evaluate(()=>last());
   assert.deepEqual(errors,[]);console.log(`PASS ${engine}: Logo v3 themes, native entry copy/forms and RTL 320/390/1440, phone normalization, real submit/error/viewer handlers, Loading v2 size/reduced motion/modal stacking/concurrent leases/inert cleanup, no production access`);
  }finally{await browser.close();}
 }
}finally{await preview.close();}
