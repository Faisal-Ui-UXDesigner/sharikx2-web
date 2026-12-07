import {escape,money} from './ui.js';
import {loadCustomerLedger} from './debt-details.js';
import {openCustomerEditor} from './customer-mutation.js';
import {openSupplierAccount} from './supplier-account-ui.js';
import {renderCustomerLedgerMovements} from './owner-customer-debt-ui.js';
import {appendContactAction} from './contact-ui.js';

export async function openDebtDetails({api,container,projectId,kind,person,mode,storage,isCurrent,onSaved,onCollect,onDebtSale}) {
  if (!person) return;
  if(kind==='suppliers')return openSupplierAccount({api,container,projectId,person,mode,storage,isCurrent,onSaved,onCollect});
  const dialog=document.createElement('dialog');
  dialog.innerHTML=`<h2>سجل ${kind==='customers'?'الزبون':'المورد'}</h2><div class="details"><div class="skeleton"></div></div><div class="actions"><button data-close class="primary">إغلاق</button></div>`;
  const previous=document.activeElement;
  container.append(dialog);dialog.showModal();
  const current=()=>isCurrent()&&dialog.isConnected;
  const close=()=>{dialog.remove();if(isCurrent()&&previous?.isConnected)previous.focus({preventScroll:true});};
  dialog.querySelector('[data-close]').onclick=close;
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  try {
    const ledger=await loadCustomerLedger(api,projectId,person.id);
    if(!current())return;
    dialog.querySelector('.details').innerHTML=`<div class="panel"><b>${escape(person.name)}</b><p class="muted">${escape(person.phone||'بدون رقم جوال')}</p><strong>الرصيد الحالي: ${money(person.calculated_debt,2)}</strong></div><h3>سجل الحركات</h3><div data-customer-movements></div>`;
    renderCustomerLedgerMovements({api,projectId,host:dialog.querySelector('[data-customer-movements]'),owner:dialog,person,ledger,isCurrent:current});
    appendContactAction(dialog.querySelector('.details > .panel'),{phone:person.phone,isCurrent:current});
    if(mode==='owner'){
      if(onDebtSale){
        const sale=document.createElement('button');sale.type='button';sale.dataset.detailsDebtSale='';sale.textContent='إضافة مبيعة بالدين';dialog.querySelector('.actions').prepend(sale);
        sale.onclick=async()=>{
          if(!current()||sale.disabled)return;sale.disabled=true;
          try{await onDebtSale(person);dialog.remove();}
          catch(error){if(current()){let alert=dialog.querySelector('[data-sale-error]');if(!alert){alert=document.createElement('p');alert.dataset.saleError='';alert.setAttribute('role','alert');dialog.querySelector('.actions').before(alert);}alert.textContent=error.message;}}
          finally{sale.disabled=false;}
        };
      }
      const edit=document.createElement('button');edit.type='button';edit.dataset.detailsEditCustomer='';edit.textContent='تعديل بيانات الزبون';dialog.querySelector('.actions').prepend(edit);
      edit.onclick=()=>{if(current())openCustomerEditor({api,projectId,customer:person,mode,storage,isCurrent:current,onSaved:()=>{dialog.remove();onSaved?.();}});};
    }
    if(mode==='owner'&&Number(person.calculated_debt)>0.009&&onCollect){
      const collect=document.createElement('button');collect.type='button';collect.dataset.detailsCollect='';collect.textContent='تسديد دفعة';dialog.querySelector('.actions').prepend(collect);
      collect.onclick=()=>{if(current()){dialog.remove();onCollect(person);}};
    }
  }catch(error){if(current()){const details=dialog.querySelector('.details');details.innerHTML='<p role="alert"></p><button data-retry-details class="outline">إعادة المحاولة</button>';details.querySelector('p').textContent=error.message;details.querySelector('button').onclick=()=>{if(current()){dialog.remove();openDebtDetails({api,container,projectId,kind,person,mode,storage,isCurrent,onSaved,onCollect,onDebtSale});}};}}
  return dialog;
}
