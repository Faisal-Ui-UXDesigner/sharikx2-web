import {auditInstant} from './date-display.js';
import {receiptUuid} from './receipt-upload.js';
import {collectPages,PAGE_SIZE} from './pagination.js';

const invalid=()=>Error('تعذر التحقق من طلبات الاشتراك لهذا المشروع والحساب');
const states=Object.freeze({pending:'قيد المراجعة',approved:'تمت الموافقة على الطلب',rejected:'تم رفض الطلب'});
export function subscriptionRequestRows(rows,projectId,userId){
 if(!receiptUuid(projectId)||!receiptUuid(userId)||!Array.isArray(rows))throw invalid();
 const ids=new Set();
 const result=rows.map(row=>{
  if(!row||!receiptUuid(row.id)||ids.has(row.id)||row.project_id!==projectId||row.requester_id!==userId||!Object.hasOwn(states,row.status))throw invalid();
  ids.add(row.id);
  if(!['number','string'].includes(typeof row.amount)||String(row.amount).trim()===''||!Number.isFinite(Number(row.amount))||Number(row.amount)<=0||typeof row.project_number!=='string')throw invalid();
  // Pre-46 requests have no currency. Never label their historical amount USD
  // from today's settings or the accounting currency of the current project.
  if(row.currency!==null&&row.currency!==undefined&&!['USD','ILS'].includes(row.currency))throw invalid();
  const created=auditInstant(row.created_at),reviewed=row.reviewed_at==null?null:auditInstant(row.reviewed_at);
  if(created===null||row.reviewed_at!=null&&reviewed===null)throw invalid();
  return Object.freeze({id:row.id,projectNumber:row.project_number,amount:Number(row.amount),currency:row.currency??null,status:row.status,label:states[row.status],createdAt:created,reviewedAt:reviewed});
 });
 result.sort((a,b)=>b.createdAt-a.createdAt||b.id.localeCompare(a.id));return Object.freeze(result);
}
export const subscriptionRequestTable='/rest/v1/sharikx2_subscription_requests';
export const subscriptionRequestFields='id,project_id,requester_id,project_number,amount,currency,status,created_at,reviewed_at';
export const subscriptionRequestOptions=Object.freeze({cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
export function subscriptionOwnerScope(api,projectId,ownerPathDevice){
 const scope=api.deviceContext||ownerPathDevice;
 if(!receiptUuid(projectId)||scope?.mode!=='owner'||scope.projectId!==projectId)throw invalid();
 const generation=api.generation,epoch=api.deviceEpoch;
 const current=()=>{api.assertGeneration(generation);api.assertDeviceEpoch(epoch);};
 return {scope,current};
}
export async function subscriptionRequester(api,current){
 const token=await api.session();current();
 const user=await api.fetch('/auth/v1/user',{method:'GET',...subscriptionRequestOptions},token);current();
 if(!receiptUuid(user?.id))throw invalid();
 return user.id;
}
export async function loadSubscriptionRequests(api,projectId,ownerPathDevice){
 const {current}=subscriptionOwnerScope(api,projectId,ownerPathDevice);
 const userId=await subscriptionRequester(api,current);
 const rows=await collectPages(offset=>{
  const query=new URLSearchParams({project_id:`eq.${projectId}`,requester_id:`eq.${userId}`,select:subscriptionRequestFields,order:'created_at.desc,id.desc',limit:String(PAGE_SIZE),offset:String(offset)});
  return api.request(subscriptionRequestTable+'?'+query,subscriptionRequestOptions);
 },{assertCurrent:current});
 current();return subscriptionRequestRows(rows,projectId,userId);
}
