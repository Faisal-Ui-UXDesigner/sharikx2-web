import {icon} from './icons.js';
import {escape,money,currency} from './ui.js';
import {currencySymbol} from './currency.js';
import {number} from './owner-path-store.js';
import {ownerPurchaseAccounts,ownerPurchaseAmounts,ownerPurchaseBreakdown,ownerPurchasePlan,ownerPurchaseLine} from './owner-purchase.js';
import {purchaseAccountPaymentView} from './purchase-payment-options.js';
import {purchaseAmountExceeds,purchaseLineTotal} from './purchase-arithmetic.js';
import {openPurchaseProductChoice} from './purchase-product-choice-ui.js';
import {purchaseCalculatorButton,openPurchaseCalculator} from './purchase-calculator-ui.js';
import {ownerPurchaseReviewMarkup} from './owner-purchase-review-ui.js';
import {productListContent} from './product-list-ui.js';
import {openBarcodeScanner,normalizeBarcode} from './barcode-scanner.js';
import {showToast} from './toast-ui.js';
import {mountReceiptPicker} from './receipt-picker-ui.js';

export function renderOwnerPurchase({container,actions,projectId,products,suppliers,accounts:sourceAccounts,draft,settlementSupported,saveDraft,isCurrent=()=>true,onSubmit,onNewProduct,onNewSupplier,onExit,canCreateProduct=true,pendingProduct,photo,onPhotoChange,canAttach=()=>false}){
 const current=()=>container.isConnected&&isCurrent();let child=null,accounts,picker;
 const fail=error=>{if(current()){const alert=container.querySelector('[role=alert]');if(alert){alert.textContent=error.message||'راجع بيانات الفاتورة';alert.hidden=false;alert.scrollIntoView({block:'nearest'});}}};
 try{accounts=ownerPurchaseAccounts(sourceAccounts,projectId);}catch(error){container.innerHTML='<p role="alert"></p>';fail(error);return;}
 const data={version:2,step:[0,1,2].includes(draft.step)?draft.step:0,items:structuredClone(draft.items||[]),supplier_id:draft.supplier_id||'',payments:structuredClone(draft.payments||[]),
  entry:structuredClone(draft.entry||{product_id:draft.product_id||'',quantity:draft.quantity||'',unit_cost:draft.unit_cost||''})};
 if(!draft.payments&&draft.paid)data.payments=[{account_id:draft.account_id||accounts.find(a=>a.type==='cash')?.id||accounts[0]?.id,amount:draft.paid}];
 const editable=()=>current()&&!child?.isConnected&&!container.querySelector('dialog[open]');
 const persist=()=>{if(!current())return false;try{saveDraft(structuredClone(data));return true;}catch(error){fail(error);return false;}};
 const field=(name,label,value)=>`<label class="op-field">${escape(label)}<input name="${name}" aria-label="${escape(label)}" inputmode="decimal" dir="ltr" value="${escape(value)}" autocomplete="off"></label>`;
 let step=data.items.length?data.step:0,reviewed=null,submitted=false;
 const stages=['الأصناف','المورد','الدفع'];
 container.innerHTML=`
  <div class="purchase-step-heading"><h2 tabindex="-1" data-purchase-step-title></h2><div class="op-progress" aria-hidden="true"><i></i><i></i><i></i></div></div>
  <section class="purchase-stage" data-purchase-stage="0"><h3>أصناف الفاتورة</h3>
   <article class="op-card purchase-product-entry"><button type="button" class="outline owner-product-select" data-choose-owner-product aria-haspopup="dialog">اختر صنفًا — بحث وتصنيفات</button><div data-owner-entry hidden><div class="owner-purchase-fields">${field('qty','الكمية',data.entry.quantity)}${field('cost',`سعر شراء الوحدة (${currencySymbol(currency())})`,data.entry.unit_cost)}</div><p class="muted small" data-purchase-unit></p><button type="button" class="outline" data-add-owner-line>إضافة صنف آخر</button></div><div class="actions"><button type="button" class="outline" data-purchase-scan>مسح باركود الصنف</button>${canCreateProduct?'<button type="button" class="ghost" data-new-product>+ صنف جديد في البضاعة</button>':''}</div>${pendingProduct?'<button type="button" class="outline" data-resume-purchase-product>استكمال حفظ الصنف السابق</button>':''}</article>
   <h3>الأصناف المضافة</h3><div data-owner-purchase-lines></div>
  </section>
  <section class="purchase-stage" data-purchase-stage="1" hidden><article class="op-card"><h3>بيانات المورد</h3>
   <label class="op-field">المورد<select name="supplier"><option value="">بدون مورد — دفع كامل</option>${suppliers.map(row=>`<option value="${escape(row.id)}">${escape(row.name)}</option>`).join('')}</select></label><button type="button" class="ghost" data-new-supplier>+ إضافة مورد</button>
   <p class="muted small">يمكنك المتابعة بدون مورد عند دفع كامل الفاتورة. اختر موردًا إذا بقي جزء من الفاتورة غير مدفوع.</p></article>
  </section>
  <section class="purchase-stage" data-purchase-stage="2" hidden><h3>الدفع من حسابات المحل</h3><div class="owner-purchase-accounts">${accounts.map((row,index)=>`<article class="op-card"><b>${escape(row.name)}</b><p class="muted small">الرصيد المتاح: ${escape(money(Math.max(0,row.balance),2))}</p>${field(`pay-${index}`,`المبلغ المدفوع من ${row.name}`,data.payments.find(p=>p.account_id===row.id)?.amount||'')}<p class="small" data-balance-after="${index}"></p><button type="button" class="outline" data-full-owner-payment="${index}">دفع كامل الفاتورة من هذا الحساب</button></article>`).join('')||'<p class="muted">لا توجد حسابات دفع متاحة.</p>'}</div>
   ${onPhotoChange?`<section class="op-card"><h3>صورة فاتورة الشراء (اختياري)</h3>${canAttach()||photo?'<div data-owner-photo></div>':'<p class="muted">تقدر ترفق الصورة من تفاصيل الفاتورة بعد مزامنتها.</p>'}</section>`:''}</section>
  <section class="purchase-stage" data-purchase-stage="3" hidden></section>
  <div data-purchase-summary><article class="op-card owner-purchase-summary" aria-live="polite"><div class="op-row"><span>إجمالي الفاتورة</span><b data-purchase-total>—</b></div><div data-purchase-settlement hidden><div class="op-row"><span>تسوية الكسور من تكلفة البضاعة</span><b data-purchase-discount>—</b></div><div class="op-row"><span>صافي الفاتورة</span><b data-purchase-net>—</b></div></div><div class="op-row"><span>المدفوع الآن</span><b data-purchase-paid>—</b></div><div class="op-row"><span>الباقي قبل أرصدة المورد الدائنة</span><b data-purchase-debt>—</b></div></article></div><p class="op-error" role="alert" hidden></p>`;
 const input=name=>container.querySelector(`[name="${name}"]`),entry=container.querySelector('[data-owner-entry]');
 const supplier=input('supplier');if(data.supplier_id&&!suppliers.some(row=>row.id===data.supplier_id))supplier.add(new Option('المورد المحفوظ غير متاح — اختر بديلًا',data.supplier_id));supplier.value=data.supplier_id;
 const footer=actions||container.appendChild(document.createElement('div'));
 footer.innerHTML='<div class="op-row purchase-footer-totals"><span data-purchase-count></span><b data-purchase-footer-total></b></div><button type="button" class="primary"></button><button type="button" class="outline" data-purchase-back>رجوع</button><button type="button" class="ghost" data-purchase-exit>حفظ المسودة والرجوع</button>';
 const submit=footer.querySelector('.primary'),back=footer.querySelector('[data-purchase-back]');
 function showStep(focus=false){
  const heading=container.querySelector('[data-purchase-step-title]');
  heading.textContent=step===3?'مراجعة الفاتورة · الخطوة الأخيرة':'الخطوة '+(step+1)+' من 3 · '+stages[step];
  container.querySelectorAll('[data-purchase-stage]').forEach(section=>section.hidden=Number(section.dataset.purchaseStage)!==step);
  container.querySelectorAll('.op-progress i').forEach((segment,index)=>segment.classList.toggle('ok',index<=step));
  container.querySelector('[data-purchase-summary]').hidden=step!==2;
  container.querySelector('[role=alert]').hidden=true;
  submit.textContent=step<2?'التالي':step===2?'معاينة الفاتورة':'تأكيد فاتورة الشراء';
  submit.toggleAttribute('data-purchase-next',step<2);
  submit.toggleAttribute('data-save-purchase',step===2);
  submit.toggleAttribute('data-confirm-purchase',step===3);
  back.hidden=step===0;
  if(focus){heading.focus({preventScroll:true});window.scrollTo(0,0);}
 }
 function move(next){
  data.step=Math.min(next,2);if(!persist())return;
  step=next;showStep(true);totals();
 }
 back.onclick=()=>{if(editable()&&step>0){reviewed=null;move(step-1);}};
 footer.querySelector('[data-purchase-exit]').onclick=()=>{if(editable()){read();if(persist())onExit?.();}};
 function paymentRows(){return accounts.flatMap((account,index)=>{
  const raw=input(`pay-${index}`).value.trim();if(!raw)return [];
  const amount=number(raw,2,'1000000000000');
  if(!Number.isInteger(Number(amount)))throw Error('أدخل مبلغًا صحيحًا لكل حساب');
  return Number(amount)>0?[{account_id:account.id,amount}]:[];
 });}
 function read(){data.entry.quantity=input('qty').value;data.entry.unit_cost=input('cost').value;data.supplier_id=supplier.value;data.payments=accounts.flatMap((row,index)=>{const amount=input(`pay-${index}`).value;return amount?[{account_id:row.id,amount}]:[];});}
 function previewItems(){
  const items=[...data.items];if(data.entry.product_id&&(input('qty').value.trim()||input('cost').value.trim())){
   const line=ownerPurchaseLine({...data.entry,quantity:input('qty').value,unit_cost:input('cost').value},products,projectId),index=items.findIndex(row=>row.product_id===line.product_id);
   if(index<0)items.push(line);else items[index]=line;
  }return items;
 }
 function redraw(){
  const product=products.find(row=>row.product.id===data.entry.product_id)?.product;
  entry.hidden=!product;container.querySelector('[data-choose-owner-product]').innerHTML=`<span>${product?productListContent(product):'اختر صنفًا · بحث وتصنيفات'}</span>${icon('chevronDown',20)}`;
  container.querySelector('[data-purchase-unit]').textContent=`الكمية بوحدة ${product?.base_unit||'وحدة'}${product?.pending_sync?' · الصنف بانتظار المزامنة':''}`;
  const list=container.querySelector('[data-owner-purchase-lines]');
  list.innerHTML=data.items.map((line,index)=>{const p=products.find(row=>row.product.id===line.product_id)?.product||{name:'صنف غير متاح'};return `<article class="op-card">${productListContent(p)}<p>${escape(line.quantity_pieces)} ${escape(p.base_unit||'')} × ${escape(money(line.unit_cost,4))} = <b>${escape(money(purchaseLineTotal(line.quantity_pieces,line.unit_cost),2))}</b></p><div class="op-row"><button type="button" class="outline" data-edit-owner-line="${index}">تعديل</button><button type="button" class="outline" data-delete-owner-line="${index}">حذف</button></div></article>`;}).join('')||'<p class="muted">لم تُضف أصناف للفاتورة بعد.</p>';
  for(const button of list.querySelectorAll('[data-edit-owner-line]'))button.onclick=()=>{if(editable())select(data.items[Number(button.dataset.editOwnerLine)].product_id);};
  for(const button of list.querySelectorAll('[data-delete-owner-line]'))button.onclick=()=>{if(!editable())return;const removed=data.items.splice(Number(button.dataset.deleteOwnerLine),1)[0];if(data.entry.product_id===removed.product_id)resetEntry();persist();redraw();};
  totals();
 }
 function totals(){
  const settlement=container.querySelector('[data-purchase-settlement]');
  const show=(key,value)=>{container.querySelector(`[data-purchase-${key}]`).textContent=value===undefined?'—':money(value,2);};
  try{
   const items=previewItems(),breakdown=ownerPurchaseBreakdown(items,settlementSupported);
   footer.querySelector('[data-purchase-count]').textContent='عدد الأصناف: '+items.length;
   footer.querySelector('[data-purchase-footer-total]').textContent=money(breakdown.total,2);
   show('total',breakdown.gross);show('discount',breakdown.discount);show('net',breakdown.total);
   settlement.hidden=breakdown.discount===0;
   try{
    const amounts=ownerPurchaseAmounts({items,payments:paymentRows()},settlementSupported);
    show('paid',amounts.paid);show('debt',amounts.debt);
   }catch{show('paid');show('debt');}
  }catch{
   footer.querySelector('[data-purchase-count]').textContent='عدد الأصناف: '+data.items.length;
   footer.querySelector('[data-purchase-footer-total]').textContent='—';
   settlement.hidden=true;
   for(const key of ['total','paid','debt'])show(key);
  }
  accounts.forEach((account,index)=>{
   const target=container.querySelector(`[data-balance-after="${index}"]`);
   try{
    const raw=input(`pay-${index}`).value,requested=raw?number(raw,2,'1000000000000'):'0';
    const view=purchaseAccountPaymentView(account,requested);
    const message=!Number.isInteger(Number(requested))?'أدخل مبلغًا صحيحًا لكل حساب':view.exceeds?'المبلغ المدفوع أكبر من الرصيد المتاح':'';
    target.textContent=message||`المتبقي في الحساب: ${money(view.remaining,2)}`;
    target.classList.toggle('negative',!!message);
   }catch{target.textContent='راجع مبلغ الدفع';}
  });
 }
 function resetEntry(){data.entry={product_id:'',quantity:'',unit_cost:''};input('qty').value='';input('cost').value='';}
 function select(id){
  const saved=data.items.find(line=>line.product_id===id);data.entry={product_id:id,quantity:saved?.quantity_pieces||'',unit_cost:saved?.unit_cost||''};
  input('qty').value=data.entry.quantity;input('cost').value=data.entry.unit_cost;container.querySelector('[data-add-owner-line]').textContent=saved?'حفظ التعديل وإضافة صنف آخر':'إضافة صنف آخر';persist();redraw();input('qty').focus();
 }
 function choose(){if(!editable())return;read();if(!persist())return;
  child=openPurchaseProductChoice({products:products.map(row=>row.product),projectId,selectedId:data.entry.product_id,mode:'owner',loadSettings:async()=>({defaults:[]}),isCurrent:current,onClose:()=>{child=null;},onNewProduct:canCreateProduct&&onNewProduct?()=>onNewProduct('',container):undefined,onSelected:row=>{if(current())select(row.id);}});
 }
 function addEntry(){
  read();if(!data.entry.product_id)return;
  const line=ownerPurchaseLine(data.entry,products,projectId),index=data.items.findIndex(row=>row.product_id===line.product_id);
  if(index<0)data.items.push(line);else data.items[index]=line;
  resetEntry();if(!persist())throw Error('تعذر حفظ مسودة الفاتورة');redraw();
 }
 input('qty').oninput=input('cost').oninput=()=>{if(editable()){read();persist();totals();}};
 for(const [name,target] of [['qty','quantity'],['cost','cost']])purchaseCalculatorButton(input(name),target,(_,field)=>{
  if(!editable())return;const baseline=field.value;
  child=openPurchaseCalculator({owner:container,target,value:baseline,isCurrent:()=>current()&&field.isConnected&&field.value===baseline,onClose:()=>{child=null;},onApply:value=>{field.value=value;read();persist();totals();}});
 });
 supplier.onchange=()=>{if(editable()){read();persist();}};
 accounts.forEach((account,index)=>{
  const payment=input(`pay-${index}`);
  payment.inputMode='numeric';
  payment.oninput=()=>{if(editable()){read();persist();totals();}};
  container.querySelector(`[data-full-owner-payment="${index}"]`).onclick=()=>{if(!editable())return;try{
   const {gross,total}=ownerPurchaseBreakdown(previewItems(),settlementSupported);
   if(total<=0)throw Error('أضف أصناف الفاتورة أولًا');
   if(!settlementSupported&&!Number.isInteger(gross))throw Error('تسوية الكسور تحتاج تحديث الخادم أولًا');
   if(account.balance<0||purchaseAmountExceeds(total,account.balance))throw Error('رصيد هذا الحساب لا يكفي لدفع كامل الفاتورة');
   accounts.forEach((_,i)=>input(`pay-${i}`).value=i===index?String(total):'');read();persist();totals();
  }catch(error){showToast(error.message);}};
 });
 container.querySelector('[data-choose-owner-product]').onclick=()=>{if(!editable())return;try{if(data.entry.product_id&&(input('qty').value.trim()||input('cost').value.trim()))addEntry();choose();}catch(error){fail(error);}};
 container.querySelector('[data-add-owner-line]').onclick=()=>{if(!editable())return;try{addEntry();choose();}catch(error){fail(error);}};
 function prepareProductEntry(){
  if(!editable())return false;
  if(data.entry.product_id&&(input('qty').value.trim()||input('cost').value.trim()))addEntry();
  read();return persist();
 }
 const add=barcode=>onNewProduct?.(barcode,container);
 container.querySelector('[data-new-product]')?.addEventListener('click',()=>{
  try{if(prepareProductEntry())add('');}catch(error){fail(error);}
 });
 container.querySelector('[data-resume-purchase-product]')?.addEventListener('click',()=>{
  try{if(prepareProductEntry())pendingProduct();}catch(error){fail(error);}
 });
 container.querySelector('[data-purchase-scan]').onclick=()=>{
  try{
   if(!prepareProductEntry())return;
   void openBarcodeScanner({container,onDetected:barcode=>{
    if(!current())return;
    const match=products.find(row=>normalizeBarcode(row.product.barcode)===barcode);
    if(match)select(match.product.id);
    else if(canCreateProduct)add(barcode);
    else fail(Error('هذا الباركود غير مسجل. استكمل حفظ الصنف السابق أو اتصل بالإنترنت لإضافة صنف.'));
   },isCurrent:current}).catch(fail);
  }catch(error){fail(error);}
 };
 container.querySelector('[data-new-supplier]').onclick=()=>{if(editable()){read();if(persist())onNewSupplier?.();}};
 submit.onclick=()=>{if(!editable()||submitted)return;try{
  if(picker?.processing)return;
  if((step===2||step===3)&&picker?.file&&!canAttach())throw Error('رفع الصورة يحتاج اتصالًا. أزل اختيار الصورة لحفظ الفاتورة بانتظار المزامنة.');
  if(step===3){if(reviewed){submitted=true;onSubmit(reviewed);}return;}
  if(step===0){
   if(data.entry.product_id&&(input('qty').value.trim()||input('cost').value.trim()))addEntry();
   if(!data.items.length)throw Error('أضف صنفًا واحدًا على الأقل');
  }
  read();
  if(step<2){move(step+1);return;}
  const values=ownerPurchasePlan({draft:{...data,payments:paymentRows()},products,suppliers,accounts,projectId,settlementSupported});
  const amounts=ownerPurchaseAmounts(values,settlementSupported),breakdown=ownerPurchaseBreakdown(values.items,settlementSupported);
  const review=container.querySelector('[data-purchase-stage="3"]');
  review.innerHTML=ownerPurchaseReviewMarkup({values,amounts:{...amounts,...breakdown},products,accounts,supplierName:suppliers.find(row=>row.id===values.supplier_id)?.name});
  if(picker?.file){
   const attachment=document.createElement('section');attachment.className='op-card receipt-picker';
   attachment.innerHTML='<h3>صورة الفاتورة المرفقة</h3>';
   const preview=container.querySelector('[data-image-preview] img');
   if(preview)attachment.append(preview.cloneNode(true));
   review.append(attachment);
  }
  reviewed=structuredClone(values);move(3);
 }catch(error){submitted=false;fail(error);}};
 const photoHost=container.querySelector('[data-owner-photo]');
 if(photoHost)picker=mountReceiptPicker({container:photoHost,isCurrent:current,canEdit:editable,initialPhoto:photo,
  hint:'اختيار أو التقاط صورة حتى 6 ميجابايت. تُرفع بعد تأكيد الفاتورة. تبقى في هذه الجلسة حتى تغلق المحل أو تعيد تحميل الصفحة.',
  onChange:({file,name,processing})=>{
   submit.disabled=processing;
   if(!processing)onPhotoChange(file?{file,name}:null);
  }});
 showStep();redraw();
}
