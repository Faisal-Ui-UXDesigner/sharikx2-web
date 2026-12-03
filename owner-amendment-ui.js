import {escape,money} from './ui.js';
import {partnerMovementAmount,partnerAmendmentPayload,partnerAmendmentCashDelta,expenseAmendmentPayload,expenseCashChanges} from './owner-amendment.js';
const field=(title,name,value='',extra='')=>`<label class="op-field">${title}<input name="${name}" value="${escape(value)}" ${extra}></label>`;
const row=(title,value)=>`<div class="op-row"><span>${escape(title)}</span><b>${escape(value)}</b></div>`;
export function openPartnerAmendment({event,sheet,error,submit}){
 sheet('تصحيح حركة الشريك',row('المبلغ الحالي',money(partnerMovementAmount(event),2)),[['تصحيح المبلغ',()=>form(false)],['إلغاء الحركة',()=>form(true)]]);
 function form(cancel){sheet(cancel?'إلغاء حركة الشريك':'تصحيح مبلغ الحركة',row('المبلغ الحالي',money(partnerMovementAmount(event),2))+(cancel?'':field('المبلغ الصحيح','amount',partnerMovementAmount(event),'inputmode="decimal"'))+field('سبب التصحيح أو الإلغاء','reason'),[['مراجعة الأثر',dialog=>{try{
  const values=partnerAmendmentPayload(event,{mode:cancel?'cancel':'correct',amount:dialog.querySelector('[name=amount]')?.value,reason:dialog.querySelector('[name=reason]').value}),delta=partnerAmendmentCashDelta(event,values);
  sheet('راجع الأثر قبل التأكيد',row('قبل',money(values.expected_amount,2))+row('بعد',money(values.amount,2))+row('التغير في حساب الحركة الأصلي',money(delta,2))+`<p>${escape(values.reason)}</p><p class="muted">تظل الحركة الأصلية محفوظة في السجل. يتحقق الخادم من الأرصدة والفترات المعتمدة قبل الحفظ.</p>`,[[cancel?'تأكيد الإلغاء':'حفظ التصحيح',()=>submit(values)]]);
 }catch(value){error(dialog,value.message);}}]]);}
}
export function openOwnerExpenseAmendment({item,projectId,accounts,kind,sheet,error,submit}){
 const cancel=kind==='cancel',descriptionOnly=kind==='description';
 sheet(cancel?'إلغاء المصروف':'تعديل المصروف',row('المبلغ الحالي',money(item.amount,2))+(cancel?'':field('الوصف','description',item.description,'maxlength="500"')+(descriptionOnly?'':field('المبلغ الصحيح','amount',item.amount,'inputmode="decimal"')+`<label>النوع<select name="category"><option value="operating_expense" ${item.category==='operating_expense'?'selected':''}>مصروف</option><option value="daily_wage" ${item.category==='daily_wage'?'selected':''}>يومية</option></select></label><label>حساب الدفع<select name="account">${accounts.map(account=>`<option value="${escape(account.id)}" ${account.id===item.account_id?'selected':''}>${escape(account.name)} · ${escape(money(account.balance,2))}</option>`).join('')}</select></label>`))+field('سبب التعديل أو الإلغاء','reason'),[['مراجعة الأثر',dialog=>{
  const value=name=>dialog.querySelector(`[name=${name}]`)?.value;
  try{const payload=expenseAmendmentPayload(item,projectId,{kind,description:value('description'),amount:value('amount'),account_id:value('account'),category:value('category'),reason:value('reason')});
   sheet('راجع تعديل المصروف',row('المبلغ السابق',money(item.amount,2))+row('المبلغ بعد',money(cancel?0:payload.amount,2))+expenseCashChanges(item,payload).map(change=>row('التغير في '+(accounts.find(account=>account.id===change.account_id)?.name||'حساب الدفع'),money(change.amount,2))).join('')+`<p>${escape(payload.description||item.description)}</p><p>${escape(payload.reason)}</p><p class="muted">يحفظ التعديل في السجل. يرفض الخادم تعديل المبالغ في الفترات المعتمدة أو عند تغير المصروف.</p>`,[[cancel?'تأكيد الإلغاء':'حفظ التعديل',()=>submit(payload)]]);
  }catch(value){error(dialog,value.message);}
 }]]);
}
