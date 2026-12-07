// MonthlyPlanUsage.java: the registration cycle and paid status belong to the server.
const invalid=()=>Error('تعذر التحقق من استخدام الخطة؛ أعد تحميل البيانات');
const instant=value=>typeof value==='string'&&value.trim()&&Number.isFinite(Date.parse(value))?Date.parse(value):null;
export function monthlyPlan(value,projectId){
 if(!value||value.version!==2||value.project_id!==projectId||typeof value.paid!=='boolean')throw invalid();
 const start=instant(value.period_start),end=instant(value.period_end),server=instant(value.server_time),expiry=instant(value.expires_at);
 if(!value.paid&&(!Number.isSafeInteger(value.sales_used)||value.sales_used<0||start===null||end===null||end<=start))throw invalid();
 const currentPolicy=value.plan_policy_version===3&&value.sales_limit===600&&value.free_partner_limit===2&&['products_unlimited','purchases_unlimited','suppliers_unlimited','customer_debts_unlimited','period_reports_available','sharing_available'].every(key=>value[key]===true);
 const daysUntil=date=>date===null||server===null?null:Math.max(0,Math.ceil((date-server)/86400000));
 const daysLeft=daysUntil(expiry);
 const remaining=value.paid?null:Math.max(0,600-value.sales_used);
 return Object.freeze({projectId,paid:value.paid,currentPolicy,start,end,expiry,daysLeft,cycleDays:daysUntil(end),expired:expiry!==null&&server!==null&&expiry<=server,nearExpiry:value.paid&&daysLeft!==null&&daysLeft<=3,
  used:value.paid?null:value.sales_used,remaining,progress:value.paid?0:Math.min(100,value.sales_used/600*100)});
}
export const planDate=value=>value===null?'غير متاح':new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Hebron',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
