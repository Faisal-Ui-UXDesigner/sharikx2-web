import {checkedStockCorrection} from './stock-correction.js';
export function createStockCorrection({read,write,call,state,projectId,device}){
 let running=null;
 const own=pending=>{if(pending.device_id!==device)throw Error('طلب التصحيح بدأ من جهاز آخر');};
 const accept=(value,pending)=>{checkedStockCorrection(value,pending,projectId);if(value.status!=='confirmed')throw Error('لم يتأكد تصحيح البضاعة');const local=read();local.correction_receipt=value;delete local.correction_pending;write(local);return value;};
 const exclusive=work=>{if(running)return running;running=work().finally(()=>running=null);return running;};
 return {
  async recover(){const pending=read().correction_pending;if(!pending)return;own(pending);const result=await call('status',{request_id:pending.request_id});if(result.status==='confirmed')accept(result.receipt,pending);else if(result.status==='prepared'){const local=read();local.correction_pending.preview=checkedStockCorrection(result.preview,pending,projectId);write(local);}else if(result.status==='cancelled'){const local=read();delete local.correction_pending;write(local);}else if(result.status!=='not_found')throw Error('حالة التصحيح السابق غير معروفة');},
  prepare(values){return exclusive(async()=>{
   const local=read();if(local.pending||Object.keys(local.saves||{}).length)throw Error('استكمل حفظ البضاعة ومراجعتها أولًا');
   if(!local.correction_pending){const current=state();if(!values||current?.correction_supported!==true||values.new_product&&current.omitted_stock_supported!==true)throw Error('التصحيح غير متاح الآن');local.correction_pending={...structuredClone(values),request_id:crypto.randomUUID(),revision:current.revision,device_id:device};write(local);}
   const pending=read().correction_pending;own(pending);const result=await call('status',{request_id:pending.request_id});
   if(result.status==='confirmed')return accept(result.receipt,pending);
   if(!['prepared','not_found'].includes(result.status))throw Error('تحقق من طلب التصحيح السابق أو ألغِ مراجعته');
   const {device_id,preview,...payload}=pending,value=checkedStockCorrection(result.status==='prepared'?result.preview:await call('prepare_correction',payload),pending,projectId);
   const fresh=read();fresh.correction_pending.preview=value;write(fresh);return value;
  });},
  confirm(token){return exclusive(async()=>{const pending=read().correction_pending;if(!pending?.preview||pending.preview.review_token!==token)throw Error('راجع التصحيح أولًا');own(pending);return accept(await call('commit_correction',{request_id:pending.request_id,review_token:token}),pending);});},
  cancel(){return exclusive(async()=>{const pending=read().correction_pending;if(!pending)return {status:'cancelled'};own(pending);const result=await call('cancel',{request_id:pending.request_id});if(result.status==='confirmed')accept(result.receipt,pending);else if(result.status==='cancelled'){const local=read();delete local.correction_pending;write(local);}else throw Error('لم يتأكد إلغاء التصحيح');return result;});}
 };
}
