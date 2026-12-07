import {escape,money,timestamp} from './ui.js';
import {auditInstant} from './date-display.js';
import {openOwnerOperationDetails} from './owner-operation-details-ui.js';

const sources=[
 ['sales','sales','completed_at','المبيعات','total'],
 ['sale_returns','sale_returns','created_at','مرتجعات المبيعات','total'],
 ['expenses','expenses','occurred_at','المصاريف واليوميات','amount'],
 ['purchases','purchases','purchased_at','فواتير الشراء','total']
];
const describe={
 sales:row=>['مبيعة #'+(row.sale_number??'—'),{kind:'sales',id:row.id}],
 sale_returns:row=>['مرتجع مبيعة',{kind:'sales',id:row.sale_id,returnId:row.id}],
 expenses:row=>[(row.category==='daily_wage'?'يومية':'مصروف')+(row.description?' · '+row.description:''),{kind:'expenses',id:row.id}],
 purchases:row=>['فاتورة شراء #'+(row.invoice_number??'—'),{kind:'purchases',id:row.id}]
};
const validId=value=>typeof value==='string'&&value.length>0;
function sections(source){
 const links=[];
 const html=sources.map(([key,,date,label,amount])=>{
  const rows=source[key];
  if(!Array.isArray(rows))return `<section class="op-card"><h3>${label}</h3><p class="muted">السجل غير محفوظ.</p></section>`;
  return `<details class="op-card"><summary>${label} · ${rows.length}</summary>${rows.map(row=>{
   if(!row||typeof row!=='object'||Array.isArray(row))throw Error();
   const [title,ref]=describe[key](row);
   const index=links.push(ref)-1;
   const value=row[amount]==null?'غير محفوظ':money(row[amount],2);
   return `<div class="op-row"><span>${validId(ref.id)?`<button type="button" class="outline" data-approval-operation="${index}">${escape(title)}</button>`:escape(title)}<small class="muted">${escape(timestamp(row[date]))}</small></span><b>${escape(value)}</b></div>`;
  }).join('')||'<p class="muted">لا توجد حركات في هذا القسم.</p>'}</details>`;
 }).join('');
 return {html,links};
}
export function mountApprovalLedger({api,host,owner,projectId,isCurrent,source,review}){
 if(!api||!host||!isCurrent())return;
 const current=()=>host.isConnected&&owner.isConnected&&isCurrent();
 function render(data){
  const {html,links}=sections(data);
  host.innerHTML=html;
  for(const button of host.querySelectorAll('[data-approval-operation]'))button.onclick=()=>{
   if(current())openOwnerOperationDetails({api,owner,projectId,...links[Number(button.dataset.approvalOperation)],isCurrent:current});
  };
 }
 if(source){
  try{if(source.project_id!==projectId||source.version!==1)throw Error();render(source);}
  catch{host.innerHTML='<p role="alert">تعذر قراءة سجل الحركات المحفوظ.</p>';}
  return;
 }
 if(!review||typeof api.allRows!=='function'||auditInstant(review.end)===null||review.start!=null&&auditInstant(review.start)===null)return;
 host.innerHTML='<button type="button" class="outline" data-read-approval-ledger>عرض سجل حركات الفترة</button><div data-approval-ledger-body></div>';
 const load=host.querySelector('button'),body=host.querySelector('[data-approval-ledger-body]');
 load.onclick=async()=>{
  if(!current()||load.disabled)return;
  load.disabled=true;body.textContent='جارٍ تحميل الحركات…';
  try{
   const read=await Promise.all(sources.map(async([key,table,date])=>{
    const filters=review.start?{and:`(${date}.gt.${review.start},${date}.lte.${review.end})`}:{[date]:`lte.${review.end}`};
    const rows=await api.allRows(table,projectId,'*',filters);
    if(!Array.isArray(rows)||rows.some(row=>row?.project_id!==projectId||auditInstant(row[date])===null))throw Error();
    return [key,rows.filter(row=>!['pending','draft','cancelled'].includes(row.status)&&!row.cancelled_at)];
   }));
   if(current())render(Object.fromEntries(read));
  }catch{if(current()){body.innerHTML='<p role="alert">تعذر تحميل سجل الحركات. أعد المحاولة.</p>';load.disabled=false;}}
 };
}
