import {setupNumber} from './owner-partner-setup.js';
const pow=scale=>10n**BigInt(scale);
function fixed(raw,scale,cap='1000000000000'){
 const value=setupNumber(raw,scale,cap),[whole,fraction='']=value.split('.');return BigInt(whole)*pow(scale)+BigInt(fraction.padEnd(scale,'0'));
}
function text(value,scale){const sign=value<0n?'-':'',digits=(value<0n?-value:value).toString().padStart(scale+1,'0');return sign+(digits.slice(0,-scale)+'.'+digits.slice(-scale)).replace(/0+$/,'').replace(/\.$/,'');}
export function signedCorrectionAmount(raw){const value=String(raw??'').trim(),negative=value.startsWith('-');const n=fixed(negative?value.slice(1):value,2);return text(negative?-n:n,2);}
const signed=raw=>{const value=signedCorrectionAmount(raw);return (value.startsWith('-')?-1n:1n)*fixed(value.replace(/^-/,'') ,2)*100000n;};
export function stockCorrectionDelta(product,quantity,cost){
 const next=fixed(quantity,3,'100000000000')*fixed(cost,4,'10000000000'),old=fixed(product.quantity_pieces,3,'100000000000')*fixed(product.weighted_unit_cost,4,'10000000000');return text(next-old,7);
}
const deltaUnits=value=>{const negative=String(value).startsWith('-');return (negative?-1n:1n)*fixed(typeof value==='number'?Math.abs(value):value.replace(/^-/,''),7,'10000000000000000000000');};
export function correctionRemainder(delta,amounts){return text(deltaUnits(delta)-amounts.filter(value=>String(value).trim()!=='').reduce((sum,value)=>sum+signed(value),0n),7);}
export function stockCorrectionPayload({state,row,quantity,cost,reason,allocations,agreed,metadata}){
 if(state.correction_supported!==true||state.pending)throw Error('تحقق من المراجعة السابقة ودعم التصحيح أولًا');
 const product=row.product,partners=state.correction_partners||[],before=!metadata&&!state.opening_locked&&state.early_stock_correction_supported===true&&!partners.length;
 const why=String(reason||'').trim();if(why.length<3||why.length>1000)throw Error('اكتب سبب التصحيح من 3 إلى 1000 حرف');
 const result={product_id:product.id,source_token:row.source_token,quantity:setupNumber(quantity,3,'100000000000'),unit_cost:setupNumber(cost,4,'10000000000'),reason:why,partners_agreed:!before,allocations:[]};
 if(typeof result.source_token!=='string'||!result.source_token)throw Error('حدّث البضاعة قبل التصحيح');
 const delta=deltaUnits(stockCorrectionDelta(product,result.quantity,result.unit_cost));
 if(!before){
  if(!partners.length||agreed!==true||delta%100000n!==0n)throw Error('راجع فرق التصحيح وموافقة الشركاء؛ لا نقرب فرق الكسور تلقائيًا');
  const ids=new Set();result.allocations=allocations.map(part=>{const person=partners.find(p=>p.id===part.partner_id);if(!person||ids.has(part.partner_id))throw Error('راجع توزيع الفرق على جميع الشركاء');ids.add(part.partner_id);const amount=signedCorrectionAmount(part.amount);if(deltaUnits(setupNumber(person.capital,7))+signed(amount)<0n)throw Error('التصحيح يجعل رأس مال '+person.name+' سالبًا');return {partner_id:part.partner_id,amount};});
  if(ids.size!==partners.length||result.allocations.reduce((sum,part)=>sum+signed(part.amount),0n)!==delta)throw Error('مجموع التوزيع يجب أن يساوي فرق التصحيح تمامًا');
 }
 if(metadata){
  if(state.omitted_stock_supported!==true)throw Error('إضافة البضاعة المنسية تحتاج دعم الخادم');
  const name=String(metadata.name||'').trim(),barcode=String(metadata.barcode||'').trim(),unit=String(metadata.unit||'').trim();
  if(name.length<2||name.length>120||!barcode||barcode.length>160||!unit||unit.length>40||fixed(result.quantity,3,'100000000000')<=0n)throw Error('أكمل الاسم والباركود والوحدة وكمية موجبة');
  result.new_product={name,barcode,unit,sale_price:setupNumber(metadata.sale_price,2)};
 }
 return result;
}
export function checkedStockCorrection(value,pending,projectId){
 if(value?.project_id!==projectId||value.accounting_version!==2||value.request_id!==pending.request_id||value.kind!=='opening_stock_correction'||!/^[a-f0-9]{64}$/.test(value.review_token||''))throw Error('تعذر التحقق من هوية تصحيح البضاعة');
 for(const field of ['product_id','quantity','unit_cost','reason','source_token','partners_agreed'])if(String(value[field])!==String(pending[field]))throw Error('تغيّرت بيانات مراجعة التصحيح');
 if(!Array.isArray(value.allocations)||value.allocations.length!==pending.allocations.length||value.allocations.some((row,i)=>['partner_id','amount'].some(key=>String(row[key])!==String(pending.allocations[i][key])))||!!value.new_product!==!!pending.new_product)throw Error('تغيّر توزيع التصحيح');
 if(pending.new_product)for(const field of ['name','barcode','unit','sale_price'])if(value.new_product[field]!==pending.new_product[field])throw Error('تغيّرت بيانات الصنف المنسي');
 const delta=stockCorrectionDelta({quantity_pieces:value.registered_quantity,weighted_unit_cost:value.old_unit_cost},value.quantity,value.unit_cost);
 if(deltaUnits(delta)!==deltaUnits(value.value_delta))throw Error('فرق قيمة التصحيح غير متطابق');
 if(!Array.isArray(value.partners_after))throw Error('أرصدة الشركاء بعد التصحيح غير متاحة');return value;
}
