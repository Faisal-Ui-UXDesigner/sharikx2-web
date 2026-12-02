import {number} from './owner-path-store.js';
import {decimalSum} from './decimal-sum.js';
import {setupAmountExceeds} from './owner-partner-setup.js';
export function entryPartners(state){return state.profit?.partners||[];}
export function partnerEntryAvailability(state){
 if(!state.opening_locked)return 'ثبّت أرقام البداية أولًا قبل إضافة شريك جديد';
 if(Number(state.partner_entry_bridge)!==1)return 'إضافة الشريك غير متاحة حاليًا؛ يلزم تحديث خدمة المشروع';
 if(state.partner_entry_plan_limit_reached===true)return 'الخطة المجانية تسمح بشريكين فعالين. اشترك لإضافة شريك آخر.';
 return '';
}
export function partnerEntryPayload(draft,state){
 const blocked=partnerEntryAvailability(state);if(blocked)throw Error(blocked);
 const name=String(draft.name||'').trim(),mode=draft.entry_mode,people=entryPartners(state),ids=new Set(people.map(person=>person.id));
 if(!name||name.length>100||typeof draft.partner_id!=='string'||!draft.partner_id||ids.has(draft.partner_id))throw Error('اكتب اسم الشريك الجديد');
 if(!['shop_contribution','personal_purchase'].includes(mode))throw Error('حدد طريقة دخول الشريك');
 const amount=number(draft.amount,0,'1000000000000');if(Number(amount)<=0)throw Error('أدخل مبلغًا موجبًا دون كسور');
 const shares=[...people,{id:draft.partner_id}].map(person=>({id:person.id,share:number(draft.profit_shares?.[person.id],4,'101')}));
 if(shares.some(row=>Number(row.share)>100)||decimalSum(shares.map(row=>row.share))!==100||Number(shares.at(-1).share)<=0)throw Error('مجموع نسب الربح يجب أن يساوي 100% مع نسبة موجبة للشريك الجديد');
 const result={partner_id:draft.partner_id,name,entry_mode:mode,amount,shares,transfers:[]};
 if(mode==='shop_contribution'){
  if(!state.profit?.summary?.accounts?.some(account=>account.id===draft.account_id))throw Error('حدد الحساب الذي يستقبل المبلغ');
  result.account_id=draft.account_id;
 }else{
  result.transfers=people.map(person=>{
   const value=number(draft.capital_transfers?.[person.id]||'0',12,'1000000000000');
   if(Number(value)>0&&setupAmountExceeds(value,person.capital))throw Error('رأس المال المنقول يتجاوز رصيد '+person.name);
   return {id:person.id,amount:value};
  }).filter(row=>Number(row.amount)>0);
  if(!result.transfers.length)throw Error('حدد رأس المال المنقول من شريك واحد على الأقل');
 }
 return result;
}
