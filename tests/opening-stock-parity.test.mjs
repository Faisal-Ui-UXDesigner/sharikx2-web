import test from 'node:test';
import assert from 'node:assert/strict';
import {openingStockView,openingEnteredValue,openingStockMatches,openingReviewBatch,canEditOpeningReview} from '../opening-stock-view.js';
import {createOpeningStock} from '../owner-path-store.js';
const row=(id,confirmed=false)=>({product:{id,name:'شاي '+id,category:'مشروبات',quantity_pieces:'3',weighted_unit_cost:'2'},draft:{values_json:{product_id:id,name:'شاي '+id,category:'مشروبات',counted_quantity:'1.005',unit_cost:'0.1',unit:'كغم'}},confirmation:confirmed?{opening_value:'9'}:null});
const state=()=>({project_id:'project',accounting_version:2,revision:1,opening_locked:false,confirmed_value:9,products:[row('p'),row('c',true)]});
function environment(){
 const map=new Map(),storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)},calls=[];let status='not_found',cancel='cancelled';
 const preview=id=>({...state(),request_id:id,review_token:'a'.repeat(64),lines:[{product_id:'p'}]});
 const api={rpc:async(name,p)=>{calls.push(structuredClone(p));const id=p.p_payload.request_id;switch(p.p_action){case 'state':return state();case 'status':return {status,preview:preview(id),receipt:{...preview(id),status:'confirmed'}};case 'prepare':status='prepared';return preview(id);case 'cancel':status=cancel;return {status:cancel,receipt:{...preview(id),status:'confirmed'}};default:throw Error('unexpected');}}};
 return {storage,calls,api,flow:createOpeningStock({api,project:'project',device:'web',storage}),status:value=>status=value,cancel:value=>cancel=value};
}
test('pending totals merge local attempts by ID without contaminating confirmed value',()=>{
 const s=state();s.products.push(row('p'));s.saves={p:{values:{...row('p').draft.values_json,counted_quantity:'2'}},c:{values:{counted_quantity:'999',unit_cost:'999'}},local:{values:{product_id:'local',name:'جديد',counted_quantity:'0',unit_cost:'4'}}};
 const view=openingStockView(s);assert.equal(view.rows.length,3);assert.equal(view.confirmedCount,1);assert.equal(view.confirmedValue,9);assert.equal(view.pendingValue,.2);assert.deepEqual(view.pendingIds,['p','local']);
 s.saves.local.values.unit_cost='';assert.equal(openingStockView(s).pendingValue,null);assert.equal(openingStockView(s).confirmedValue,9);
});
test('stock estimates preserve exact products, zero and Arabic inputs; incomplete values stay unknown',()=>{
 assert.equal(openingEnteredValue('1.005','.1'),null);assert.equal(openingEnteredValue('1.005','0.1'),.1005);assert.equal(openingEnteredValue('٠','١'),0);assert.equal(openingEnteredValue('','1'),null);
 const view=openingStockView(state());assert.equal(openingStockMatches(view.rows[0],'شَاي','مشروبات'),true);assert.equal(openingStockMatches(view.rows[0],'','غير موجود'),false);assert.equal(view.pendingIds.length,1);
 assert.equal(openingReviewBatch({pendingIds:Array.from({length:1005},(_,i)=>String(i))}).length,1000);
});
test('review uses one immutable request, coalesces double clicks and resumes prepared preview',async()=>{
 const f=environment();await f.flow.load();const ids=['p'],first=f.flow.prepare(ids),second=f.flow.prepare(['other']);assert.equal(first,second);ids[0]='changed';await first;
 assert.deepEqual(f.calls.find(call=>call.p_action==='prepare').p_payload.product_ids,['p']);
 const request=f.flow.snapshot().pending.request_id;await f.flow.prepare([]);assert.equal(f.flow.snapshot().pending.request_id,request);assert.equal(f.calls.filter(call=>call.p_action==='prepare').length,1);
});
test('lost prepared request is retired before creating a new review, never blindly re-prepared',async()=>{
 const f=environment();await f.flow.load();await f.flow.prepare(['p']);f.status('not_found');
 assert.equal((await f.flow.prepare([])).status,'review_reset');assert.equal(f.flow.snapshot().pending,null);assert.equal(f.calls.filter(call=>call.p_action==='prepare').length,1);assert.equal(f.calls.at(-1).p_action,'cancel');
});
test('failed or already-confirmed cancellation never authorizes balance editing',async()=>{
 const f=environment();await f.flow.load();await f.flow.prepare(['p']);f.cancel('unknown');await assert.rejects(f.flow.cancel());assert.ok(f.flow.snapshot().pending);
 f.cancel('confirmed');const result=await f.flow.cancel();assert.equal(canEditOpeningReview(result,await f.flow.load(),'p'),false);
 assert.equal(canEditOpeningReview({status:'cancelled'},{...state(),pending:null},'p'),true);assert.equal(canEditOpeningReview({status:'cancelled'},{...state(),pending:null},'c'),false);
});
test('old-device review and unfinished saves block prepare before network',async()=>{
 const f=environment();await f.flow.load();await f.flow.prepare(['p']);const key='opening-stock-v2:project',saved=JSON.parse(f.storage.getItem(key));saved.pending.device_id='other';f.storage.setItem(key,JSON.stringify(saved));const count=f.calls.length;
 await assert.rejects(f.flow.prepare([]),/جهاز/);assert.equal(f.calls.length,count);
 saved.pending=null;saved.saves={x:{values:{}}};f.storage.setItem(key,JSON.stringify(saved));await assert.rejects(f.flow.prepare(['p']),/حفظ/);
});
test('finish-goods requires the server readiness token and confirmed completion',async()=>{
 const f=environment();await f.flow.load();await assert.rejects(f.flow.finishGoods());
 f.api.rpc=async(name,p)=>{if(p.p_action==='state')return {...state(),products:[],goods_review_ready:true,goods_review_supported:true,goods_review_token:'token'};assert.deepEqual(p.p_payload,{revision:1,goods_review_token:'token'});return {...state(),goods_reviewed:true};};
 await f.flow.load();assert.equal((await f.flow.finishGoods()).goods_reviewed,true);
});
