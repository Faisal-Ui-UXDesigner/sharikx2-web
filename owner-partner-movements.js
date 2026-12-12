import {decimalSum} from './decimal-sum.js';
import {number} from './owner-path-store.js';

export const movementGroups=[
 ['الأرباح',['profit_withdrawal']],['رأس المال',['capital_increase','capital_return']],
 ['قرض الشريك للمحل',['partner_loan','loan_repayment']],['سلفة الشريك من المحل',['cash_borrowing','cash_debt_repayment']]
];
export const movements={
 profit_withdrawal:{title:'سحب ربح معتمد',description:'السحب من الأرباح المعتمدة المتاحة للشريك.',field:'prior_profit',balance:'الأرباح المعتمدة المتاحة للسحب'},
 capital_increase:{title:'زيادة رأس مال',description:'الشريك يضيف مبلغًا إلى رأس ماله.',field:'capital',balance:'رأس المال المسجّل',incoming:true,increases:true},
 capital_return:{title:'رد رأس مال',description:'المحل يردّ جزءًا من رأس المال للشريك.',field:'capital',balance:'رأس المال المسجّل'},
 partner_loan:{title:'قرض من الشريك للمحل',description:'الشريك يسلّف المحل.',field:'loan_payable',balance:'القرض المستحق للشريك',incoming:true,increases:true},
 loan_repayment:{title:'ردّ قرض للشريك',description:'المحل يردّ من القرض للشريك.',field:'loan_payable',balance:'القرض المستحق للشريك'},
 cash_borrowing:{title:'سلفة من المحل للشريك',description:'المحل يسلّف الشريك مبلغًا.',field:'cash_debt',balance:'السلفة المستحقة للمحل',increases:true},
 cash_debt_repayment:{title:'سداد سلفة للمحل',description:'الشريك يردّ من السلفة للمحل.',field:'cash_debt',balance:'السلفة المستحقة للمحل',incoming:true,debtKind:'cash'},
 loss_debt_repayment:{title:'تسجيل دفعة من دين الخسارة',description:'الشريك يدفع جزءًا من دين الخسارة المسجّل عليه.',field:'debt',balance:'دين الخسارة المتبقي',incoming:true,debtKind:'loss'}
};
const known=value=>['number','string'].includes(typeof value)&&String(value).trim()!==''&&Number.isFinite(Number(value));
const subtract=(left,right)=>decimalSum([left,Number(right)<0?String(right).slice(1):'-'+String(right)]);
export const approvedWithdrawal=partner=>known(partner?.prior_profit)?Math.max(0,Number(partner.prior_profit)):0;
export const exitBalance=exit=>known(exit?.entitlement)&&known(exit?.paid)?subtract(exit.entitlement,exit.paid):null;

export function exitPaymentReview(exit, amount){
 const remaining=exitBalance(exit);
 const incoming=remaining<0;
 const before=remaining===null?null:Math.abs(remaining);
 const blocked=before===null||!known(amount)||Number(amount)<=0||Number(amount)>before;
 return {incoming,before,after:blocked?null:subtract(before,amount),blocked};
}

export function partnerAccountEffect(account, cash, incoming){
 if(!account||!known(cash)||Number(cash)<0)return null;
 const before=known(account.balance)?account.balance:
  known(account.opening_balance)&&known(account.movement_net)?decimalSum([account.opening_balance,account.movement_net]):null;
 if(before===null)return null;
 return {before,after:incoming?decimalSum([before,cash]):subtract(before,cash)};
}

export function partnerMovementValues({kind,partner,accounts,accountId,raw,exit}){
 let amount;
 try{amount=number(raw,2,'1000000000000');}catch{throw Error('أدخل مبلغًا صحيحًا حتى منزلتين عشريتين.');}
 if(Number(amount)<=0)throw Error('أدخل مبلغًا أكبر من صفر.');
 if(!accounts.some(account=>account.id===accountId))throw Error('اختر الحساب.');
 if(kind==='profit_withdrawal'&&Number(amount)>approvedWithdrawal(partner))throw Error('المبلغ يتجاوز الأرباح المعتمدة المتاحة للسحب.');
 if(kind==='exit_payment'){
  if(exitPaymentReview(exit,amount).blocked)throw Error('المبلغ يتجاوز رصيد الخروج المتبقي.');
 }
 const values={partner_id:partner.id,account_id:accountId,amount};
 const debtKind=movements[kind]?.debtKind;
 if(debtKind)values.debt_kind=debtKind;
 return {values,action:debtKind?'debt_repayment':kind};
}

export function partnerMovementReview(preview,partner){
 const {kind,values={},plan,fraction_settlement:settlement}=preview;
 const key=kind==='debt_repayment'?(values.debt_kind==='cash'?'cash_debt_repayment':'loss_debt_repayment'):kind;
 const action=movements[key];
 if(!action)return null;
 const projected=plan?.partners?.find(row=>row.id===values.partner_id);
 const field=key==='loss_debt_repayment'?'loss_debt':action.field;
 let before=known(projected?.[field])?projected[field]:null;
 if(key==='profit_withdrawal'){
  before=before!==null&&known(projected?.profit_change)?subtract(before,projected.profit_change):null;
 }
 const amount=known(values.amount)?values.amount:null;
 const after=before===null||amount===null?null:action.increases?decimalSum([before,amount]):subtract(before,amount);
 const split=key==='profit_withdrawal'&&amount!==null&&known(settlement?.cash_amount)&&known(settlement?.discount_amount)&&Number(settlement.cash_amount)>=0&&Number(settlement.discount_amount)>0&&decimalSum([settlement.cash_amount,settlement.discount_amount])===Number(amount);
 const blocked=(after!==null&&after<0)||key==='profit_withdrawal'&&(amount===null||Number(amount)<=0||Number(amount)>approvedWithdrawal(partner));
 return {action,amount,before,after,blocked,settlement:split?settlement:null};
}
