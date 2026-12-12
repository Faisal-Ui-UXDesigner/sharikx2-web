import {escape,money,timestamp,status} from './ui.js';
import {loadOwnerSaleDetails,loadOwnerPurchaseDetails,loadRecordedExpense} from './owner-operation-history.js';
import {expenseDetailsMarkup} from './expense-details-ui.js';
import {mountReceiptAction} from './receipt-ui.js';
import {openReceiptUpload,receiptUploadAction} from './receipt-upload-ui.js';
import {recordedReceiptPath} from './receipt.js';
import {decimalSum} from './decimal-sum.js';

const loaders={sales:loadOwnerSaleDetails,purchases:loadOwnerPurchaseDetails,expenses:loadRecordedExpense};
const names={sales:'تفاصيل المبيعة',purchases:'تفاصيل فاتورة الشراء',expenses:'تفاصيل المصروف'};
const row=(label,value)=>`<div class="op-row"><span>${escape(label)}</span><b>${escape(value)}</b></div>`;
const recorded=(label,value)=>value===null?'':row(label,money(value,2));
const paymentRows=rows=>rows===null?'<p class="muted">تعذر تحميل توزيع الدفعة على الحسابات.</p>':rows.map(payment=>row(payment.account,money(payment.amount,2))).join('')||'<p class="muted">لا توجد دفعات محفوظة لهذا السجل.</p>';
const returnedLines=(items=[])=>items.map(item=>row(`${item.name} · الكمية ${item.quantity}${item.unit?' '+item.unit:''}`,money(item.refund,2))).join('');

function saleMarkup({view,paid,debt,payments},returnId){
 const {sale,customerName,customerPhone,date,total,items,returns}=view;
 const phone=customerPhone.startsWith('manual-')?'بدون رقم جوال':customerPhone;
 const quantities=new Map();
 for(const record of returns)for(const item of record.items)quantities.set(item.saleItemId,decimalSum([quantities.get(item.saleItemId)||0,item.quantity]));
 return `<h3>مبيعة #${escape(sale.sale_number)}</h3><section class="op-card">
  <b>${escape(customerName)}</b><small dir="ltr">${escape(phone)}</small><small>${escape(timestamp(sale.completed_at||date))}</small>
  ${row('الحالة',status(sale.status))}${row('إجمالي المبيعة الحالي',money(total,2))}
 </section>
 <section class="op-card"><h3>تفاصيل الدفع</h3>${recorded('المدفوع المسجل حالياً',paid)}${recorded('الباقي على الزبون',debt)}
 <h4>الدفعات عند تسجيل المبيعة</h4>${paymentRows(payments)}</section>
 <h3>أصناف المبيعة</h3>${items.map(item=>`<section class="op-card"><b>${escape(item.name)}</b>${row('الكمية المسجلة',item.quantity)}
  ${quantities.has(item.id)?row('الكمية المرتجعة',quantities.get(item.id)):''}
  ${row('سعر الوحدة المسجل',money(item.price,4))}${row('إجمالي السطر المسجل',money(item.total,2))}</section>`).join('')||'<p class="muted">لا توجد أصناف مسجلة لهذه المبيعة.</p>'}
 ${returns.length?'<h3>سجل المرتجعات</h3>':''}
 ${returns.map(record=>`<section class="op-card"${returnId&&returnId===record.id?' data-selected-return tabindex="-1"':''}>
  <small>${escape(timestamp(record.date))}</small>${row('قيمة المرتجع',money(record.total,2))}${returnedLines(record.items)}</section>`).join('')}`;
}

function purchaseMarkup(model,returnId){
 return `<h3>فاتورة شراء #${escape(model.number)}</h3><section class="op-card"><b>${escape(model.supplier)}</b><small>${escape(timestamp(model.date))}</small>
 ${row('إجمالي الفاتورة المسجل',money(model.total,2))}
 ${recorded('المدفوع المسجل على الفاتورة',model.paid)}${recorded('الدين المسجل على الفاتورة',model.debt)}</section>
 <div data-operation-receipt></div><p class="muted small">هذه قيم الفاتورة المسجلة، وليست المتبقي الحالي بعد دفعات المورد أو الخصومات اللاحقة.</p>
 <h3>أصناف الفاتورة</h3>${model.items.map(item=>`<section class="op-card"><b>${escape(item.name)}</b>
  ${item.currentName?'<small class="muted">اسم الصنف الحالي؛ التكلفة والكمية من الفاتورة الأصلية.</small>':''}
  ${row('الكمية المسجلة',`${item.quantity} ${item.unit}`)}${row('تكلفة الوحدة المسجلة',money(item.cost,4))}${row('إجمالي السطر المسجل',money(item.total,2))}</section>`).join('')}
 <section class="op-card"><h3>الدفعات الأصلية</h3>${paymentRows(model.payments)}</section>
 ${model.returns.length?'<h3>مرتجعات الفاتورة</h3>':''}
 ${model.returns.map(record=>`<section class="op-card"${returnId&&returnId===record.id?' data-selected-return tabindex="-1"':''}><small>${escape(timestamp(record.date))}</small>
  ${row('قيمة المرتجع',money(record.total,2))}${row('تخفيض دين المورد',money(record.debtReduction,2))}
  ${row('رصيد دائن لدى المورد',money(record.credit,2))}${row('تكلفة البضاعة المرتجعة',money(record.stockCost,4))}
  ${Number(record.discountReversal)>0?row('عكس خصم المورد',money(record.discountReversal,2)):''}
  ${returnedLines(record.items)||'<p class="muted small">تفاصيل أصناف هذا المرتجع غير متاحة في السجل.</p>'}</section>`).join('')}`;
}

export function openOwnerOperationDetails({api,owner,projectId,kind,id,returnId,isCurrent=()=>true,onReturn,onSaleLoaded,purchaseAttachments}){
 if(!owner?.isConnected||!isCurrent()||!Object.hasOwn(loaders,kind)||typeof id!=='string'||!id.trim()||owner.querySelector('.owner-operation-dialog'))return;
 const dialog=document.createElement('dialog'),previous=document.activeElement;
 dialog.className='owner-operation-dialog';
 dialog.setAttribute('aria-label',names[kind]);
 dialog.innerHTML=`<header><h2>${names[kind]}</h2><button type="button" data-close aria-label="إغلاق">×</button></header><div data-operation-body></div><footer><button type="button" class="outline" data-operation-return hidden>تسجيل مرتجع</button></footer>`;
 let ended=false,busy=false;
 const current=()=>!ended&&dialog.isConnected&&dialog.open&&owner.isConnected&&isCurrent();
 const close=()=>{if(ended)return;ended=true;observer.disconnect();dialog.remove();if(previous?.isConnected&&isCurrent())previous.focus();};
 const observer=new MutationObserver(()=>{if(!current())close();});
 const button=dialog.querySelector('[data-operation-return]'),body=dialog.querySelector('[data-operation-body]');
 async function load(){
  if(!current()||busy)return;
  busy=true;button.hidden=true;body.innerHTML='<p role="status">جارٍ تحميل تفاصيل العملية…</p>';
  try{
   const model=await loaders[kind](api,projectId,id);
   if(!current())return;
   const returns=kind==='sales'?model.view.returns:model.returns;
   if(returnId&&returns?.filter(record=>record.id===returnId).length!==1)throw Error('تعذر التحقق من المرتجع المرتبط بهذه العملية.');
   if(kind==='sales'){
    body.innerHTML=saleMarkup(model,returnId);
    onSaleLoaded?.(model.view.sale);
    button.hidden=!onReturn||!!returnId||['pending','draft','cancelled','returned','written_off'].includes(model.view.sale.status);
    button.onclick=()=>{if(!current()||busy||button.hidden)return;close();onReturn(id);};
   }else{
    body.innerHTML=kind==='purchases'?purchaseMarkup(model,returnId):expenseDetailsMarkup(model)+'<div data-operation-receipt></div>';
    const receipt=body.querySelector('[data-operation-receipt]');
    const path=kind==='purchases'?model.receiptPath:recordedReceiptPath(model,'expense');
    if(path)mountReceiptAction(receipt,{api,projectId,kind:kind==='purchases'?'purchase':'expense',path,container:dialog,isCurrent:current});
    else if(kind==='purchases'&&purchaseAttachments){
     const target={projectId,kind:'purchase',recordId:id};
     const {storage,ownerPathDevice}=purchaseAttachments;
     const label=receiptUploadAction({mode:'owner',storage,target,existingValue:model.receiptPath,eligible:!['draft','cancelled'].includes(model.status)});
     if(!label)receipt.remove();
     else{
      const attach=document.createElement('button');
      attach.type='button';attach.className='outline';attach.textContent=label;
      attach.onclick=()=>{if(current())openReceiptUpload({api,target,mode:'owner',storage,ownerPathDevice,owner:dialog,isCurrent:current,onLinked:load});};
      receipt.append(attach);
     }
    }else receipt.remove();
   }
   body.querySelector('[data-selected-return]')?.focus();
  }catch(error){
   if(current()){
    body.innerHTML='<p role="alert"></p><button type="button" class="outline" data-retry>إعادة تحميل التفاصيل</button>';
    body.querySelector('p').textContent=error?.message||'تعذر تحميل التفاصيل';
    body.querySelector('[data-retry]').onclick=load;
   }
  }finally{busy=false;}
 }
 dialog.querySelector('[data-close]').onclick=close;
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 dialog.addEventListener('close',close);
 owner.append(dialog);dialog.showModal();
 observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 void load();
 return dialog;
}
