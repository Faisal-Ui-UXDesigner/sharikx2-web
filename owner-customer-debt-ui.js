import {escape,money,timestamp,status} from './ui.js';
import {icon} from './owner-path-icons.js';
import {listSkeleton} from './primary-page-ui.js';
import {appendContactAction} from './contact-ui.js';
import {purchaseAmountExceeds,purchaseRemaining} from './purchase-arithmetic.js';
import {number} from './owner-path-store.js';
import {loadCustomerLedger} from './debt-details.js';
import {openOwnerOperationDetails} from './owner-operation-details-ui.js';

const amountCap='1000000000000';
const price=value=>escape(money(value,2));
const valueRow=(label,value)=>`<div class="op-row"><span>${escape(label)}</span><b>${escape(value)}</b></div>`;
const eligibleReturn=sale=>!['pending','draft','returned','cancelled','written_off'].includes(sale.status);
const eligibleTransfer=sale=>eligibleReturn(sale)&&Number(sale.debt_amount)>0&&Number(sale.paid_amount)===0&&Math.abs(Number(sale.debt_amount)-Number(sale.total))<0.005;
const phoneText=person=>person.phone&&!String(person.phone).startsWith('manual-')?person.phone:'';

function movementMarkup(row,person,index,can){
 let title,amount,notes='';
 if(row.type==='sale'){
  title='مبيعة #'+(row.sale_number??'—');
  amount=row.total;
  notes=`${row.status?`<small class="muted">${escape(status(row.status))}</small>`:''}
   ${Number(row.debt_amount)>0?valueRow('المتبقي من المبيعة',money(row.debt_amount,2)):''}
   ${Array.isArray(row.items)?row.items.map(item=>valueRow(`${item.product_name} × ${item.quantity}`,money(item.line_total,2))).join(''):''}
   ${(can.return&&eligibleReturn(row)||can.transfer&&eligibleTransfer(row))?`<button type="button" class="outline" data-customer-sale-actions="${index}">إجراءات المبيعة والدين</button>`:''}`;
 }else if(row.type==='return'){
  title='مرتجع مبيعة #'+(row.sale_number??'—');amount=row.total;
 }else if(row.type==='payment'){
  title='تسديد دفعة';amount=row.amount;notes=row.note?`<p>${escape(row.note)}</p>`:'';
 }else{
  const incoming=row.to_customer_id===person.id;
  title=row.kind==='writeoff'?'شطب دين — خسارة مسجلة':incoming?'دين منقول إلى هذا الزبون':'دين نُقل إلى زبون آخر';
  amount=row.amount;
  notes=[row.kind==='transfer'?(incoming?row.from_name:row.to_name):'',row.reason].filter(Boolean).map(value=>`<p>${escape(value)}</p>`).join('');
 }
 return `<article class="op-card debt-movement"><div class="op-row"><b>${escape(title)}</b><strong>${price(amount)}</strong></div>
  ${notes}<small class="muted">${escape(timestamp(row.paid_at||row.completed_at||row.created_at))}</small>
  ${row.type==='payment'||row.type==='sale'||row.saleId?`<button type="button" class="outline" data-ledger-movement="${index}">${row.type==='payment'?'تفاصيل الدفعة':row.type==='return'?'عرض المرتجع':'عرض المبيعة'}</button>`:''}</article>`;
}

export function renderCustomerLedgerMovements({api,projectId,host,owner,person,ledger,isCurrent,can={},onSaleActions}){
 host.innerHTML=ledger.rows.map((row,index)=>movementMarkup(row,person,index,can)).join('')||'<p class="muted">لا توجد حركات دين مسجلة بعد.</p>';
 if(ledger.actionsUnavailable)host.insertAdjacentHTML('afterbegin','<p class="muted small">تعذر تحميل سجل الشطب ونقل الديون.</p>');
 const openSale=(id,returnId,parent=owner,current=isCurrent)=>openOwnerOperationDetails({api,owner:parent,projectId,kind:'sales',id,returnId,isCurrent:current});
 for(const button of host.querySelectorAll('[data-ledger-movement]'))button.onclick=()=>{
  if(!isCurrent())return;
  const row=ledger.rows[Number(button.dataset.ledgerMovement)];
  if(row.type!=='payment'){openSale(row.type==='sale'?row.id:row.saleId,row.type==='return'?row.id:undefined);return;}
  if(owner.querySelector('.customer-payment-details'))return;
  const detail=owner.ownerDocument.createElement('dialog');detail.className='customer-payment-details';
  detail.innerHTML=`<h2>تفاصيل الدفعة</h2>${valueRow('قيمة الدفعة',money(row.amount,2))}
   ${row.account?.name?valueRow('حساب الاستلام',row.account.name):''}${valueRow('التاريخ',timestamp(row.paid_at||row.created_at))}
   ${row.note?valueRow('الملاحظة',row.note):''}
   ${row.allocations.length?'<h3>المبيعات المرتبطة بالدفعة</h3>':''}
   ${row.allocations.map((item,index)=>`<div class="op-row">${item.id?`<button class="outline" type="button" data-payment-sale="${index}">عرض المبيعة ${item.number==null?'':'#'+escape(item.number)}</button>`:'<span>مبيعة منقولة إلى حساب آخر</span>'}<b>${price(item.amount)}</b></div>`).join('')}
   <button type="button" data-close-payment class="outline">رجوع</button>`;
  const current=()=>isCurrent()&&detail.isConnected&&detail.open;
  const close=()=>{detail.remove();if(isCurrent())button.focus({preventScroll:true});};
  detail.querySelector('[data-close-payment]').onclick=close;
  detail.oncancel=event=>{event.preventDefault();close();};
  detail.querySelectorAll('[data-payment-sale]').forEach(control=>control.onclick=()=>{if(current())openSale(row.allocations[Number(control.dataset.paymentSale)].id,undefined,detail,current);});
  owner.append(detail);detail.showModal();
 };
 for(const button of host.querySelectorAll('[data-customer-sale-actions]'))button.onclick=()=>{
  if(isCurrent())onSaleActions?.(ledger.rows[Number(button.dataset.customerSaleActions)]);
 };
}

export function openOwnerCustomerLedger({api,projectId,container,person,isCurrent,sheet,onCollect,onWriteoff,onTransfer,onReturn,onDebtSale,offline=false,pendingMarkup='',cachedLedger,saveLedger}){
 if(!container.isConnected||!isCurrent()||container.querySelector('.owner-customer-ledger'))return;
 const dialog=document.createElement('dialog');
 dialog.className='supplier-account-page owner-customer-ledger';
 dialog.setAttribute('aria-labelledby','customer-ledger-title');
 dialog.innerHTML=`<header class="supplier-account-header"><span data-ledger-contact></span><h2 id="customer-ledger-title">سجل دين الزبون</h2>
  <button type="button" class="outline" data-ledger-back aria-label="رجوع">${icon('back')}</button></header><div class="details">
  <section class="op-card debt-ledger-summary"><div><strong>${escape(person.name)}</strong>${phoneText(person)?`<small class="muted"><bdi>${escape(phoneText(person))}</bdi></small>`:''}</div>
  <div><small class="muted">الدين الحالي</small><strong class="${person.calculated_debt>.009?'danger-text':'success-text'}">${price(person.calculated_debt)}</strong></div></section>
  <div class="transaction-fields debt-ledger-actions">
  ${onDebtSale?'<button type="button" class="outline" data-ledger-sale>إضافة مبيعة بالدين</button>':''}
  ${person.calculated_debt>.009&&onCollect?'<button type="button" class="primary" data-ledger-collect>تسديد دفعة</button>':''}
  ${person.calculated_debt>.009&&onWriteoff?'<button type="button" class="outline danger-text" data-ledger-writeoff>شطب دين غير قابل للتحصيل</button>':''}
  </div><h3>سجل الحركات</h3>${pendingMarkup}<div class="transaction-fields" data-customer-movements></div></div>`;
 const previous=document.activeElement;
 container.append(dialog);
 dialog.showModal();
 const current=()=>dialog.isConnected&&dialog.open&&isCurrent();
 const close=()=>{dialog.remove();if(isCurrent()&&previous?.isConnected)previous.focus({preventScroll:true});};
 dialog.querySelector('[data-ledger-back]').onclick=close;
 dialog.oncancel=event=>{event.preventDefault();close();};
 appendContactAction(dialog.querySelector('[data-ledger-contact]'),{phone:phoneText(person),isCurrent:current});
 for(const [selector,action] of [['sale',onDebtSale],['collect',onCollect],['writeoff',onWriteoff]]){
  const button=dialog.querySelector(`[data-ledger-${selector}]`);
  if(button)button.onclick=()=>{if(current()){close();action(person);}};
 }
 const host=dialog.querySelector('[data-customer-movements]');
 async function load(){
  host.innerHTML=listSkeleton('جارٍ تحميل سجل الدين');
  try{
   const ledger=offline?cachedLedger:await loadCustomerLedger(api,projectId,person.id);
   if(!current())return;
   if(!ledger){host.innerHTML='<p class="muted small">افتح سجل الزبون وأنت متصل لتتاح الحركات هنا.</p>';return;}
   if(!offline)saveLedger?.(ledger);
   renderCustomerLedgerMovements({api,projectId,host,owner:dialog,person,ledger,isCurrent:current,can:{transfer:!!onTransfer,return:!!onReturn},onSaleActions:sale=>{
    const actions=[];
    if(onReturn&&eligibleReturn(sale))actions.push(['إرجاع أصناف المبيعة',()=>{close();onReturn(sale.id,person.id);}]);
    if(onTransfer&&eligibleTransfer(sale))actions.push(['نقل الدين إلى زبون آخر',()=>{close();onTransfer(person,sale);}]);
    actions.push(['رجوع',box=>box.close()]);
    sheet('إجراءات المبيعة والدين',`<p class="muted">مبيعة #${escape(sale.sale_number??'—')}</p>`,actions);
   }});
  }catch{
   if(!current())return;
   host.innerHTML='<p role="alert">تعذر تحميل سجل الدين.</p><button type="button" class="outline">إعادة المحاولة</button>';
   host.querySelector('button').onclick=load;
  }
 }
 void load();
 return dialog;
}

function debtAmount(raw,debt){
 const amount=number(raw,2,amountCap);
 if(Number(amount)<=0||purchaseAmountExceeds(amount,debt))throw Error('أدخل مبلغًا أكبر من صفر ولا يتجاوز الدين الحالي');
 return amount;
}

export function openOwnerCustomerCollection({person,accounts,defaultAccountId,sheet,sheetError,onSubmit,onBack}){
 const debt=person.calculated_debt;
 let reviewed=null;
 const dialog=sheet('تسديد دفعة',`<div class="transaction-fields" data-collection-fields>
  <section class="op-card">${valueRow(person.name,money(debt,2))}
  <label class="op-field">قيمة الدفعة<input name="amount" dir="ltr" inputmode="decimal" autocomplete="off"></label>
  <p class="muted small" data-collection-remaining aria-live="polite">المتبقي بعد السداد: ${price(debt)}</p>
  <button type="button" class="outline" data-collection-full>تسديد كامل الدين</button></section>
  <fieldset class="transaction-account-options"><legend>استلام المبلغ عبر</legend>${accounts.map(account=>`<label class="choice"><input type="radio" name="account" value="${escape(account.id)}" ${account.id===defaultAccountId?'checked':''}><span>${escape(account.name)}</span></label>`).join('')}</fieldset>
  <label class="op-field">ملاحظة اختيارية<input name="note"></label></div><section class="op-card" data-collection-review hidden></section>`,
  [['مراجعة الدفعة',box=>{
   if(reviewed){onSubmit(reviewed);return;}
   try{
    const amount=debtAmount(input.value,debt),account=accounts.find(row=>row.id===box.querySelector('[name=account]:checked')?.value);
    if(!account)throw Error('اختر حساب استلام الدفعة');
    const note=box.querySelector('[name=note]').value;
    reviewed={customer_id:person.id,account_id:account.id,amount,note};
    review.innerHTML=valueRow('الزبون',person.name)+valueRow('قيمة الدفعة',money(amount,2))+valueRow('حساب الاستلام',account.name)+valueRow('المتبقي بعد السداد',money(purchaseRemaining(debt,amount),2))+(note?valueRow('الملاحظة',note):'');
    showReview();
   }catch(error){sheetError(box,error.message==='INVALID_NUMBER'||error.message==='VALUE_REQUIRED'?'أدخل مبلغًا صالحًا للسداد':error.message);}
  }],['رجوع',box=>{if(reviewed){reviewed=null;showReview();}else{box.close();onBack?.();}}]]);
 const input=dialog.querySelector('[name=amount]'),review=dialog.querySelector('[data-collection-review]');
 function showReview(){
  dialog.querySelector('[data-collection-fields]').hidden=!!reviewed;
  review.hidden=!reviewed;
  dialog.querySelector('[data-sheet-action="0"]').textContent=reviewed?'تأكيد تسجيل الدفعة':'مراجعة الدفعة';
  dialog.querySelector('[data-sheet-error]').hidden=true;
 }
 function update(){
  const display=dialog.querySelector('[data-collection-remaining]');
  try{const amount=input.value.trim()?debtAmount(input.value,debt):0;display.textContent='المتبقي بعد السداد: '+money(purchaseRemaining(debt,amount),2);}
  catch{display.textContent='راجع مبلغ الدفعة';}
  dialog.querySelector('[data-sheet-error]').hidden=true;
 }
 input.oninput=update;
 dialog.querySelector('[data-collection-full]').onclick=()=>{input.value=String(debt);update();};
}

export function openOwnerDebtCorrection({person,sale,targets=[],sheet,sheetError,onSubmit,onBack}){
 const transfer=!!sale,debt=transfer?sale.debt_amount:person.calculated_debt;
 const title=transfer?'نقل الدين إلى زبون آخر':'شطب دين غير قابل للتحصيل';
 const dialog=sheet(title,`<div class="transaction-fields"><section class="op-card">${valueRow(person.name,money(debt,2))}
  <p class="muted small">${transfer?'سينتقل كامل دين هذه المبيعة إلى الزبون المحدد.':'سيقل الدين وتُسجل خسارة تخصم من الربح دون تغيير المخزون أو أرصدة الحسابات.'}</p></section>
  ${transfer?`<label class="op-field">الزبون الجديد<select name="target"><option value="">اختر الزبون</option>${targets.map(row=>`<option value="${escape(row.id)}">${escape(row.name)}${phoneText(row)?' · '+escape(phoneText(row)):''}</option>`).join('')}</select></label>`:'<label class="op-field">مبلغ الشطب<input name="amount" inputmode="decimal" dir="ltr"></label><p class="muted" data-writeoff-remaining aria-live="polite"></p>'}
  <label class="op-field">${transfer?'سبب نقل الدين':'سبب الشطب'}<input name="reason" required></label></div>`,[
  [transfer?'تأكيد النقل':'تأكيد الشطب وتسجيل خسارة',box=>{
   try{
    const reason=box.querySelector('[name=reason]').value.trim();
    if(!reason)throw Error(transfer?'أدخل سبب النقل':'أدخل سبب الشطب');
    const amount=debtAmount(transfer?debt:box.querySelector('[name=amount]').value,debt);
    const values={kind:transfer?'transfer':'writeoff',customer_id:person.id,amount,reason};
    if(transfer){
     const target=box.querySelector('[name=target]').value;
     if(!targets.some(row=>row.id===target))throw Error('اختر الزبون الذي سيُنقل إليه الدين');
     Object.assign(values,{sale_id:sale.id,target_id:target});
    }
    onSubmit(values);
   }catch(error){sheetError(box,['VALUE_REQUIRED','INVALID_NUMBER'].includes(error.message)?'أدخل مبلغًا صالحًا':error.message);}
  }],['رجوع',box=>{box.close();onBack?.();}]
 ]);
 const input=dialog.querySelector('[name=amount]'),preview=dialog.querySelector('[data-writeoff-remaining]');
 if(input){
  const update=()=>{
   try{
    const amount=input.value.trim()?debtAmount(input.value,debt):0;
    preview.textContent='الدين بعد الشطب: '+money(purchaseRemaining(debt,amount),2);
   }catch{preview.textContent='أدخل مبلغًا لا يتجاوز الدين الحالي.';}
  };
  input.addEventListener('input',update);update();
 }
}
