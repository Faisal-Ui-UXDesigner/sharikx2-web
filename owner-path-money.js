import {purchaseRoundedTotal,purchaseAmountExceeds} from './purchase-arithmetic.js';
import {decimalSum,compareDecimals} from './decimal-sum.js';

// OwnerPathScreen rounds EACH quantity × unit price HALF_UP, then adds.
// Reuse the existing decimal adapter, not binary multiplication/Math.round.
export function ownerSaleSubtotal(items){
 return purchaseRoundedTotal(items.map(item=>({quantity:item.quantity,cost:item.unit_sale_price})));
}
export const expenseCashAmount=({amount,fraction_settlement_version})=>Number(fraction_settlement_version)===1?Math.floor(Number(amount)):amount;

export function ownerExpenseSettlement(amount,state){
 const enabled=Number(state?.fraction_settlement_bridge)===1&&state.fraction_settlement_actions?.includes('expense')===true;
 const original=Number(amount);
 if(!Number.isFinite(original)||original<=0)throw Error('اكتب مبلغ المصروف');
 if(!enabled&&!Number.isInteger(original))throw Error('تسوية الكسور تحتاج تحديث الخادم أولًا');
 const fields=enabled?{fraction_settlement_version:1}:{};
 const payable=Number(expenseCashAmount({amount,...fields}));
 return {payable,discount:decimalSum([amount,-payable]),fields};
}

export function ownerSaleTotal(subtotal,discount='0'){
 if(purchaseAmountExceeds(discount,subtotal))throw new Error('الخصم أكبر من مجموع المبيعة');
 return decimalSum([subtotal,-Number(discount)]);
}

const checkoutFailures={
 OUT_OF_STOCK:'لم تُسجّل المبيعة لأن المخزون تغيّر. السلة محفوظة؛ راجع الكميات المتاحة.',
 STOCK_SOURCE_CHANGED:'لم تُسجّل المبيعة لأن المخزون تغيّر. السلة محفوظة؛ راجع الكميات المتاحة.',
 REVISION_CONFLICT:'لم تُسجّل المبيعة لأن بيانات المحل تغيّرت. السلة محفوظة؛ راجع الأصناف والكميات.'
};
export function saleCheckoutRejection(error){
 if(error?.status!==400||typeof error.message!=='string')return null;
 const code=error.message.split(':',1)[0];
 return Object.hasOwn(checkoutFailures,code)?checkoutFailures[code]:null;
}

export function ownerSalePayment(total,payments,customerId,accounts,{requireCustomer=true}={}){
 const seen=new Set();
 for(const row of payments){
  if(seen.has(row.account_id)||!accounts.some(account=>account.id===row.account_id&&account.active!==false)||
     !/^\d+(?:\.\d{1,2})?$/.test(String(row.amount))||compareDecimals(row.amount,0)<=0)
   throw Error('راجع مبالغ الدفع وحساباته.');
  seen.add(row.account_id);
 }
 const paid=decimalSum(payments.map(row=>row.amount));
 if(compareDecimals(paid,total)>0)throw Error('المبالغ المدفوعة أكثر من مجموع المبيعة.');
 const debt=decimalSum([total,-paid]);
 if(requireCustomer&&debt>0&&!customerId)throw Error('اختر الزبون لتسجيل الباقي عليه.');
 return {paid,debt};
}
