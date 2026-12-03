import test from 'node:test';
import assert from 'node:assert/strict';
import {INVOICE_RETURN,INVOICE_DISCOUNT,invoiceAdjustmentDraft,invoiceAdjustmentRejected} from '../owner-invoice-adjustment.js';
import {createOwnerPath} from '../owner-path-store.js';

function fixture(){
 const purchase={id:'invoice',project_id:'shop',supplier_id:'supplier',status:'partially_paid',total:'8.00',
  items:[{id:'line',purchase_id:'invoice',product_id:'product',quantity_pieces:4,line_total:8,unit_cost:2,product:{id:'product',project_id:'shop',name:'صنف',quantity_pieces:2}}]};
 const history={supplier:{id:'supplier',project_id:'shop',active:true},purchases:[purchase],
  purchase_returns:[{id:'return',purchase_id:'invoice',project_id:'shop',supplier_id:'supplier',
   items:[{id:'returned-line',return_id:'return',purchase_item_id:'line',product_id:'product',quantity_pieces:1,refund_amount:2}]}]};
 return {purchase,history,invoice:{remaining:1.25,discounts:[]},projectId:'shop',supplierId:'supplier'};
}

test('invoice discount uses its allocated balance and the current invoice total',()=>{
 const base=fixture(),input={...base,action:INVOICE_DISCOUNT,amount:'٠٫٢٥',reason:' خصم اتفاق '};
 const result=invoiceAdjustmentDraft(input);
 assert.deepEqual(result.values,{purchase_id:'invoice',supplier_id:'supplier',expected_total:'8',expected_due:'1.25',amount:'0.25',reason:'خصم اتفاق'});
 assert.equal(result.remaining,1);
 assert.throws(()=>invoiceAdjustmentDraft({...input,amount:'1.26'}));
 assert.throws(()=>invoiceAdjustmentDraft({...input,reason:'أ'}));
 assert.throws(()=>invoiceAdjustmentDraft({...input,supplierId:'other'}));
});

test('prior returns and current stock cap the quantity; any value over the debt becomes supplier credit',()=>{
 const base=fixture(),input={...base,action:INVOICE_RETURN,quantities:['٢']};
 const draft=invoiceAdjustmentDraft(input);
 assert.deepEqual(draft.values.items,[{purchase_item_id:'line',product_id:'product',quantity_pieces:'2'}]);
 assert.equal(draft.returnTotal,4);assert.equal(draft.debtReduction,1.25);assert.equal(draft.credit,2.75);assert.equal(draft.remaining,0);
 assert.throws(()=>invoiceAdjustmentDraft({...input,quantities:['2.001']}));
 assert.throws(()=>invoiceAdjustmentDraft({...input,invoice:{...base.invoice,discounts:[{amount:1}]}}));
 assert.throws(()=>invoiceAdjustmentDraft({...input,quantities:['1.0001']}));
});

test('after a lost response, retry uses the original request and rejects an inconsistent receipt until checked',async()=>{
 const values=invoiceAdjustmentDraft({...fixture(),action:INVOICE_RETURN,quantities:['2']}).values;
 const saved=new Map(),storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
 const state={project_id:'shop',accounting_version:2,revision:1},commands=[];
 let receipt;
 const api={request:async()=>[],rpc:async(name,params)=>{
  if(params.p_action==='state')return state;
  if(params.p_action==='status')return {status:'confirmed',receipt};
  commands.push(structuredClone(params.p_payload));
  receipt={...state,action:INVOICE_RETURN,id:'receipt',purchase_id:'invoice',status:'confirmed',request_id:params.p_payload.request_id,return_total:4,debt_reduction:1.25,credit_added:2.75,remaining_due:0};
  if(commands.length===1)throw Error('network');
  return {...receipt,credit_added:4};
 }};
 const flow=createOwnerPath({api,project:'shop',device:'device',storage});
 await flow.load();await assert.rejects(flow.command(INVOICE_RETURN,values),/network/);
 await assert.rejects(flow.retry());
 assert.deepEqual(commands[0],commands[1]);
 assert.ok(flow.snapshot().pending);
 await flow.status();
 assert.equal(flow.snapshot().pending,undefined);
 assert.equal(invoiceAdjustmentRejected(INVOICE_RETURN,{status:400,message:'INVOICE_ADJUSTMENT_CHANGED'}),true);
 assert.equal(invoiceAdjustmentRejected(INVOICE_RETURN,{status:500,message:'INVOICE_ADJUSTMENT_CHANGED'}),false);
});
