import {roundedDecimalDisplay} from './money-display.js';

export const catalogProtocols={
 product_create:{version:2,capability:'offline_catalog_expenses_bridge',label:'إضافة صنف'},
 product_metadata:{version:4,capability:'offline_product_edits_bridge',label:'تعديل بيانات صنف'},
 product_archive:{version:4,capability:'offline_product_edits_bridge',label:'أرشفة صنف'}
};

function metadata(product){
 return {name:product.name,category:product.category??'',notes:product.notes??'',
  default_sale_price:Number(product.default_sale_price??0),low_stock_level:Number(product.low_stock_level??0)};
}

function checkMetadata(product){
 const fields=metadata(product);
 fields.name=String(fields.name??'').trim();
 if(!fields.name||fields.name.length>200)throw Error('أدخل اسم صنف من 1 إلى 200 حرف.');
 for(const [field,scale] of [['default_sale_price',2],['low_stock_level',3]]){
  const value=fields[field];
  const rounded=roundedDecimalDisplay(value,scale);
  if(!Number.isFinite(value)||value<0||rounded>=1e12)throw Error('راجع سعر البيع وحد التنبيه للصنف.');
  fields[field]=rounded;
 }
 return fields;
}

export function projectOfflineCatalog(products,entries){
 const byId=new Map(products.map(product=>[product.id,product]));
 for(const {action,values} of entries){
  if(action==='product_create'&&!byId.has(values.id)){
   byId.set(values.id,{...values.metadata,id:values.id,name:values.name,barcode:values.barcode,
    base_unit:values.unit,purchase_unit:values.unit,pieces_per_purchase_unit:1,quantity_pieces:0,
    weighted_unit_cost:0,default_sale_price:values.sale_price,active:true,pending_sync:true});
  }else if(action==='product_metadata'||action==='product_archive'){
   const product=byId.get(values.product_id);
   if(product)byId.set(product.id,{...product,...values.metadata,
    active:action==='product_archive'?false:product.active,pending_sync:true});
  }
 }
 return [...byId.values()];
}

export function catalogIntent(action,input,products,entries,unresolvedCreate){
 const visible=projectOfflineCatalog(products,entries);
 if(action==='product_create'){
  const {id,barcode,unit}=input;
  if(unresolvedCreate)throw Error('استكمل حفظ الصنف السابق قبل إضافة صنف جديد.');
  if(!id||!barcode?.trim()||!unit?.trim())throw Error('راجع الباركود ووحدة الصنف.');
  if(visible.some(row=>row.id===id||row.barcode===barcode))throw Error('هذا الباركود مسجل لصنف آخر.');
  const {name,category,notes,default_sale_price,low_stock_level}=checkMetadata(input);
  return {id,name,barcode,unit,sale_price:String(default_sale_price),metadata:{name,category,notes,default_sale_price,low_stock_level}};
 }
 const product=visible.find(row=>row.id===input.product_id&&row.active!==false);
 if(!product)throw Error('هذا الصنف غير متاح للتعديل.');
 const checkpoint=metadata(product);
 if(Object.keys(checkpoint).some(key=>checkpoint[key]!==input.expected_metadata?.[key]))
  throw Error('تغيّرت بيانات الصنف. افتحه من جديد ثم أعد المحاولة.');
 const values={product_id:product.id,expected_metadata:checkpoint};
 if(action==='product_metadata')return {...values,metadata:checkMetadata(input.metadata)};
 if(product.quantity_pieces==null||Number(product.quantity_pieces)!==0)throw Error('لا يمكن أرشفة الصنف قبل أن يصبح رصيده المؤكد صفرًا.');
 if(entries.some(row=>row.action==='purchase'&&row.values.items.some(item=>item.product_id===product.id)))
  throw Error('زامن الشراء المعلّق لهذا الصنف قبل أرشفته.');
 return values;
}

export function offlinePurchaseProducts(confirmed,entries){
 const byId=new Map(confirmed.map(row=>[row.product.id,row]));
 return projectOfflineCatalog(confirmed.map(row=>row.product),entries)
  .filter(product=>product.active!==false)
  .map(product=>{
   const source=byId.get(product.id);
   return source?{...source,product}:{product,source_token:`local-pending:${product.id}`};
  });
}

export function offlineProductEdit(product,changes){
 return {product_id:product.id,expected_metadata:metadata(product),...(changes&&{metadata:changes})};
}
