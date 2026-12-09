import {readDeviceIdentity} from './device-control.js';

const KEY='sharikx2-google-owner-login';
const CALLBACK='google-owner';
const LIFETIME=10*60*1000;
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');

export function googleOwnerCallback(url){
 return url.searchParams.get(CALLBACK)==='1';
}

export function cleanGoogleOwnerCallback(url){
 const clean=new URL(url);
 for(const key of [CALLBACK,'code','error','error_code','error_description'])clean.searchParams.delete(key);
 clean.hash='';
 return clean;
}

export async function googleOwnerAuthorization({backend,location,storage,now=Date.now()}){
 const authorization=new URL('/auth/v1/authorize',backend);
 if(authorization.protocol!=='https:'||!globalThis.crypto?.subtle)throw Error('الدخول بحساب Google يحتاج اتصال HTTPS.');
 const callback=cleanGoogleOwnerCallback(location);
 callback.searchParams.set(CALLBACK,'1');
 const verifier=base64url(crypto.getRandomValues(new Uint8Array(32)));
 const challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 const saved=JSON.stringify({backend,callback:callback.href,verifier,expiresAt:now+LIFETIME});
 storage.setItem(KEY,saved);
 if(storage.getItem(KEY)!==saved)throw Error('المتصفح لا يحفظ جلسة الدخول المؤقتة.');
 authorization.search=new URLSearchParams({provider:'google',redirect_to:callback.href,code_challenge:challenge,code_challenge_method:'s256',prompt:'select_account'});
 return authorization.href;
}

export async function completeGoogleOwnerLogin({api,location,storage,identityStorage,now=Date.now()}){
 let pending;
 try{pending=JSON.parse(storage.getItem(KEY)||'null');storage.removeItem(KEY);}
 catch{throw Error('تعذر التحقق من جلسة الدخول بحساب Google. ابدأ من جديد.');}
 const normalized=cleanGoogleOwnerCallback(location);
 normalized.searchParams.set(CALLBACK,'1');
 if(!pending||pending.backend!==api.config.url||pending.callback!==normalized.href||
    !/^[\w-]{43}$/.test(pending.verifier??'')||!Number.isFinite(pending.expiresAt)||now>=pending.expiresAt)
  throw Error('انتهت محاولة الدخول بحساب Google. ابدأ من جديد.');
 const codes=location.searchParams.getAll('code');
 if(codes.length!==1||!codes[0]||location.searchParams.has('error')||location.hash)
  throw Error('لم يكتمل الدخول بحساب Google. حاول مرة أخرى.');
 const generation=api.generation;
 const deviceId=readDeviceIdentity(identityStorage,api.config.url,{create:true});
 try{
  const session=await api.fetch('/auth/v1/token?grant_type=pkce',{method:'POST',body:JSON.stringify({auth_code:codes[0],code_verifier:pending.verifier}),cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
  api.assertGeneration(generation);
  const auth=api.authFromResponse(session);
  const project=await api.fetch('/rest/v1/rpc/get_sharikx2_google_owner_project_v1',{
   method:'POST',body:JSON.stringify({p_device_id:deviceId,p_device_name:'متصفح SharikX2'}),cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'
  },auth.access_token);
  api.assertGeneration(generation);
  if(project?.status!=='restored'||project.role!=='owner'||typeof project.id!=='string'||!project.id)throw Error('INVALID_OWNER_LOGIN');
  api.saveAuth(auth);
  return project;
 }catch(error){
  if(error.message==='GOOGLE_PROJECT_NOT_FOUND')throw Error('لا يوجد محل مرتبط بحساب Google هذا.');
  if(error.message==='PROJECT_SUSPENDED')throw Error('هذا المحل موقوف حاليًا.');
  throw Error('تعذر تأكيد دخول المالك بحساب Google. حاول مرة أخرى.',{cause:error});
 }
}
