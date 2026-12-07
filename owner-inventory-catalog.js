import {number} from './owner-path-store.js';

export const catalogDraftKey='inventory_product';

function ownerCatalogDraft(payload){
 const {id,name,barcode,purchase_unit:unit,category,notes,default_sale_price,low_stock_level}=payload;
 return {
  values:{id,name,barcode,unit,sale_price:number(default_sale_price,2,'1000000000000')},
  metadata:{name,category,notes,default_sale_price,low_stock_level}
 };
}

export function createOwnerInventoryCatalog({api,projectId,flow,beforeWrite}){
 const pending=()=>flow.draft(catalogDraftKey);
 async function complete(draft,isCurrent){
  const {values,metadata}=draft;
  await beforeWrite(isCurrent);
  const rows=await api.allRows('products',projectId,'id,project_id,barcode,base_unit,purchase_unit,active',{id:`eq.${values.id}`});
  if(!isCurrent())throw Error('تغيّرت الشاشة. استكمل حفظ الصنف من البضاعة.');
  if(!rows.length){
   await flow.command('product_create',values);
   await beforeWrite(isCurrent);
  }else{
   const [product]=rows;
   if(rows.length!==1||product.id!==values.id||product.project_id!==projectId||product.active!==true||product.barcode!==values.barcode||product.base_unit!==values.unit)
    throw Error('تغيّرت بيانات الصنف. راجع الباركود والوحدة قبل المتابعة.');
  }
  await api.updateProduct(values.id,metadata,{projectId,activeOnly:true});
  flow.draft(catalogDraftKey,{});
  return draft;
 }
 return {
  pending,
  async save(payload,isCurrent){
   let draft;
   try{draft=ownerCatalogDraft(payload);}catch{throw Error('أدخل سعر بيع صالحًا بمنزلتين عشريتين كحد أقصى.');}
   const previous=pending();
   if(previous.values){
    if(previous.values.id!==draft.values.id||previous.values.barcode!==draft.values.barcode||previous.values.unit!==draft.values.unit)
     throw Error('استكمل حفظ الصنف السابق قبل حفظ صنف آخر.');
   }else{
    const matches=await api.allRows('products',projectId,'id,active',{barcode:`eq.${draft.values.barcode}`});
    if(!isCurrent())throw Error('تغيّرت الشاشة. افتح البضاعة وحاول مجددًا.');
    if(matches.some(row=>row.id!==draft.values.id))
     throw Error(matches.some(row=>row.active===false)?'هذا الباركود مرتبط بصنف مؤرشف.':'هذا الباركود مسجل لصنف آخر.');
    if(pending().values)throw Error('استكمل حفظ الصنف السابق قبل حفظ صنف آخر.');
    flow.draft(catalogDraftKey,draft);
   }
   return complete(previous.values?previous:draft,isCurrent);
  },
  resume(isCurrent){
   const draft=pending();
   if(!draft.values)throw Error('لا يوجد صنف بانتظار استكمال الحفظ.');
   return complete(draft,isCurrent);
  }
 };
}
