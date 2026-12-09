import {compareDecimals,decimalSumText} from './decimal-sum.js';

export function partnerExitDraft(state,partnerId,shares){
 const ids=(state?.profit?.partners||[]).filter(row=>!row.exited).map(row=>row.id);
 const active=new Set(ids),seen=new Set();
 if(state?.opening_locked!==true||!active.has(partnerId)||active.size<2||active.size!==ids.length||ids.some(id=>!id))
  throw Error('لا يمكن إخراج الشريك من القائمة الحالية.');
 if(!Array.isArray(shares)||shares.length!==active.size-1)throw Error('أدخل نسبة لكل شريك باقٍ.');
 const checked=shares.map(({id,share})=>{
  const value=String(share??'');
  if(id===partnerId||!active.has(id)||seen.has(id)||!/^\d+(?:\.\d{1,4})?$/.test(value)||compareDecimals(value,100)>0)
   throw Error('راجع نسب الشركاء الباقين.');
  seen.add(id);return {id,share:decimalSumText([value])};
 });
 if(decimalSumText(checked.map(row=>row.share))!=='100')throw Error('مجموع نسب الشركاء الباقين لازم يكون 100%.');
 return {partner_id:partnerId,shares:checked};
}

export function matchingPartnerExitDraft(draft,values){
 if(!draft||values?.kind!=='exit'||draft.partner_id!==values.partner_id||
    !Array.isArray(draft.shares)||!Array.isArray(values.shares)||draft.shares.length!==values.shares.length)return false;
 const saved=new Map(draft.shares.map(row=>[row.id,String(row.share)]));
 return saved.size===values.shares.length&&new Set(values.shares.map(row=>row.id)).size===saved.size&&
  values.shares.every(row=>saved.get(row.id)===String(row.share));
}

export const OFFLINE_SHARES='shares';
export const offlineSharesProtocol=Object.freeze({version:17,capability:'offline_partner_shares_bridge',label:'اتفاق نسب الربح'});
export const offlineSharesSupported=state=>state?.opening_locked===true&&Number(state[offlineSharesProtocol.capability])===1;

export function offlineSharesIntent(state,shares){
 const people=(state.profit?.partners||[]).filter(person=>!person.exited),expected=new Map();
 for(const {id,share} of people){
  if(!id||expected.has(id)||share==null||!/^\d+(?:\.\d{1,4})?$/.test(String(share))||compareDecimals(share,100)>0)
   throw Error('تعذر التحقق من نسب الربح المؤكّدة.');
  expected.set(id,Number(share));
 }
 if(!Array.isArray(shares)||!expected.size||shares.length!==expected.size)throw Error('أدخل نسبة لكل شريك.');
 const seen=new Set(),checked=shares.map(({id,share})=>{
  if(!expected.has(id)||seen.has(id)||!/^\d+(?:\.\d{1,4})?$/.test(String(share))||compareDecimals(share,100)>0)
   throw Error('راجع النسب المدخلة لكل شريك.');
  seen.add(id);return {id,share:String(share)};
 });
 if(decimalSumText(checked.map(row=>row.share))!=='100')throw Error('مجموع نسب الربح لازم يكون 100%.');
 return {shares:checked,expected_shares:Object.fromEntries(expected)};
}

export const offlinePartnerProtocols=Object.freeze({
 partner_loan:{version:11,capability:'offline_partner_loan_bridge',field:'loan_payable',checkpoint:'expected_loan',label:'قرض من الشريك للمحل'},
 loan_repayment:{version:12,capability:'offline_partner_loan_repayment_bridge',field:'loan_payable',checkpoint:'expected_loan',outgoing:true,limited:true,label:'ردّ قرض للشريك'},
 capital_increase:{version:13,capability:'offline_partner_capital_bridge',field:'capital',checkpoint:'expected_capital',label:'زيادة رأس مال'},
 capital_return:{version:13,capability:'offline_partner_capital_bridge',field:'capital',checkpoint:'expected_capital',outgoing:true,limited:true,label:'رد رأس مال'},
 profit_withdrawal:{version:14,capability:'offline_profit_withdrawal_bridge',field:'prior_profit',checkpoint:'expected_profit',outgoing:true,limited:true,label:'سحب ربح معتمد'},
 cash_borrowing:{version:15,capability:'offline_partner_debts_bridge',field:'cash_debt',checkpoint:'expected_debt',outgoing:true,label:'سلفة من المحل للشريك'},
 cash_debt_repayment:{version:15,capability:'offline_partner_debts_bridge',field:'cash_debt',checkpoint:'expected_debt',limited:true,label:'سداد سلفة للمحل'},
 loss_debt_repayment:{version:15,capability:'offline_partner_debts_bridge',field:'debt',checkpoint:'expected_debt',limited:true,label:'تسديد دين الخسارة'},
 exit_payment:{version:16,capability:'offline_exit_payment_bridge',checkpoint:'expected_exit_balance',limited:true,label:'تسوية رصيد الخروج'}
});

export function offlinePartnerSupported(state,kind){
 const protocol=offlinePartnerProtocols[kind];
 return !!protocol&&state?.opening_locked===true&&Number(state[protocol.capability])===1;
}
export function offlineWithdrawalSettlement(state){
 return Number(state?.fraction_settlement_bridge)===1&&state.fraction_settlement_actions?.includes('profit_withdrawal');
}
export function offlinePartnerIntent(state,rows,action,values){
 const rule=offlinePartnerProtocols[action],exiting=action==='exit_payment',id=values.partner_id;
 if(!offlinePartnerSupported(state,action))throw Error('هذه الحركة تحتاج اتصالًا بالخادم.');
 if(rows.some(row=>offlinePartnerProtocols[row.action]&&row.values.partner_id===id))
  throw Error('في حركة محفوظة لهذا الشريك. زامنها قبل تسجيل حركة ثانية.');
 const account=state.money?.accounts?.find(row=>row.id===values.account_id&&row.active!==false);
 if(!account)throw Error('حساب الدفع أو الاستلام غير متاح.');
 const person=exiting?state.profit?.exit_balances?.find(row=>row.partner_id===id):
  state.profit?.partners?.find(row=>row.id===id&&!row.exited);
 if(!person||(exiting?person.entitlement==null||person.paid==null:person[rule.field]==null))
  throw Error('الرصيد المؤكد للشريك غير متاح. حدّث كشف الحساب.');
 const balance=exiting?decimalSumText([person.entitlement,String(person.paid).startsWith('-')?String(person.paid).slice(1):'-'+person.paid]):decimalSumText([person[rule.field]]);
 if(!/^-?\d{1,18}(?:\.\d{1,20})?$/.test(balance)||(!exiting&&balance.startsWith('-'))||(rule.checkpoint==='expected_loan'&&(!/^\d{1,12}(?:\.\d{1,2})?$/.test(balance)||compareDecimals(balance,'1000000000000')>=0)))
  throw Error('راجع رصيد الشريك المؤكد.');
 const amount=String(values.amount);
 if(!/^\d{1,12}(?:\.\d{1,2})?$/.test(amount)||compareDecimals(amount,0)<=0||compareDecimals(amount,'1000000000000')>=0)throw Error('أدخل مبلغًا صحيحًا أكبر من صفر، حتى منزلتين عشريتين.');
 if(rule.limited&&compareDecimals(amount,balance.replace(/^-/,''))>0)throw Error('المبلغ يتجاوز الرصيد المؤكّد للشريك لهذه الحركة.');
 const withdrawal=action==='profit_withdrawal',settled=withdrawal&&offlineWithdrawalSettlement(state);
 if(withdrawal&&!settled&&!Number.isInteger(Number(amount)))throw Error('تسوية كسور السحب تحتاج تحديث الخادم.');
 const outgoing=rule.outgoing||(exiting&&compareDecimals(balance,0)>0);
 return {wire:{kind:action,partner_id:id,account_id:account.id,amount,[rule.checkpoint]:balance,...(settled?{fraction_settlement_version:1}:{})},
  local:{reserve:outgoing?(settled?Math.floor(Number(amount)):amount):0}};
}
