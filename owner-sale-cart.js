import {compareDecimals,decimalSumText} from './decimal-sum.js';

const normalized=value=>String(value??'').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640\u200E\u200F]/g,'')
 .replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')
 .replace(/[٠-٩۰-۹]/g,digit=>String(digit.charCodeAt(0)-(digit<='٩'?1632:1776))).trim().replace(/\s+/g,' ');

export function saleProductMatches(product,query){
 const needle=normalized(query);
 if(!needle)return true;
 const name=normalized(product.name);
 return normalized(product.barcode).includes(needle)||needle.split(' ').every(word=>name.includes(word));
}

export function addScannedSaleLine(items,row,quantity){
 const {product,source_token}=row;
 if(product.active===false||!(row.confirmation||row.purchased))throw Error('أكّد رصيد الصنف قبل البيع.');
 const index=items.findIndex(line=>line.product_id===product.id),previous=items[index];
 const count=decimalSumText([previous?.quantity??'0',quantity]);
 if(compareDecimals(quantity,0)<=0||compareDecimals(count,product.quantity_pieces)>0)
  throw Error('الكمية المطلوبة أكثر من المتاح.');
 const line={...(previous??{product_id:product.id,name:product.name,unit_sale_price:String(product.default_sale_price),source_token}),quantity:count};
 const next=[...items];
 if(previous)next[index]=line;else next.push(line);
 return {items:next,line};
}
