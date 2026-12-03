import {setupNumber} from './owner-partner-setup.js';
import {decimalSum} from './decimal-sum.js';
export const PARTNER_AMENDMENT='partner_movement_amendment',EXPENSE_AMENDMENT='expense_amendment';
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const reason=value=>{const text=String(value||'').trim();if(text.length<3||text.length>500)throw Error('اكتب سببًا من 3 إلى 500 حرف');return text;};
export function partnerMovementAmount(event){return setupNumber(event.latest_amendment?.new_amount??event.snapshot?.review?.values?.amount,2);}
export function partnerMovementAmendable(event){
 try{return uuid(event.request_id)&&!!event.partner_id&&Number(partnerMovementAmount(event))>0&&['partner_loan','loan_repayment','cash_borrowing','debt_repayment','profit_withdrawal'].includes(event.kind)&&(!event.snapshot?.result?.fraction_settlement||Number(event.snapshot.result.fraction_settlement.discount_amount)===0);}catch{return false;}
}
export function partnerAmendmentPayload(event,values){
 if(!partnerMovementAmendable(event))throw Error('هذه الحركة لا تقبل التصحيح من هذا المسار');
 const before=partnerMovementAmount(event),cancel=values.mode==='cancel',after=cancel?'0':setupNumber(values.amount,2);
 if(!cancel&&(Number(after)<=0||after===before))throw Error('أدخل مبلغًا جديدًا موجبًا');
 if(event.kind==='profit_withdrawal'&&after.includes('.'))throw Error('مبلغ سحب الأرباح الجديد يجب أن يكون دون كسور');
 return {source_id:event.request_id,mode:cancel?'cancel':'correct',expected_amount:before,amount:after,reason:reason(values.reason)};
}
export function partnerAmendmentCashDelta(event,payload){
 const delta=decimalSum([payload.amount,-Number(payload.expected_amount)]);return ['partner_loan','debt_repayment'].includes(event.kind)?delta:-delta;
}
export function expenseAmendmentPayload(item,projectId,input){
 if(item.project_id!==projectId||!uuid(item.id)||!uuid(item.account_id)||item.cancelled_at!=null||!['operating_expense','daily_wage'].includes(item.category))throw Error('تغيّر المصروف أو أُلغي؛ حدّث السجل');
 const before=setupNumber(item.amount,2),kind=input.kind;
 if(!['edit','cancel','description'].includes(kind))throw Error('نوع تعديل المصروف غير صالح');
 const result={kind,expense_id:item.id,expected_amount:before,expected_account_id:item.account_id,expected_category:item.category,expected_description:item.description??'',reason:reason(input.reason)};
 if(kind==='cancel')return result;
 const amount=kind==='description'?before:setupNumber(input.amount,2),account=kind==='description'?item.account_id:input.account_id,category=kind==='description'?item.category:input.category,description=String(input.description||'').trim();
 if(!uuid(account)||!['operating_expense','daily_wage'].includes(category)||Number(amount)<=0||!description||description.length>500)throw Error('راجع المبلغ والوصف ونوع المصروف وحساب الدفع');
 if(amount!==before&&amount.includes('.'))throw Error('المبلغ الجديد يجب أن يكون دون كسور');
 if(amount===before&&account===item.account_id&&category===item.category&&description===(item.description??''))throw Error('لم يتغير أي حقل');
 return {...result,amount,account_id:account,category,description};
}
export function expenseCashChanges(item,payload){
 if(payload.kind==='description')return [];
 if(payload.kind==='cancel')return [{account_id:item.account_id,amount:Number(item.amount)}];
 if(payload.account_id===item.account_id)return [{account_id:item.account_id,amount:decimalSum([item.amount,-Number(payload.amount)])}];
 return [{account_id:item.account_id,amount:Number(item.amount)},{account_id:payload.account_id,amount:-Number(payload.amount)}];
}
const messages={PARTNER_AMENDMENT_APPROVED:'لا يمكن تصحيح حركة صار بعدها اعتماد حسابات.',PARTNER_AMENDMENT_BALANCE:'التصحيح يجعل رصيد الشريك سالبًا.',PARTNER_AMENDMENT_CHANGED:'تغير مبلغ الحركة أو أُلغيت. حدّث السجل.',PARTNER_AMENDMENT_UNSUPPORTED:'هذه الحركة لا تقبل التصحيح.',INVALID_PARTNER_AMENDMENT:'راجع المبلغ الجديد وسبب التصحيح.',EXPENSE_IN_APPROVED_PERIOD:'المصروف ضمن فترة أرباح معتمدة؛ لم يتم تعديله.',EXPENSE_AMENDMENT_CHANGED:'تغير المصروف؛ حدّث السجل وراجع القيم.',EXPENSE_AMENDMENT_WHOLE_AMOUNT:'اكتب المبلغ الجديد دون كسور.',INVALID_EXPENSE_AMENDMENT:'راجع بيانات المصروف وسبب التعديل.',INSUFFICIENT_ACCOUNT_BALANCE:'رصيد حساب الدفع لا يكفي.',INVALID_PAYMENT_ACCOUNT:'حساب الدفع غير متاح.',REVISION_CHANGED:'تغيرت بيانات المحل. حدّثها قبل المحاولة.',EXPENSE_MOVEMENT_MISSING:'تعذر التحقق من حركة دفع المصروف.'};
export function amendmentMessage(error){return messages[error?.message]||null;}
export function amendmentRejected(action,error){return [PARTNER_AMENDMENT,EXPENSE_AMENDMENT].includes(action)&&error?.status>=400&&error.status<500&&Object.hasOwn(messages,error.message);}
