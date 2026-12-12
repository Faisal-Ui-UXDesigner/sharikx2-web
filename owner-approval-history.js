import {auditInstant} from './date-display.js';

const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
export const PARTNER_APPROVAL_FIELDS=Object.freeze([
 ['capital','رأس المال'],['prior_profit','الأرباح المعتمدة غير المسحوبة'],
 ['loss_debt','دين الخسارة'],['reserved_profit','الربح المحجوز']
].map(Object.freeze));
export const APPROVAL_PARTNER_RESULT_FIELDS=Object.freeze([
 ['profit_change','تغيّر ربحه المعتمد'],PARTNER_APPROVAL_FIELDS[1],PARTNER_APPROVAL_FIELDS[0],
 ['loan_payable','له على المحل'],['cash_debt','سلفة عليه للمحل'],PARTNER_APPROVAL_FIELDS[2],PARTNER_APPROVAL_FIELDS[3]
].map(Object.freeze));
export const APPROVAL_RESULT_FIELDS=Object.freeze([
 ['gross_profit','صافي نتيجة الفترة'],['retained_change','حصة المحل من نتيجة الفترة'],
 ['reserved_profit','الربح المحجوز'],['retained','حصة المحل المتجمعة'],['net_value','صافي قيمة المحل عند الاعتماد']
].map(Object.freeze));

export function approvalNumber(value){
 if(!['string','number'].includes(typeof value))throw Error('قيمة الاعتماد غير صالحة');
 const match=/^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(String(value));
 if(!match)throw Error('قيمة الاعتماد غير صالحة');
 const fraction=match[3]||'',scale=fraction.length-Number(match[4]||0);
 if(Math.abs(scale)>1000)throw Error('دقة الاعتماد غير مدعومة');
 let digits=match[2]+fraction;
 if(scale<0)digits+='0'.repeat(-scale);
 else if(scale>0){digits=digits.padStart(scale+1,'0');digits=digits.slice(0,-scale)+'.'+digits.slice(-scale);}
 return match[1]+digits;
}
function savedAmounts(source,fields){
 return Object.fromEntries(fields.filter(([key])=>source[key]!=null).map(([key])=>[key,approvalNumber(source[key])]));
}
function findName(rows,id){
 if(!id||!Array.isArray(rows))return null;let found=null;
 for(const row of rows){if(row?.id!==id||typeof row.name!=='string'||!row.name.trim())continue;
  const name=row.name.trim();if(found!==null&&found!==name)return null;found=name;}
 return found;
}
export function approvalPartnerName(event,partner,index){
 if(typeof partner.name==='string'&&partner.name.trim())return partner.name.trim();
 const saved=findName(event.snapshot?.partner_names,partner.id);if(saved!==null)return saved;
 const opening=findName(event.opening_partner_names,partner.id);
 return opening===null?`شريك ${index+1} · الاسم غير محفوظ`:`${opening} · اسم البداية`;
}
function freeze(value){if(object(value)||Array.isArray(value)){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
export function approvalDetails(event){
 if(!object(event)||event.kind!=='approve'||typeof event.request_id!=='string'||!event.request_id||auditInstant(event.occurred_at)===null||
  !object(event.snapshot?.review)||!object(event.snapshot?.result)||!Array.isArray(event.snapshot.result.partners))throw Error('تعذر قراءة تفاصيل الاعتماد المحفوظة');
 const copy=structuredClone(event),result=copy.snapshot.result;
 if(copy.snapshot.review.cutoff_at!=null&&auditInstant(copy.snapshot.review.cutoff_at)===null)throw Error('وقت قطع الاعتماد غير صالح');
 const amounts=savedAmounts(result,APPROVAL_RESULT_FIELDS);
 const partners=result.partners.map((row,index)=>{
  if(!object(row))throw Error('بيانات شريك الاعتماد غير صالحة');
  const partnerAmounts=savedAmounts(row,APPROVAL_PARTNER_RESULT_FIELDS);
  const values=PARTNER_APPROVAL_FIELDS.filter(([key])=>key in partnerAmounts).map(([key,label])=>({key,label,amount:partnerAmounts[key]}));
  return {name:approvalPartnerName(copy,row,index),values,result:partnerAmounts,share:row.share==null?null:approvalNumber(row.share)};
 });
 return freeze({event:copy,at:copy.occurred_at,cutoff:copy.snapshot.review.cutoff_at??null,retained:amounts.retained??null,result:amounts,partners});
}
export function ownerApprovalReviewPeriod(state,end){
 const cutoff=auditInstant(end);
 if(cutoff===null||!Array.isArray(state?.finance_events))return null;
 let start=null,latest=-Infinity;
 for(const event of state.finance_events){
  if(event?.kind!=='approve')continue;
  const value=event.snapshot?.review?.cutoff_at;
  const instant=auditInstant(value);
  if(instant===null||instant>=cutoff)return null;
  if(instant>latest){start=value;latest=instant;}
 }
 return {start,end};
}

export function ownerApprovalHistory(state,projectId){
 if(state?.project_id!==projectId)throw Error('سجل الاعتمادات لا يخص المحل الحالي');
 if(!Array.isArray(state.finance_events))throw Error('سجل الاعتمادات غير متاح في قراءة الخادم الحالية');
 const ids=new Set();return Object.freeze(state.finance_events.filter(event=>event?.kind==='approve').map(event=>{
  if(event.project_id!=null&&event.project_id!==projectId)throw Error('وصل اعتماد يخص محلًا آخر');
  if(ids.has(event.request_id))throw Error('تكرر اعتماد في قراءة السجل');ids.add(event.request_id);
  const copy=structuredClone(event);
  if(Array.isArray(state.locked_snapshot?.partners))copy.opening_partner_names=structuredClone(state.locked_snapshot.partners);
  return approvalDetails(copy);
 }));
}
export function ownerApprovalText(details,currency,projectName){
 const title=projectName?'نتيجة اعتماد الحسابات - '+projectName:'نتيجة اعتماد الحسابات';
 const lines=[title,`تاريخ الاعتماد: ${details.at}`];
 if(details.cutoff!==null)lines.push(`وقت القطع: ${details.cutoff}`);
 for(const [key,label] of APPROVAL_RESULT_FIELDS){
  if(details.result[key]!=null)lines.push(`${label}: ${details.result[key]} ${currency}`);
 }
 for(const partner of details.partners){
  lines.push('',partner.name);
  for(const [key,label] of APPROVAL_PARTNER_RESULT_FIELDS){
   if(partner.result[key]!=null)lines.push(`${label}: ${partner.result[key]} ${currency}`);
  }
  if(partner.share!==null)lines.push(`نسبة الربح: ${partner.share}%`);
 }
 return lines.join('\n');
}
