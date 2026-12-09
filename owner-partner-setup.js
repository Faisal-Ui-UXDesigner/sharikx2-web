// PartnerSetupInput.java: opening quantity (3) × cost (4) retains seven places.
// Proposal truncates earlier shares to seven places; the last receives the exact remainder.
const pow=scale=>10n**BigInt(scale);
function plain(raw){
 let text=String(raw??'').trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace('٫','.');
 if(typeof raw==='number'&&/e/i.test(text)){
  const match=/^(\d+)(?:\.(\d+))?e([+-]?\d+)$/i.exec(text);if(!match)throw Error('قيمة البداية غير صالحة');
  const digits=match[1]+(match[2]||''),point=match[1].length+Number(match[3]);text=point<=0?'0.'+'0'.repeat(-point)+digits:point>=digits.length?digits+'0'.repeat(point-digits.length):digits.slice(0,point)+'.'+digits.slice(point);
 }
 if(text.length>128||!/^\d+(?:\.\d+)?$/.test(text))throw Error('أدخل قيمة صحيحة دون تقريب تلقائي');
 text=text.replace(/^0+(?=\d)/,'').replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');return text;
}
export function setupNumber(raw,scale,cap='1000000000000'){
 const text=plain(raw),[whole,fraction='']=text.split('.');
 if(fraction.length>scale||BigInt(whole)>=BigInt(cap))throw Error(`أدخل قيمة بأقصى ${scale} منازل دون تقريب تلقائي`);return text;
}
const units=(value,scale)=>{const [whole,fraction='']=setupNumber(value,scale).split('.');return BigInt(whole)*pow(scale)+BigInt(fraction.padEnd(scale,'0'));};
const text=(value,scale)=>{const digits=value.toString().padStart(scale+1,'0');return plain(digits.slice(0,-scale)+'.'+digits.slice(-scale));};
export function setupCapitalTotal(rows){return text(rows.reduce((sum,row)=>sum+units(row.capital,7),0n),7);}
export function setupAmountExceeds(value,available,scale=12){return units(value,scale)>units(available,scale);}
export function setupTotalMatches(rows,key,target){
 try{const scale=key==='share'?4:7;return rows.reduce((sum,row)=>sum+units(row[key],scale),0n)===units(target,scale);}catch{return false;}
}
export function proposedSetupCapital(rows,recorded){
 if(!rows.length||!setupTotalMatches(rows,'share','100'))throw Error('أكمل نسب الربح ليكون مجموعها 100% أولًا');
 const total=units(recorded,7);let allocated=0n;
 return rows.map((row,index)=>{const value=index===rows.length-1?total-allocated:total*units(row.share,4)/1000000n;allocated+=value;return {...row,capital:text(value,7)};});
}
export function openingCapitalReview(draft,state){
 if(state.opening_locked||!state.partners_saved)return null;
 const recorded=state.value_recorded_so_far;
 let saved=null;
 try{saved=setupCapitalTotal(state.partners);}catch{}
 const outdatedBasis=draft.capital_approved_basis!=null&&!setupTotalMatches([{capital:draft.capital_approved_basis}],'capital',recorded);
 if(!draft.capital_review_required&&!outdatedBasis&&saved!==null&&setupTotalMatches(state.partners,'capital',recorded))return null;
 return {recorded,saved};
}

export function checkedPartnerSetup(draft,state,cap){
 if(!Array.isArray(draft.partners)||!draft.partners.length)throw Error('أضف شريكًا واحدًا على الأقل');
 const ids=new Set(),partners=draft.partners.map(row=>{
  const name=String(row.name||'').trim();if(!name||name.length>200||!row.id||ids.has(row.id))throw Error('راجع أسماء الشركاء ومعرّفاتهم');ids.add(row.id);
  const share=setupNumber(row.share,4,'101');if(Number(share)>100)throw Error('نسبة الشريك لا تزيد عن 100%');
  return {id:row.id,name,share,capital:setupNumber(row.capital,7)};
 });
 if(!setupTotalMatches(partners,'share','100'))throw Error('مجموع نسب الربح يجب أن يساوي 100% دون تعديل تلقائي');
 if(!setupTotalMatches(partners,'capital',state.value_recorded_so_far))throw Error('رأس مال الشركاء لا يطابق قيمة موجودات البداية الحالية. راجع المبالغ.');
 const rate=setupNumber(draft.retained_rate??state.retained_rate,4,'101');if(Number(rate)>100)throw Error('حصة المحل لا تزيد عن 100%');
 return {partners,retained_rate:rate,retained_cap:setupNumber(cap,2)};
}
