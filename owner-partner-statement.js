export function showPartnerBalance(partner,key,expanded=false){
 return expanded||partner[key]===null||partner[key]===undefined||String(partner[key]).trim()===''||!Number.isFinite(Number(partner[key]))||Number(partner[key])!==0;
}
export function partnerEventMatches(event,partnerId){
 if(!partnerId)return true;
 const values=event.snapshot?.review?.values;
 if((event.partner_id||values?.partner_id)===partnerId)return true;
 return event.kind==='partner_entry'&&values?.transfers?.some(row=>row.id===partnerId&&Number(row.amount)>0)===true;
}
