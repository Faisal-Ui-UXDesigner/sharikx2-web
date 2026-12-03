import test from 'node:test';
import assert from 'node:assert/strict';
import {stockCorrectionPayload,stockCorrectionDelta,checkedStockCorrection,correctionRemainder} from '../stock-correction.js';
import {stockMetadataPayload} from '../stock-correction-ui.js';
import {createOpeningStock} from '../owner-path-store.js';
const row={product:{id:'product',quantity_pieces:'2',weighted_unit_cost:'3'},source_token:'source'};
const state=()=>({project_id:'project',accounting_version:2,revision:1,opening_locked:true,products:[row],correction_supported:true,omitted_stock_supported:true,correction_partners:[{id:'p',name:'فيصل',capital:'50'}]});
const input=()=>({state:state(),row,quantity:'4',cost:'2',reason:'تصحيح تكلفة البداية',allocations:[{partner_id:'p',amount:'2'}],agreed:true});
function environment(){
 const map=new Map(),storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)},calls=[];let status='not_found',preview=null,posted=0,lost=false;
 const api={rpc:async(name,p)=>{calls.push(structuredClone(p));switch(p.p_action){
  case 'state':return state();case 'status':return {status,preview,receipt:preview};
  case 'prepare_correction':preview={...p.p_payload,project_id:'project',accounting_version:2,kind:'opening_stock_correction',review_token:'a'.repeat(64),registered_quantity:'2',old_unit_cost:'3',value_delta:'2',partners_after:[{id:'p',capital:'52'}]};status='prepared';return structuredClone(preview);
  case 'commit_correction':posted++;status='confirmed';preview={...preview,status:'confirmed'};if(lost)throw Error('lost reply');return structuredClone(preview);
  case 'cancel':status='cancelled';return {status};default:throw Error('unexpected');}}};
 return {storage,api,calls,flow:createOpeningStock({api,project:'project',device:'web',storage}),lost:()=>lost=true,posted:()=>posted};
}
test('exact correction delta and manual capital allocation match Android without rounding',()=>{
 assert.equal(stockCorrectionDelta(row.product,'4','2'),'2');assert.equal(correctionRemainder('2',['-0.5','1']),'1.5');
 assert.deepEqual(stockCorrectionPayload(input()).allocations,[{partner_id:'p',amount:'2'}]);
 for(const changes of [{agreed:false},{allocations:[{partner_id:'p',amount:'1.99'}]},{quantity:'0.001',cost:'0.1'}])assert.throws(()=>stockCorrectionPayload({...input(),...changes}));
 assert.throws(()=>stockCorrectionPayload({...input(),quantity:'0',cost:'0',allocations:[{partner_id:'p',amount:'-6'}],state:{...state(),correction_partners:[{id:'p',name:'فيصل',capital:'5'}]}}));
});
test('early correction keeps subcent stock value without inventing a partner allocation',()=>{
 const value=stockCorrectionPayload({...input(),quantity:'0.001',cost:'0.1',state:{...state(),opening_locked:false,early_stock_correction_supported:true,correction_partners:[]},agreed:false});
 assert.equal(value.partners_agreed,false);assert.deepEqual(value.allocations,[]);
});
test('omitted stock metadata is part of the reviewed request; requires positive quantity and server capability',()=>{
 const params={...input(),metadata:{name:' شاي ',barcode:'001',unit:'علبة',sale_price:'4'}};
 assert.equal(stockCorrectionPayload(params).new_product.name,'شاي');assert.throws(()=>stockCorrectionPayload({...params,state:{...state(),omitted_stock_supported:false}}));
 assert.throws(()=>stockCorrectionPayload({...params,quantity:'0'}));
 const metadata=stockMetadataPayload({name:'شاي',price:'4',low:'0',quantity_pieces:'999',weighted_unit_cost:'999',barcode:'changed'});
 assert.deepEqual(Object.keys(metadata).sort(),['category','default_sale_price','low_stock_level','name','notes'].sort());
});
test('durable correction coalesces duplicate preparation and cannot be replaced after lost commit acknowledgement',async()=>{
 const f=environment();await f.flow.load();const values=stockCorrectionPayload(input()),first=f.flow.prepareCorrection(values),second=f.flow.prepareCorrection({...values,quantity:'99'});assert.equal(first,second);const preview=await first;
 values.quantity='99';assert.equal(f.flow.snapshot().correction_pending.quantity,'4');
 await assert.rejects(f.flow.confirmCorrection('b'.repeat(64)));assert.equal(f.posted(),0);
 f.lost();await assert.rejects(f.flow.confirmCorrection(preview.review_token));assert.equal(f.posted(),1);assert.ok(f.flow.snapshot().correction_pending);
 await f.flow.load();assert.equal(f.flow.snapshot().correction_pending,null);assert.equal(f.posted(),1);
});
test('review rejects changed identity, amount, source, allocation and inconsistent delta before acceptance',async()=>{
 const f=environment();await f.flow.load();const preview=await f.flow.prepareCorrection(stockCorrectionPayload(input())),pending=f.flow.snapshot().correction_pending;
 for(const change of [{project_id:'other'},{quantity:'99'},{value_delta:'3'},{source_token:'changed'},{allocations:[{partner_id:'p',amount:'3'}]}])assert.throws(()=>checkedStockCorrection({...preview,...change},pending,'project'));
 assert.doesNotThrow(()=>checkedStockCorrection({...preview,allocations:[{amount:'2',partner_id:'p'}]},pending,'project'));
 const other=createOpeningStock({api:f.api,project:'project',device:'other',storage:f.storage});await assert.rejects(other.load(),/جهاز/);
 await assert.rejects(f.flow.prepare(['product']),/تصحيح/);await f.flow.cancelCorrection();assert.equal(f.flow.snapshot().correction_pending,null);
});
