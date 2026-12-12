import {decimalProduct,decimalSum,compareDecimals} from './decimal-sum.js';
import {escape,money} from './ui.js';
import {ownerReturnModel,ownerReturnValues,ownerReturnEffect,ownerReturnStep,ownerReturnQuantity} from './owner-sale-return.js';

const validBalance=value=>value!=null&&String(value).trim()!==''&&Number.isFinite(Number(value));
const balanceOf=account=>validBalance(account?.balance)?account.balance:validBalance(account?.opening_balance)&&validBalance(account?.movement_net)?decimalSum([account.opening_balance,account.movement_net]):null;

export function openOwnerSaleReturn({sale,projectId,saleId,accounts,sheet,sheetError,onSubmit,onBack}){
 const model=ownerReturnModel(sale,projectId,saleId);
 const discounted=Number(sale.discount)>0||model.items.some(item=>Number(item.line_discount)>0);
 const body=`<article class="op-card"><small class="muted">إجمالي المبيعة</small><p class="op-big">${escape(money(model.total,2))}</p></article><h3>الأصناف المراد إرجاعها</h3><p class="muted small">أدخل الكمية بنفس وحدة المبيعة. إذا كان البيع بالكيلو، اكتب 0.300 لإرجاع 300 غرام.</p>${model.items.map(item=>`<article class="op-card return-item"><b>${escape(item.name)}</b><p class="muted small">الكمية المباعة: ${escape(item.sold)} · سعر وحدة البيع: ${escape(money(item.unit_price,4))}<br>المتاح للإرجاع الآن: ${escape(item.selectable)}</p><div class="owner-return-stepper" dir="ltr"><button type="button" class="outline" data-return-step="-1" data-item="${escape(item.id)}" aria-label="تقليل كمية ${escape(item.name)}">−</button><input name="ret-${escape(item.id)}" data-return-id="${escape(item.id)}" aria-label="كمية مرتجع ${escape(item.name)}" inputmode="decimal" value="0" ${item.selectable<=0?'disabled':''}><button type="button" class="outline" data-return-step="1" data-item="${escape(item.id)}" aria-label="زيادة كمية ${escape(item.name)}">+</button></div><div class="op-row"><small class="muted">${discounted?'الخصم محسوب ضمن إجمالي المرتجع أدناه':'قيمة إرجاع الصنف'}</small><b data-return-line="${escape(item.id)}" ${discounted?'hidden':''}></b></div></article>`).join('')}<button type="button" class="outline" data-return-all>اختيار كامل الكمية المتاحة للإرجاع</button>${model.unpaid?'<p class="op-banner">هذه مبيعة بالدين. الإرجاع سيخفض دين الزبون ويعيد الكمية للمخزون، دون رد مبلغ من أي حساب.</p>':`<fieldset class="transaction-account-options"><legend>حساب رد المبلغ</legend>${accounts.map((account,index)=>`<label class="choice"><input type="radio" name="account" value="${escape(account.id)}" ${index===0?'checked':''}><span>${escape(account.name)}${balanceOf(account)==null?'':` · المتاح ${escape(money(balanceOf(account),2))}`}</span></label>`).join('')}</fieldset>`}<label class="op-field">السبب (اختياري)<input name="reason"></label><article class="op-card" aria-live="polite"><p>قيمة المرتجع التقديرية: <b class="negative" data-return-refund></b></p><p>تخفيض دين الزبون: <b data-return-debt></b></p><p>المبلغ الذي سيُرد من الحساب: <b data-return-cash></b></p><p>قيمة المبيعة بعد المرتجع: <b data-return-after></b></p><p class="op-warn small" data-refund-balance-warning hidden>رصيد الحساب لا يكفي لرد المبلغ. اختر حسابًا آخر.</p><small class="muted">معاينة قبل التأكيد؛ القيم النهائية واعتماد المخزون والدين من الخادم.</small></article>`;
 const d=sheet(`مرتجع مبيعة · المبيعة ${sale.sale_number??''}`,body,[['تأكيد المرتجع',()=>{
  try{onSubmit(ownerReturnValues(model,selection(),d.querySelector('[name=account]:checked')?.value,accounts,d.querySelector('[name=reason]').value));}
  catch(error){sheetError(d,error.message);}
 }],['إلغاء',()=>{d.close();onBack?.();}]]);
 d.classList.add('owner-return-sheet');
 const lineTotals=new Map([...d.querySelectorAll('[data-return-line]')].map(row=>[row.dataset.returnLine,row]));
 const confirm=d.querySelector('[data-sheet-action="0"]');
 const inputs=new Map([...d.querySelectorAll('[data-return-id]')].map(input=>[input.dataset.returnId,input]));
 function selection(){return model.items.flatMap(item=>{const raw=inputs.get(item.id).value.trim(),quantity=ownerReturnQuantity(raw||'0');if(quantity>item.selectable)throw Error('الكمية أكثر من المتاح للإرجاع');return quantity>0?[{sale_item_id:item.id,quantity}]:[];});}
 function redraw(){try{
  const lines=selection(),selected=new Map(lines.map(row=>[row.sale_item_id,row.quantity]));
  for(const item of model.items)lineTotals.get(item.id).textContent=money(decimalProduct(item.unit_price,selected.get(item.id)||0),2);
  const totals=ownerReturnEffect(model,lines);
  d.querySelector('[data-return-refund]').textContent=money(totals.refund,2);
  d.querySelector('[data-return-debt]').textContent=money(totals.debtReduction,2);
  d.querySelector('[data-return-cash]').textContent=money(totals.cashRefund,2);
  d.querySelector('[data-return-after]').textContent=money(totals.remaining,2);
  const account=accounts.find(row=>row.id===d.querySelector('[name=account]:checked')?.value);
  const available=balanceOf(account);
  const insufficient=totals.cashRefund>0&&available!==null&&compareDecimals(available,totals.cashRefund)<0;
  d.querySelector('[data-refund-balance-warning]').hidden=!insufficient;
  confirm.disabled=!lines.length||!model.unpaid&&!account||insufficient;
  d.querySelector('[data-sheet-error]').hidden=true;
 }catch(error){
  confirm.disabled=true;
  d.querySelector('[data-refund-balance-warning]').hidden=true;
  for(const total of [...lineTotals.values(),...d.querySelectorAll('[data-return-refund],[data-return-debt],[data-return-cash],[data-return-after]')])total.textContent='—';
  sheetError(d,error.message);
 }}
 for(const input of inputs.values())input.addEventListener('input',redraw);
 for(const account of d.querySelectorAll('[name=account]'))account.addEventListener('change',redraw);
 d.querySelectorAll('[data-return-step]').forEach(button=>{
  const item=model.items.find(row=>row.id===button.dataset.item);button.disabled=item.selectable<=0;
  button.onclick=()=>{try{const input=inputs.get(item.id);input.value=ownerReturnStep(ownerReturnQuantity(input.value||'0'),Number(button.dataset.returnStep),item.selectable);redraw();}catch(error){sheetError(d,error.message);}};
 });
 d.querySelector('[data-return-all]').onclick=()=>{for(const item of model.items)inputs.get(item.id).value=item.selectable;redraw();};
 redraw();return d;
}
