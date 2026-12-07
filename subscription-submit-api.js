import {receiptDigest} from './receipt-upload.js';
import {readReceiptBlob,receiptOrigin} from './receipt-api.js';
import {readDeviceIdentity} from './device-control.js';
import {subscriptionOwnerScope,subscriptionRequester,subscriptionRequestRows,subscriptionRequestFields,subscriptionRequestTable,subscriptionRequestOptions} from './subscription-requests.js';

export function subscriptionSubmissionGateway(api,projectId,ownerPathDevice,isCurrent){
 const {scope,current:sessionCurrent}=subscriptionOwnerScope(api,projectId,ownerPathDevice);
 const current=()=>{sessionCurrent();if(!isCurrent())throw Error('تغيّرت صفحة طلب الاشتراك.');};
 const read=(userId,filters,includeProof=false)=>{
  const select=subscriptionRequestFields+(includeProof?',receipt_path':'');
  const query=new URLSearchParams({project_id:`eq.${projectId}`,requester_id:`eq.${userId}`,select,limit:'2',...filters});
  return api.request(subscriptionRequestTable+'?'+query,subscriptionRequestOptions);
 };
 const requester=()=>subscriptionRequester(api,current);
 function matched(rows,intent,matchTerms=true){
  const [row]=subscriptionRequestRows(rows,projectId,intent.userId);
  if(rows.length===0)return null;
  if(rows.length!==1||row.id!==intent.id||rows[0].receipt_path!==intent.path||
     matchTerms&&(row.projectNumber!==intent.projectNumber||row.amount!==intent.amount||row.currency!==intent.currency))
   throw Error('رد الخادم لا يطابق طلب الاشتراك المحفوظ.');
  return row;
 }
 async function device(){
  current();
  const deviceId=await api.assertDeviceWrite(projectId,scope);
  current();
  if(!deviceId||readDeviceIdentity(scope.identityStorage,api.config.url)!==deviceId)throw Error('الطلب يتطلب المتصفح المتحكم بالمحل.');
  return deviceId;
 }
 async function object(intent,method,file){
  current();
  const owner=await requester();
  if(owner!==intent.userId)throw Error('حساب رفع الإثبات تغيّر.');
  const deviceId=method==='POST'?await device():null;
  const token=await api.session();current();
  if(deviceId&&readDeviceIdentity(scope.identityStorage,api.config.url)!==deviceId)throw Error('تغيّر الجهاز قبل رفع الإثبات.');
  const endpoint=method==='GET'?'/storage/v1/object/authenticated/payment-receipts/':'/storage/v1/object/payment-receipts/';
  const headers={apikey:api.config.publicKey,Authorization:`Bearer ${token}`};
  if(file){headers['Content-Type']=intent.type;headers['x-upsert']='false';}
  const response=await fetch(receiptOrigin(api)+endpoint+intent.path,{...subscriptionRequestOptions,method,headers,body:file,signal:AbortSignal.timeout(30000)});
  current();return response;
 }
 async function proofExists(intent){
  const response=await object(intent,'GET');
  if(!response.ok){await response.body?.cancel();if([400,404].includes(response.status))return false;throw Error('تعذر التحقق من صورة الإثبات.');}
  const meta=await receiptDigest(await readReceiptBlob(response));current();
  if(meta.sha256!==intent.sha256||meta.size!==intent.size||meta.type!==intent.type)throw Error('صورة الإثبات المحفوظة لا تطابق الطلب.');
  return true;
 }
 return {
  requester,
  async projectNumber(){
   const query=new URLSearchParams({id:`eq.${projectId}`,select:'id,project_number',limit:'2'});
   const rows=await api.request('/rest/v1/sharikx2_projects?'+query,subscriptionRequestOptions);current();
   if(!Array.isArray(rows)||rows.length!==1||rows[0]?.id!==projectId||!/^\d+$/.test(String(rows[0].project_number)))throw Error('تعذر التحقق من رقم المشروع.');
   return String(rows[0].project_number);
  },
  async hasPending(userId){
   const rows=await read(userId,{status:'eq.pending'});current();
   return subscriptionRequestRows(rows,projectId,userId).length>0;
  },
  async find(intent,{matchTerms=true}={}){
   const rows=await read(intent.userId,{id:`eq.${intent.id}`},true);current();
   return matched(rows,intent,matchTerms);
  },
  proofExists,
  async upload(intent,file){
   let response;
   try{response=await object(intent,'POST',file);}
   catch(error){current();if(await proofExists(intent).catch(()=>false))return;throw error;}
   await response.body?.cancel();
   if(response.ok)return;
   if(await proofExists(intent))return;
   throw Error('تعذر رفع إثبات الدفع. تحقق من الاتصال وصلاحية الحساب.');
  },
  async submit(intent){
   const userId=await requester();current();
   if(userId!==intent.userId)throw Error('تغيّر حساب الطلب.');
   const payload={id:intent.id,project_id:projectId,requester_id:userId,project_number:intent.projectNumber,
    amount:intent.amount,currency:intent.currency,receipt_path:intent.path,status:'pending'};
   const rows=await api.request(subscriptionRequestTable,{...subscriptionRequestOptions,method:'POST',
    headers:{Prefer:'return=representation'},body:JSON.stringify(payload)},ownerPathDevice);
   current();const confirmed=matched(rows,intent);
   if(!confirmed)throw Error('تعذر التحقق من الطلب المرسل.');
   return confirmed;
  }
 };
}
