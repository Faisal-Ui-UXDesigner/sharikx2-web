import {escape,money,timestamp} from './ui.js';
import {offlinePaymentAmount,offlineTradeLabel} from './owner-offline-trade.js';

export function offlineDebtPaymentsMarkup(rows,accountName,review=''){
 return rows.map(({action,values,local,recorded_at})=>{
  const amount=local?.amount??offlinePaymentAmount(action,values);
  const sources=values.sources??(values.account_id?[{account_id:values.account_id,amount}]:[]);
  const label=action==='debt_action'?(values.kind==='transfer'?'نقل دين':'شطب دين'):offlineTradeLabel(action);
  const accounts=sources.map(source=>[accountName(source.account_id)||'حساب الدفع',money(source.amount,2)].join(' · ')).join('، ');
  return `<article class="op-card debt-movement offline-trade-operation" data-offline-debt-payment>
   <div class="op-row"><b>${escape(label)}</b><bdi>${action==='sale_return'?'≈ ':''}${escape(money(amount,2))}</bdi></div>
   <div class="op-row"><small class="muted"><bdi>${escape(timestamp(recorded_at))}</bdi></small><span class="op-pill">${review?'تحتاج مراجعة':'بانتظار المزامنة'}</span></div>
   <small class="muted">${escape(accounts)}</small>${(values.note||values.reason)?`<p>${escape(values.note||values.reason)}</p>`:''}
   ${review?`<p class="muted small">${escape(review)}</p>`:''}
  </article>`;
 }).join('');
}
