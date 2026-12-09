import {purchaseRoundedTotal,purchaseAmountExceeds} from './purchase-arithmetic.js';
import {decimalSum,compareDecimals} from './decimal-sum.js';

// OwnerPathScreen rounds EACH quantity × unit price HALF_UP, then adds.
// Reuse the existing decimal adapter, not binary multiplication/Math.round.
export function ownerSaleSubtotal(items){
 return purchaseRoundedTotal(items.map(item=>({quantity:item.quantity,cost:item.unit_sale_price})));
}
export function ownerSaleTotal(subtotal,discount='0'){
 if(purchaseAmountExceeds(discount,subtotal))throw new Error('الخصم أكبر من مجموع المبيعة');
 return decimalSum([subtotal,-Number(discount)]);
}

export function ownerSalePayment(total,payments,customerId,accounts){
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
 if(debt>0&&!customerId)throw Error('اختر الزبون لتسجيل الباقي عليه.');
 return {paid,debt};
}
