import {decimalProduct,decimalSum} from './decimal-sum.js';
import {number} from './owner-path-store.js';

// Display-only projections. Confirmed balances always come from the server.
export function openingEnteredValue(quantity,cost){
 try{return decimalProduct(number(quantity,3,'100000000000'),number(cost,4,'10000000000'));}catch{return null;}
}
export function openingStockView(state){
 if(!Array.isArray(state?.products))throw Error('بيانات البضاعة غير مكتملة');
 const items=new Map();
 for(const row of state.products){
  if(typeof row?.product?.id!=='string')throw Error('معرّف الصنف غير متاح');
  if(!items.has(row.product.id))items.set(row.product.id,row);
 }
 for(const [id,attempt] of Object.entries(state.saves||{})){
  if(!items.has(id)&&attempt?.values)items.set(id,{product:{id},localOnly:true});
 }
 const pendingIds=[],values=[];let complete=true,confirmedCount=0;
 const rows=[...items].map(([id,server])=>{
  const confirmed=!!server.confirmation,local=confirmed?null:state.saves?.[id]?.values;
  const draft=local||server.draft?.values_json,product=server.product,data=confirmed?product:draft||product;
  const quantity=data[draft&&!confirmed?'counted_quantity':'quantity_pieces'],cost=data[draft&&!confirmed?'unit_cost':'weighted_unit_cost'];
  const estimate=openingEnteredValue(quantity,cost);
  if(confirmed)confirmedCount++;else{pendingIds.push(id);if(estimate===null)complete=false;else values.push(estimate);}
  return Object.freeze({id,server,confirmed,localOnly:!!server.localOnly,name:data.name||product.name||'صنف غير مكتمل',barcode:data.barcode||'',category:data.category||'',unit:data.unit||data.base_unit||'',quantity,cost,value:confirmed?server.confirmation.opening_value:estimate});
 });
 return Object.freeze({rows:Object.freeze(rows),pendingIds:Object.freeze(pendingIds),pendingValue:complete?decimalSum(values):null,confirmedCount,confirmedValue:state.confirmed_value});
}
const normalize=value=>String(value??'').normalize('NFKC').toLocaleLowerCase('ar').replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآ]/g,'ا').trim();
export function openingStockMatches(row,query='',category=''){
 return (!category||row.category===category)&&normalize(row.name+' '+row.barcode).includes(normalize(query));
}
export function openingReviewBatch(view){return view.pendingIds.slice(0,1000);}
export function canEditOpeningReview(result,state,id){
 return result?.status==='cancelled'&&!state.pending&&!state.saves?.[id]&&state.products.some(row=>row.product.id===id&&!row.confirmation)&&!state.opening_locked;
}
