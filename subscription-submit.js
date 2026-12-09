import {receiptDigest,receiptUuid} from './receipt-upload.js';
import {RECEIPT_MAX_BYTES} from './receipt.js';

const extensions=Object.freeze({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'});
const problem=message=>Error(message);
const validPrice=(amount,currency)=>typeof amount==='number'&&Number.isFinite(amount)&&amount>0&&amount<1e8&&Number(amount.toFixed(2))===amount&&['ILS','USD'].includes(currency);
const imageMatches=(intent,meta)=>intent.sha256===meta.sha256&&intent.size===meta.size&&intent.type===meta.type;
const flights=new Map();

function intentValue(value,projectId){
 if(value?.projectId!==projectId||!receiptUuid(value.id)||!receiptUuid(value.userId)||
    !/^[0-9a-f]{64}$/.test(value.sha256)||!Object.hasOwn(extensions,value.type)||
    !Number.isSafeInteger(value.size)||value.size<1||value.size>RECEIPT_MAX_BYTES||
    !validPrice(value.amount,value.currency)||typeof value.projectNumber!=='string'||!/^\d+$/.test(value.projectNumber))
  throw problem('تعذر قراءة الطلب المحفوظ. تحقق من حالته أولًا.');
 const {id,userId,sha256,size,type,amount,currency,projectNumber}=value;
 return Object.freeze({projectId,id,userId,sha256,size,type,amount,currency,projectNumber,
  path:`${userId}/${projectId}/${id}.${extensions[type]}`});
}

async function proofId(projectId,userId,hash){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`SharikX2 subscription v1:${projectId}:${userId}:${hash}`)));
 bytes[6]=(bytes[6]&15)|128;
 bytes[8]=(bytes[8]&63)|128;
 const text=Array.from(bytes.slice(0,16),value=>value.toString(16).padStart(2,'0')).join('');
 return text.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5');
}

export function readSavedSubscriptionRequest(storage,projectId){
 if(!receiptUuid(projectId))throw problem('المشروع غير صالح');
 const saved=storage.getItem('sharikx2-subscription-proof-v1:'+projectId);
 return saved===null?null:intentValue(JSON.parse(saved),projectId);
}

export function createSubscriptionSubmission({gateway,projectId,storage,isCurrent}){
 if(!receiptUuid(projectId))throw problem('المشروع غير صالح');
 const key='sharikx2-subscription-proof-v1:'+projectId;
 const current=()=>{if(!isCurrent())throw problem('تغيّرت الصفحة. افتح طلب الاشتراك للتحقق من المحاولة.');};
 const pending=()=>readSavedSubscriptionRequest(storage,projectId);
 async function execute(file,settings){
  current();
  const userId=await gateway.requester();current();
  let intent=pending();
  if(intent&&intent.userId!==userId)throw problem('الطلب المحفوظ مرتبط بحساب دخول آخر.');
  if(intent){
   const existing=await gateway.find(intent);current();
   if(existing){storage.removeItem(key);return existing;}
  }else{
   if(!file||!settings||!validPrice(settings.price,settings.currency))throw problem('اختر صورة إثبات الدفع أولًا.');
   const meta=await receiptDigest(file),projectNumber=await gateway.projectNumber();
   const id=await proofId(projectId,userId,meta.sha256);current();
   intent=intentValue({projectId,id,userId,projectNumber,...meta,amount:settings.price,currency:settings.currency},projectId);
   const existing=await gateway.find(intent,{matchTerms:false});current();
   if(existing)return existing;
   if(await gateway.hasPending(userId))throw problem('يوجد طلب اشتراك قيد المراجعة لهذا المشروع والحساب.');
   current();storage.setItem(key,JSON.stringify(intent));
  }
  if(!file){
   if(!await gateway.proofExists(intent))throw problem('اختر نفس صورة الإثبات لاستكمال الطلب المحفوظ.');
  }else{
   const meta=await receiptDigest(file);current();
   if(!imageMatches(intent,meta))throw problem('اختر نفس صورة الإثبات التي بدأت بها الطلب.');
   await gateway.upload(intent,file);
  }
  current();
  let row;
  try{row=await gateway.submit(intent);}
  catch(error){
   current();
   row=await gateway.find(intent).catch(()=>null);
   if(!row)throw problem('تعذر تأكيد إرسال الطلب. تحقق مجددًا من المحاولة المحفوظة.');
  }
  current();storage.removeItem(key);return row;
 }
 return {pending,run(file,settings){
  if(flights.has(key))return flights.get(key);
  const work=()=>execute(file,settings);
  const task=Promise.resolve().then(()=>globalThis.navigator?.locks
    ?navigator.locks.request(key,work):work()).finally(()=>flights.delete(key));
  flights.set(key,task);return task;
 }};
}
