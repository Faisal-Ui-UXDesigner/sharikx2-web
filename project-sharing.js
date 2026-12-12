export function sharingAccess(project,projectId,mode,now=Date.now()){
 if(mode!=='owner'||typeof projectId!=='string'||!projectId.trim()||project?.id!==projectId)throw new Error('مشاركة المشروع متاحة للمالك الحالي فقط');
 if(!Number.isFinite(now)||project.archived_at)throw new Error('المشروع غير متاح للمشاركة');
 // Current server policy makes sharing available in both plans. Ownership,
 // device control and unique PIN validation still run on the server.
}
export function sharePin(value){if(typeof value!=='string'||!/^\d{4}$/.test(value))throw new Error('أدخل رمز مشاركة من أربعة أرقام');return value;}
export function sharingProjectResult(rows,projectId){
 if(!Array.isArray(rows)||rows.length!==1||rows[0]?.id!==projectId)throw new Error('تعذر قراءة مشاركة المشروع الحالي');
 const project=rows[0];if(project.share_pin!==null)sharePin(project.share_pin);
 if(typeof project.name!=='string'||typeof project.subscription_status!=='string'||!Object.hasOwn(project,'subscription_expires_at')||!Object.hasOwn(project,'archived_at'))throw new Error('بيانات مشاركة المشروع غير مكتملة');return {...project};
}
export function sharingSaveResult(result,projectId,pin){if(result?.id!==projectId||result.share_pin!==sharePin(pin))throw new Error('تعذر تأكيد رمز المشاركة المحفوظ');return result;}
const VIEWER_ENTRY_PARAM='join';
const VIEWER_ENTRY_VALUE='shared';
export function viewerInvitationUrl(location){
 const url=new URL(location.href);
 url.search='';
 url.hash='';
 url.searchParams.set(VIEWER_ENTRY_PARAM,VIEWER_ENTRY_VALUE);
 return url.href;
}
export function isViewerInvitation(url){
 return url.searchParams.get(VIEWER_ENTRY_PARAM)===VIEWER_ENTRY_VALUE;
}
export function projectShareText(project,pin,location){
 const link=location?'\nعلى الويب: '+viewerInvitationUrl(location)+'\n':'';
 return `دعوة لمشاهدة المشروع\n\nالمحل: ${String(project.name||'')}\n\nافتح SharikX2 واختر «عندي رمز مشاركة». ${link}\n🔑 رمز المشاركة: ${sharePin(pin)}\n\nالصلاحية: الاطلاع على الحسابات والبضاعة والشركاء والتقارير دون تسجيل أو تعديل.\n\nشارك الرمز مع الأشخاص المخوّلين فقط.`;
}
export function viewerJoinError(error){
 const message=error?.message??'';
 if(message.includes('TOO_MANY_ATTEMPTS')||error?.status===429)return 'محاولات كثيرة. حاول بعد 15 دقيقة.';
 if(/PROJECT_NOT_FOUND|INVALID_SHARE_PIN/.test(message))return 'رمز المشاركة غير صحيح أو لم يعد متاحًا.';
 if(/PROJECT_SUSPENDED|SHARIKX2_SHARING_REQUIRES_SUBSCRIPTION/.test(message))return 'المحل غير متاح للاطلاع حاليًا. تواصل مع صاحب المحل.';
 return 'تعذر إكمال الدخول. تحقق من الاتصال وحاول مرة أخرى.';
}
// In-memory only: never persist or log a share password in a request journal.
// An uncertain sent request can only be read-verified, never re-sent/replaced.
const attempts=new WeakMap();
export function createSharingChange({api,projectId,mode,ownerPathDevice}){
 if(mode!=='owner'||typeof projectId!=='string'||!projectId.trim())throw new Error('مشاركة المشروع متاحة للمالك الحالي فقط');
 if(!attempts.has(api))attempts.set(api,new Map());const entries=attempts.get(api);
 let running=null;
 const verify=async request=>{
  const fresh=await api.sharingProject(projectId);
  if(fresh.share_pin!==request.pin)throw new Error('لم يتأكد تغيير الرمز أو تغيّر من جهاز آخر؛ لا نعيد إرسال الطلب');
  if(entries.get(projectId)!==request)throw new Error('تغيّر طلب المشاركة الجاري');entries.delete(projectId);return fresh;
 };
 return {pending:()=>entries.has(projectId),run(pin,source,isCurrent=()=>true){
  if(running)return running;const existing=entries.get(projectId);if(existing?.running)return existing.running;
  if(!isCurrent())return Promise.reject(new Error('تغيّر المشروع؛ أعد فتح المشاركة'));
  if(existing){const running=verify(existing).finally(()=>existing.running=null);existing.running=running;return running;}
  const requested=sharePin(pin);sharingAccess(source,projectId,mode);const request={pin:requested,running:null};
  const task=(async()=>{
   const fresh=await api.sharingProject(projectId);if(!isCurrent())throw new Error('تغيّر المشروع قبل الحفظ');sharingAccess(fresh,projectId,mode);
   if(fresh.share_pin!==source.share_pin)throw new Error('تغيّر رمز المشاركة؛ أعد تحميله قبل التغيير');
   if(requested===fresh.share_pin)return fresh;
   if(entries.has(projectId))throw new Error('يوجد طلب مشاركة جارٍ');entries.set(projectId,request);
   try{sharingSaveResult(await api.setSharingPin(projectId,requested,ownerPathDevice),projectId,requested);}catch(error){if((error.notDispatched||error.status===400&&['SHARE_PIN_ALREADY_USED','INVALID_SHARE_PIN','OWNER_REQUIRED','SHARIKX2_SHARING_REQUIRES_SUBSCRIPTION'].includes(error.message))&&entries.get(projectId)===request)entries.delete(projectId);throw error;}return verify(request);
  })().finally(()=>{request.running=null;running=null;});
  running=task;request.running=task;return task;
 }};
}
