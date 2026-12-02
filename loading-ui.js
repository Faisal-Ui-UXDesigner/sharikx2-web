/** Shared native Loading v2. Each caller owns a lease so stale work cannot hide a newer request. */
const controllers=new WeakMap();
export function createLoadingController({document}){
 if(controllers.has(document))return controllers.get(document);
 const visibility=()=>{if(overlay)overlay.classList.toggle('is-paused',document.hidden);};
 const leases=new Set();let overlay=null,observer=null,saved=[],oldBusy=null,previousFocus=null;
 const shield=()=>{
  for(const node of document.body.children){
   if(node===overlay||!('inert' in node)||saved.some(row=>row.node===node))continue;
   saved.push({node,inert:node.inert});node.inert=true;
  }
 };
 const stop=()=>{
  if(leases.size||!overlay)return;
  observer?.disconnect();observer=null;document.removeEventListener('visibilitychange',visibility);overlay.remove();overlay=null;
  for(const {node,inert} of saved)node.inert=inert;saved=[];
  if(oldBusy===null)document.body.removeAttribute('aria-busy');else document.body.setAttribute('aria-busy',oldBusy);
  document.body.classList.remove('op-loading');
  if(previousFocus?.isConnected&&!previousFocus.closest('[inert]')&&document.activeElement===document.body)previousFocus.focus({preventScroll:true});
  previousFocus=null;
 };
 const controller=Object.freeze({begin(){
  const token=Symbol('loading');leases.add(token);
  if(!overlay){
   previousFocus=document.activeElement;oldBusy=document.body.getAttribute('aria-busy');
   overlay=document.createElement('dialog');overlay.className='native-loading';overlay.setAttribute('role','status');overlay.setAttribute('aria-label','جارٍ التحميل');overlay.setAttribute('aria-live','polite');
   overlay.innerHTML='<div class="native-loading-box" aria-hidden="true"><span class="native-loading-shine"></span><span class="native-loading-bars"><i></i><i></i><i></i><i></i><i></i></span></div>';
   overlay.addEventListener('cancel',event=>event.preventDefault());
   document.body.append(overlay);overlay.showModal();document.body.classList.add('op-loading');document.body.setAttribute('aria-busy','true');shield();document.addEventListener('visibilitychange',visibility);visibility();
   const Observer=document.defaultView.MutationObserver;observer=new Observer(shield);observer.observe(document.body,{childList:true});
  }
  let released=false;return ()=>{if(released)return;released=true;leases.delete(token);stop();};
 }});
 controllers.set(document,controller);return controller;
}
