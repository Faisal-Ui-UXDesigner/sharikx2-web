import {escape,money} from './ui.js';
import {purchaseLineTotal} from './purchase-arithmetic.js';

const row=(label,value)=>`<div class="op-row"><span>${escape(label)}</span><b>${escape(money(value,2))}</b></div>`;

export function ownerPurchaseReviewMarkup({values,amounts,products,accounts,supplierName}){
 const names=new Map(products.map(({product})=>[product.id,product]));
 const accountNames=new Map(accounts.map(account=>[account.id,account.name]));
 const lines=values.items.map(line=>{
  const product=names.get(line.product_id);
  return `<div class="purchase-review-line"><span><b>${escape(product?.name||'صنف')}</b><small class="muted">${escape(line.quantity_pieces)} ${escape(product?.base_unit||'')} × ${escape(money(line.unit_cost,4))}</small></span>
   <b>${escape(money(purchaseLineTotal(line.quantity_pieces,line.unit_cost),2))}</b></div>`;
 });
 return `<section class="op-card"><h3>الأصناف المضافة</h3>${lines.join('')}</section>
 <section class="op-card"><h3>المورد</h3><b>${escape(supplierName||'بدون مورد — دفع كامل')}</b></section>
 <section class="op-card"><h3>ملخص الدفع</h3>${row('إجمالي الفاتورة',amounts.gross)}
 ${amounts.discount>0?row('تسوية الكسور من تكلفة البضاعة',amounts.discount)+row('صافي الفاتورة',amounts.total):''}
 ${row('المدفوع الآن',amounts.paid)}
 ${values.payments.map(payment=>row(accountNames.get(payment.account_id)||'حساب الدفع',payment.amount)).join('')}
 ${row('المتبقي قبل أي رصيد دائن',amounts.debt)}
 ${amounts.debt>0?'<p class="op-banner warn">بعد التأكيد، الباقي يسجل دينًا للمورد.</p>':''}</section>`;
}
