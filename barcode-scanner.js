import {latinDigits} from './field-input.js';
import {createBarcodeReader} from './barcode-reader.js';
export {PRODUCT_BARCODE_FORMATS} from './barcode-reader.js';
export function normalizeBarcode(value){return latinDigits(value).trim();}
export function shouldAcceptScan(now,lastScanAt=0,locked=false){return !locked&&Number.isFinite(Number(now))&&Number(now)-Number(lastScanAt)>=1000;}
export const SCAN_CLEAR_INTERVAL_MS=1200;
export function cameraSupported(){return typeof navigator!=='undefined'&&!!navigator.mediaDevices?.getUserMedia&&globalThis.isSecureContext===true;}
export async function openBarcodeScanner({container=document.body,onDetected,isCurrent=()=>true,canDetect=()=>true,inline=false,continuous=false}){
 if(!isCurrent()||document.querySelector('[data-barcode-scanner]'))return;
 const dialog=document.createElement(inline?'div':'dialog');
 dialog.dataset.barcodeScanner='true';
 dialog.innerHTML=inline
  ?'<video autoplay playsinline muted></video><span class="sale-scan-guide" aria-hidden="true"></span><p role="status" data-scanner-status>جارٍ تشغيل الكاميرا…</p><button type="button" data-close class="outline" aria-label="إيقاف الكاميرا">×</button>'
  :'<h2>مسح الباركود</h2><video autoplay playsinline muted></video><p class="muted" data-scanner-status></p><label>أدخل الباركود يدويًا<input data-manual-barcode inputmode="numeric" autocomplete="off"></label><div class="actions"><button data-manual class="outline">استخدام الباركود</button><button data-close class="primary">إلغاء</button></div>';
 container.append(dialog);
 if(!inline)dialog.showModal();
 const video=dialog.querySelector('video'),status=dialog.querySelector('[data-scanner-status]');
 let stream=null,closed=false,lastScanAt=0,timer=null,lastCode='',lastSeenAt=0;
 const stopStream=()=>{stream?.getTracks().forEach(track=>track.stop());stream=null;video.srcObject=null;};
 const close=()=>{if(closed)return;closed=true;clearTimeout(timer);observer.disconnect();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('pagehide',close);stopStream();dialog.remove();};
 const current=()=>!closed&&dialog.isConnected&&isCurrent();
 const onVisibility=()=>{if(document.hidden)close();};
 const observer=new MutationObserver(()=>{if(!current())close();});observer.observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('visibilitychange',onVisibility);
 window.addEventListener('pagehide',close);
 dialog.querySelector('[data-close]').onclick=close;dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('close',close);
 const emit=value=>{
  if(!current()){close();return false;}
  const normalized=normalizeBarcode(value);if(!normalized){status.textContent='أدخل رقم الباركود';return false;}
  const now=Date.now();
  if(continuous){
   const repeated=normalized===lastCode&&now-lastSeenAt<SCAN_CLEAR_INTERVAL_MS;
   lastCode=normalized;lastSeenAt=now;
   if(repeated||!canDetect())return false;
  }else{
   if(!canDetect()||!shouldAcceptScan(now,lastScanAt,closed))return false;
   lastScanAt=now;close();
  }
  onDetected?.(normalized);return !continuous;
 };
 const manual=dialog.querySelector('[data-manual-barcode]');
 if(manual){
  dialog.querySelector('[data-manual]').onclick=()=>emit(manual.value);
  manual.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();emit(manual.value);}};
 }
 if(!cameraSupported()){status.textContent='المتصفح لا يدعم المسح بالكاميرا؛ استخدم الإدخال اليدوي.';video.hidden=true;return dialog;}
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(!current()){stopStream();close();return dialog;}
  video.muted=true;
  video.playsInline=true;
  video.srcObject=stream;
  stream.getVideoTracks?.().forEach(track=>track.addEventListener('ended',()=>{
   if(!current())return;
   clearTimeout(timer);stopStream();video.hidden=true;
   status.textContent='توقفت الكاميرا. استخدم الإدخال اليدوي أو أغلق المسح وأعد فتحه.';
  },{once:true}));
  const detector=await createBarcodeReader();
  if(!current()){close();return dialog;}
  await video.play();if(!current()){close();return dialog;}
  status.textContent=inline?'ضع الباركود داخل الإطار':'وجّه الكاميرا نحو الباركود';
  const scan=async()=>{
   if(!current()){close();return;}
   if(!stream)return;
   try{const found=await detector.detect(video);if(!current()){close();return;}if(found?.[0]?.rawValue&&emit(found[0].rawValue))return;}catch{}
   if(current()&&stream)timer=setTimeout(scan,detector.interval);else if(!current())close();
  };
  scan();
 }catch{
  stopStream();if(!current()){close();return dialog;}
  status.textContent='تعذر تشغيل الكاميرا؛ استخدم الإدخال اليدوي.';video.hidden=true;
 }
 return dialog;
}
