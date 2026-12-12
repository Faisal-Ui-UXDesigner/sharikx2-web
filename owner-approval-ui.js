import {escape,timestamp,money} from './ui.js';
import {currencySymbol} from './currency.js';
import {APPROVAL_PARTNER_RESULT_FIELDS,APPROVAL_RESULT_FIELDS,ownerApprovalHistory,ownerApprovalText} from './owner-approval-history.js';
import {mountApprovalLedger} from './owner-approval-ledger-ui.js';
import {ownerApprovalWorkbook,ownerApprovalResultWorkbook} from './owner-approval-workbook.js';

export function openOwnerApprovals({api,owner,state,project,isCurrent=()=>true,requestId}){
 if(!owner.isConnected||!isCurrent()||owner.querySelector('.owner-approvals-dialog'))return;
 const dialog=document.createElement('dialog');dialog.className='owner-approvals-dialog';
 let ended=false,busy=false,selected=null,list,receiptView=!!requestId;
 const current=()=>!ended&&owner.isConnected&&dialog.isConnected&&isCurrent();
 const observer=new MutationObserver(()=>{if(!current())close();});
 const close=()=>{if(ended)return;ended=true;observer.disconnect();dialog.remove();};
 const error=message=>{const node=dialog.querySelector('[role=alert]');if(node)node.textContent=message;};
 function draw(){
  if(!current())return;
  const receipt=selected!==null&&receiptView;
  dialog.toggleAttribute('data-approval-receipt',receipt);
  const title=selected?(receipt?'تم اعتماد الحسابات':'تفاصيل الاعتماد المحفوظة'):'سجل اعتمادات الحسابات';
  dialog.innerHTML=`<header><h2 tabindex="-1">${title}</h2><button type="button" data-close aria-label="إغلاق">×</button></header><div data-approval-body></div><p role="alert"></p><footer data-approval-actions></footer>`;
  dialog.querySelector('[data-close]').onclick=close;
  const body=dialog.querySelector('[data-approval-body]'),actions=dialog.querySelector('[data-approval-actions]');
  if(selected===null){
   try{list=ownerApprovalHistory(state,project.id);}
   catch(value){error(value.message);return;}
   body.innerHTML=list.map((row,index)=>`<button type="button" class="outline owner-approval-entry" data-approval-index="${index}"><b>اعتماد الفترة</b><small>${escape(timestamp(row.cutoff??row.at))}</small></button>`).join('')||'<p>لا توجد اعتمادات مسجلة بعد.</p>';
   body.querySelectorAll('[data-approval-index]').forEach(button=>button.onclick=()=>{if(current()&&!busy){selected=list[Number(button.dataset.approvalIndex)];draw();}});
   return;
  }
  const row=(label,value)=>`<div class="op-row"><span>${escape(label)}</span><b>${escape(value)}</b></div>`;
  const {export_data:source}=selected.event.snapshot;
  const amounts=(fields,saved)=>fields.map(([key,label])=>row(label,saved[key]==null?'غير محفوظ':money(saved[key],2))).join('');
  if(receipt)body.innerHTML=`<section class="op-card"><h3>ملخص الاعتماد</h3>${row('نتيجة الفترة',selected.result.gross_profit==null?'غير محفوظ':money(selected.result.gross_profit,2))}${selected.result.retained_change==null?'':row('حصة المحل من نتيجة الفترة',money(selected.result.retained_change,2))}</section>`;
  else body.innerHTML=`<section class="op-card"><h3>بيانات الاعتماد</h3>${row('تاريخ الاعتماد',timestamp(selected.at))}${source?row('بداية الفترة',source.previous_cutoff_at?timestamp(source.previous_cutoff_at):'من بداية التسجيل'):''}${row('الحسابات حتى',selected.cutoff===null?'غير محفوظ':timestamp(selected.cutoff))}</section>
   <section class="op-card"><h3>نتيجة الفترة</h3>${amounts(APPROVAL_RESULT_FIELDS,selected.result)}</section>
   ${selected.partners.map(partner=>`<section class="op-card"><h3>${escape(partner.name)}</h3>${amounts(APPROVAL_PARTNER_RESULT_FIELDS,partner.result)}${row('نسبة الربح',partner.share==null?'غير محفوظ':partner.share+'%')}</section>`).join('')}<p class="muted small">الأرصدة كما كانت وقت الاعتماد.</p>${source?'<h3>سجل الحركات المحفوظ</h3><p class="muted small">المبالغ من لقطة الاعتماد. فتح العملية يعرض سجلها الحالي.</p><div data-approved-ledger></div>':''}`;
  mountApprovalLedger({api,host:body.querySelector('[data-approved-ledger]'),owner:dialog,projectId:project.id,source,isCurrent:current});
  actions.innerHTML='<button type="button" class="primary" data-export-result>حفظ ملف Excel</button><button type="button" class="outline" data-share-file hidden>مشاركة ملف Excel</button><button type="button" class="outline" data-share-approval>مشاركة الملخص</button>'+
   (receipt?'<button type="button" class="outline" data-approval-details>تفاصيل الاعتماد</button><button type="button" class="ghost" data-approval-done>تم</button>':'<button type="button" class="outline" data-export-approval>حفظ نسخة التدقيق</button><button type="button" class="outline" data-approval-back>الرجوع للسجل</button>');
  actions.querySelector('[data-approval-done]')?.addEventListener('click',close);
  actions.querySelector('[data-approval-details]')?.addEventListener('click',()=>{if(current()&&!busy){receiptView=false;draw();dialog.querySelector('h2').focus({preventScroll:true});}});
  actions.querySelector('[data-approval-back]')?.addEventListener('click',()=>{if(current()&&!busy){selected=null;draw();}});
  function download(build){
   if(!current()||busy)return;busy=true;error('');let url,link;
   try{
    const file=build(selected.event,{projectId:project.id,currency:currencySymbol(project.currency),projectName:project.name});
    url=URL.createObjectURL(new Blob(typeof file.content==='string'?[file.content]:file.content,{type:file.type}));
    link=document.createElement('a');link.href=url;link.download=file.filename;dialog.append(link);link.click();
   }catch(value){error(value.message||'تعذر تجهيز ملف الاعتماد');}
   finally{link?.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),2000);busy=false;}
  }
  actions.querySelector('[data-export-result]').onclick=()=>download(ownerApprovalResultWorkbook);
  const shareFile=actions.querySelector('[data-share-file]');
  shareFile.hidden=typeof navigator.share!=='function'||typeof navigator.canShare!=='function'||typeof File!=='function';
  shareFile.onclick=async()=>{
   if(!current()||busy)return;
   busy=true;shareFile.disabled=true;error('');
   try{
    const data=ownerApprovalResultWorkbook(selected.event,{projectId:project.id,currency:currencySymbol(project.currency),projectName:project.name});
    const files=[new File(data.content,data.filename,{type:data.type})];
    if(!navigator.canShare({files}))throw Error('UNSUPPORTED_FILE_SHARE');
    await navigator.share({title:'اعتماد حسابات الفترة',files});
   }catch(value){if(current()&&value?.name!=='AbortError')error('تعذرت مشاركة الملف. يمكنك تنزيله.');}
   finally{busy=false;if(current())shareFile.disabled=false;}
  };

  actions.querySelector('[data-export-approval]')?.addEventListener('click',()=>download(ownerApprovalWorkbook));
  actions.querySelector('[data-share-approval]').onclick=async()=>{
   if(!current()||busy)return;busy=true;error('');
   const button=actions.querySelector('[data-share-approval]');button.disabled=true;
   try{
    const text=ownerApprovalText(selected,currencySymbol(project.currency),project.name);
    if(typeof navigator.share==='function')await navigator.share({title:'اعتماد حسابات الفترة',text});
    else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);if(current())error('تم نسخ التقرير للمشاركة.');}
    else throw Error('المشاركة غير متاحة في هذا المتصفح؛ يمكنك تنزيل ملف Excel.');
   }catch(value){if(current()&&value?.name!=='AbortError')error('تعذرت المشاركة؛ يمكنك تنزيل ملف Excel.');}
   finally{busy=false;if(current())button.disabled=false;}
  };
 }
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('close',close);
 owner.append(dialog);dialog.showModal();observer.observe(document.documentElement,{childList:true,subtree:true});
 if(requestId){try{selected=ownerApprovalHistory(state,project.id).find(row=>row.event.request_id===requestId)||null;}catch{/* The directory displays the read error. */}}
 draw();dialog.querySelector('h2').focus({preventScroll:true});return dialog;
}
