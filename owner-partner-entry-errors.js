// Android PartnerEntryRules: only an explicit pre-review HTTP 400 rejection can
// release an unsent/rolled-back request. A network failure remains uncertain.
const rejections=new Set(['FREE_PARTNER_LIMIT','INVALID_CAPITAL_TRANSFER','INSUFFICIENT_PARTNER_CAPITAL','EXPLICIT_SHARES_REQUIRED','INVALID_AMOUNT','INVALID_PAYMENT_ACCOUNT','PARTNER_NAME_REQUIRED','INVALID_NEW_PARTNER','OPENING_LOCK_REQUIRED','INVALID_PARTNER_ENTRY_MODE','REVISION_CHANGED']);
export function entryRejectedBeforeReview(action,payload,error){
 return action==='prepare_finance'&&payload?.values?.kind==='partner_entry'&&error?.status===400&&(rejections.has(error.code)||rejections.has(error.message));
}
