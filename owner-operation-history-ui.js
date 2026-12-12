import {escape,money} from './ui.js';
import {loadOwnerHistory,ownerHistorySelection} from './owner-operation-history.js';
import {openOwnerOperationDetails} from './owner-operation-details-ui.js';
import {openExpenseDetails} from './expense-details-ui.js';
import {palestineDate} from './financial.js';
import {icon} from './icons.js';
import {listSkeleton} from './primary-page-ui.js';
const versions=new WeakMap();

export async function renderOwnerHistory({api,projectId,container,owner,isCurrent=()=>true,onReturn,onExpenseAmend,expenseAmendment=false,descriptionAmendment=false,inline=false,onSaleLoaded,browse={query:'',limit:20},offline=false,cachedHistory,onSaveHistory,pendingRows,onCachedOperation,purchaseAttachments}){
 const version=Symbol();versions.set(container,version);
 const current=()=>versions.get(container)===version&&container.isConnected&&owner.isConnected&&isCurrent();if(!current())return;
 container.innerHTML=`<label class="inventory-search-wrap owner-history-search">${icon('search',23)}<input type="search" data-owner-history-search aria-label="بحث في سجل العمليات" placeholder="${inline?'بحث برقم العملية أو رقم جوال الزبون':'رقم العملية، الاسم، الجوال أو وصف المصروف'}"></label><div data-owner-pending-history></div><div data-owner-records></div><p role="alert"></p><button class="outline" data-owner-history-retry hidden>إعادة تحميل السجل</button><button class="outline" data-owner-history-more hidden>تحميل المزيد</button>`;
 const search=container.querySelector('input'),pending=container.querySelector('[data-owner-pending-history]'),records=container.querySelector('[data-owner-records]'),alert=container.querySelector('[role=alert]'),retry=container.querySelector('[data-owner-history-retry]'),more=container.querySelector('[data-owner-history-more]');
 let data=null,busy=false;
 search.value=browse.query;
 function draw(){
  if(!current()||!data)return;
  const local=pendingRows?.(browse.query,browse.limit);
  pending.innerHTML=local?.markup||'';
  const limit=Math.max(1,browse.limit-(local?.count||0));
  const selected=ownerHistorySelection(data.cards,{query:browse.query,limit,day:inline&&!offline?palestineDate():null});
  const confirmed=(local?.count||0)>=browse.limit?[]:selected.rows;
  records.innerHTML=confirmed.map((card,index)=>`<button type="button" class="op-card owner-operation-card" data-owner-operation="${index}">
   <span class="owner-operation-info"><b>${escape(card.title)}</b><span class="muted">${escape(card.subtitle)}</span><small class="muted">${card.account?escape(card.account)+' • ':''}${escape(card.date)}</small></span>
   <span class="owner-operation-amount"><strong class="${card.kind==='expenses'?'negative':card.kind==='sales'?'positive':''}">${card.kind==='sales'&&card.amount>0?'+':''}${escape(money(card.amount,2))}</strong>${card.status?`<span class="op-pill history-status-${escape(card.statusTone)}">${escape(card.status)}</span>`:''}</span>
  </button>`).join('')||(local?.count?'':`<p class="muted">${escape(offline&&!cachedHistory&&!browse.query?'ما في سجل مؤكّد محفوظ. اتصل بالإنترنت لتحميله.':selected.empty)}</p>`);
  more.hidden=!local?.remaining&&selected.remaining===0&&confirmed.length===selected.rows.length;
  records.querySelectorAll('[data-owner-operation]').forEach(button=>button.onclick=()=>{
   if(!current()||busy)return;const card=confirmed[Number(button.dataset.ownerOperation)];
   if(offline){onCachedOperation?.(card);return;}
   if(card.kind==='expenses')openExpenseDetails({api,projectId,item:data.records.get('expenses:'+card.id),mode:'owner',allowMutations:false,onOwnerAmend:onExpenseAmend&&(expenseAmendment||descriptionAmendment)?{run:onExpenseAmend,kinds:expenseAmendment?[['edit','تعديل'],['cancel','إلغاء المصروف']]:[['description','تصحيح الوصف']]}:undefined,allowAttachments:false,isCurrent:current});
   else openOwnerOperationDetails({api,owner,projectId,kind:card.kind,id:card.id,isCurrent:current,onReturn,onSaleLoaded,purchaseAttachments});
  });
 }
 async function load(){
  if(!current()||busy)return;busy=true;data=null;retry.hidden=true;more.hidden=true;alert.textContent='';records.innerHTML=listSkeleton('جارٍ تحميل سجل العمليات',3);
  try{const next=await loadOwnerHistory(api,projectId,{purchases:!inline});if(!current())return;data=next;onSaveHistory?.({cards:next.cards.slice(0,150)});draw();}
  catch(error){if(current()){data={cards:[]};draw();alert.textContent=error?.message||'تعذر تحميل السجل';retry.hidden=false;}}
  finally{busy=false;}
 }
 search.oninput=()=>{browse.query=search.value;browse.limit=20;draw();};search.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();search.blur();}};
 more.onclick=()=>{if(current()&&!busy){browse.limit+=20;draw();}};retry.onclick=load;
 if(offline){data=cachedHistory??{cards:[]};draw();}
 else await load();
}
