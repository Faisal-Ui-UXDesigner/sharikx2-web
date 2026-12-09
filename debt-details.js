export function debtMovementRows(kind,events=[],payments=[]){
 const eventLabel=kind==='customers'?'مبيعة بقيمة':'فاتورة شراء بقيمة';
 const rows=[...(Array.isArray(events)?events:[]).map(row=>({date:row?.created_at||row?.occurred_at,label:`${eventLabel} ${Number(row?.total)||0}`,status:row?.status||''})),...(Array.isArray(payments)?payments:[]).map(row=>({date:row?.created_at||row?.paid_at,label:`دفعة بقيمة ${Number(row?.amount)||0}`,status:row?.status||''}))];
 return rows.filter(row=>row.date||row.label).sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0));
}

// Presentation only: invoice totals and payments are never re-summed into debt.
export function customerDebtTimeline(sales=[],payments=[]){
 if(!Array.isArray(sales)||!Array.isArray(payments))throw new Error('تعذر قراءة سجل الزبون');
 const number=value=>Number.isFinite(Number(value))?Number(value):0;
 const rows=sales.filter(row=>row&&typeof row==='object').map(row=>({
  date:row.created_at,label:`مبيعة #${row.sale_number??'—'} • ${number(row.total)}`,status:row.status||'',note:'',
  items:(Array.isArray(row.items)?row.items:[]).filter(Boolean).map(item=>({name:String(item.product_name||'صنف'),quantity:number(item.quantity??item.quantity_pieces),total:number(item.line_total)}))
 }));
 for(const row of payments.filter(row=>row&&typeof row==='object'))rows.push({date:row.created_at||row.paid_at,label:`تسديد دفعة ${number(row.amount)}`,status:'',note:String(row.note||'').trim(),items:[]});
 return rows.sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0));
}

const invalidLedger=()=>Error('تعذر التحقق من سجل دين الزبون.');
const recordedAmount=value=>{
 if(!['string','number'].includes(typeof value)||String(value).trim()===''||!Number.isFinite(Number(value))||Number(value)<0)throw invalidLedger();
 return value;
};
export async function loadCustomerLedger(api,projectId,customerId){
 const filter={customer_id:`eq.${customerId}`};
 const optional=async(...args)=>{try{return await api.allRows(...args);}catch{return null;}};
 const [sales,payments,actions,writeoffs]=await Promise.all([
  api.allRows('sales',projectId,'id,project_id,customer_id,sale_number,total,paid_amount,debt_amount,status,created_at,completed_at,items:sharikx2_sale_items(id,product_name,quantity,unit_sale_price,line_total),returns:sharikx2_sale_returns(id,project_id,sale_id,total,created_at,items:sharikx2_sale_return_items(sale_item_id,quantity))',filter),
  api.allRows('customer_payments',projectId,'id,project_id,customer_id,amount,note,created_at,paid_at,account:sharikx2_accounts(name),allocations:sharikx2_customer_payment_allocations(sale_id,amount,sale:sharikx2_sales(id,project_id,customer_id,sale_number))',filter),
  optional('debt_actions',projectId,'id,project_id,kind,from_customer_id,to_customer_id,from_name,to_name,sale_id,amount,reason,created_at',{or:`(from_customer_id.eq.${customerId},to_customer_id.eq.${customerId})`}),
  optional('debt_writeoffs',projectId,'id,project_id,customer_id,sale_id,amount,reason,created_at',filter)
 ]);
 const rows=[],seen=new Set(),saleIds=new Set();
 function push(source,type){
  if(!source?.id||source.project_id!=null&&source.project_id!==projectId||source.customer_id!=null&&source.customer_id!==customerId||seen.has(type+':'+source.id))throw invalidLedger();
  seen.add(type+':'+source.id);
  rows.push({...source,type});
 }
 for(const sale of sales){
  if(['draft','pending','cancelled'].includes(sale.status))continue;
  recordedAmount(sale.total);
  push(sale,'sale');saleIds.add(sale.id);
  for(const returned of sale.returns??[]){
   if(returned.sale_id!=null&&returned.sale_id!==sale.id)throw invalidLedger();
   recordedAmount(returned.total);
   push({...returned,saleId:sale.id,sale_number:sale.sale_number},'return');
  }
 }
 for(const payment of payments){
  recordedAmount(payment.amount);
  const allocations=(payment.allocations??[]).map(item=>{
   if(!item?.sale_id||item.sale&&(item.sale.id!==item.sale_id||item.sale.project_id!==projectId))throw invalidLedger();
   const linked=item.sale?item.sale.customer_id===customerId:saleIds.has(item.sale_id);
   return {id:linked?item.sale_id:null,number:linked?item.sale?.sale_number:null,amount:recordedAmount(item.amount)};
  });
  push({...payment,allocations},'payment');
 }
 const actionKeys=new Set();
 const writeoffKey=row=>JSON.stringify([row.sale_id??null,Number(row.amount),String(row.reason??''),Date.parse(row.created_at)]);
 for(const action of actions??[]){
  if(action.from_customer_id!==customerId&&action.to_customer_id!==customerId)throw invalidLedger();
  recordedAmount(action.amount);
  if(action.kind==='writeoff')actionKeys.add(writeoffKey(action));
  push({...action,saleId:saleIds.has(action.sale_id)?action.sale_id:null},'action');
 }
 for(const writeoff of writeoffs??[]){
  recordedAmount(writeoff.amount);
  if(!actionKeys.has(writeoffKey(writeoff)))push({...writeoff,kind:'writeoff',saleId:saleIds.has(writeoff.sale_id)?writeoff.sale_id:null},'action');
 }
 const at=row=>Date.parse(row.type==='payment'?row.paid_at||row.created_at:row.type==='sale'?row.completed_at||row.created_at:row.created_at)||0;
 return {rows:rows.sort((a,b)=>at(b)-at(a)),actionsUnavailable:actions===null&&writeoffs===null};
}
