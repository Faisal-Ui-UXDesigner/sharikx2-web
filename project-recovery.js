import {readDeviceIdentity} from './device-control.js';
import {projectPhone} from './project-phone.js';

const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const normalize=value=>String(value??'').toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g,'');
const format=code=>code.match(/.{1,4}/g).join('-');

export function createReplacementCode(){
 const bytes=crypto.getRandomValues(new Uint8Array(20));
 return format(Array.from(bytes,byte=>alphabet[byte%alphabet.length]).join(''));
}

export function validRecoveryCode(value){return normalize(value).length===20;}

export async function recoverOwnerProject(api,{phone,country,code,replacement}){
 if(!validRecoveryCode(code)||!validRecoveryCode(replacement)||normalize(code)===normalize(replacement))
  throw Error('راجع رمز الاسترداد المكوّن من 20 حرفًا أو رقمًا.');
 const payload={
  p_owner_phone:projectPhone(phone,country),p_recovery_code:normalize(code),p_replacement_code:normalize(replacement),
  p_device_id:readDeviceIdentity(window.localStorage,api.config.url,{create:true}),p_device_name:'متصفح SharikX2'
 };
 let result;
 try{result=await api.rpc('recover_sharikx2_project_with_code_v1',payload);}
 catch(error){
  if(error.status===404)throw Error('خدمة استرداد المحل غير متاحة على هذا الخادم.');
  throw Error('تعذر التحقق من نتيجة الطلب. احتفظ بالرمز البديل وحاول الدخول برقم الجوال ورمز الدخول.');
 }
 if(result?.status==='invalid')throw Error('رقم الجوال أو رمز الاسترداد غير صحيح.');
 if(result?.status==='locked')throw Error('تم إيقاف محاولات الاسترداد مؤقتًا. حاول لاحقًا.');
 if(result?.status!=='recovered'||result.role!=='owner'||typeof result.id!=='string'||!result.id)
  throw Error('تعذر تأكيد الاسترداد. احتفظ بالرمز البديل وحاول الدخول برقم الجوال ورمز الدخول.');
 return result;
}

export async function ownerRecoveryStatus(api,projectId){
 const result=await api.rpc('get_sharikx2_owner_access_metadata_v1',{p_project_id:projectId});
 if(result?.id!==projectId||typeof result.google_linked!=='boolean')throw Error('تعذر تأكيد حالة حماية المحل.');
 return {googleLinked:result.google_linked};
}
