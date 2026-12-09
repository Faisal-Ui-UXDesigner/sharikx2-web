import test from 'node:test';
import assert from 'node:assert/strict';
import {createOwnerOfflineTrade} from '../owner-offline-trade.js';
import {offlineProductEdit} from '../owner-offline-catalog.js';

const product={id:'stock',name:'شاي',barcode:'123',base_unit:'علبة',quantity_pieces:3,
 weighted_unit_cost:12,default_sale_price:17.5,category:null,notes:null,low_stock_level:null};
const draft={id:'68a8ff5e-4cbf-45a9-89fa-57c32a215e12',name:'قهوة',barcode:'456',unit:'كيس',
 default_sale_price:20.25,category:'مشروبات',notes:'وسط',low_stock_level:1.125};

function setup(products=[product]){
 const project='project',device='device',actor='owner',calls=[];
 const entries=new Map(),storage={getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)};
 const reply=({p_action,p_payload})=>({project_id:project,request_id:p_payload.request_id,action:p_action,
  accounting_version:2,status:'confirmed',revision:9,receipts:p_payload.sales.map(row=>({
   project_id:project,status:'confirmed',action:row.action,request_id:row.request_id,
   ...(row.values.product_id&&{id:row.values.product_id})
  }))});
 const api={auth:{access_token:`x.${btoa(JSON.stringify({sub:actor}))}.x`},async rpc(name,params){
  assert.equal(name,'sharikx2_owner_path_v1');calls.push(params);
  if(calls.length===1)throw Error('connection interrupted');
  return reply(params);
 }};
 const state={project_id:project,offline_actor_id:actor,opening_locked:true,offline_operations_bridge:1,
  offline_catalog_expenses_bridge:1,offline_product_edits_bridge:1,source_token:'stock-token',
  offline_generation:5,revision:8,stock:{products:products.map(product=>({product}))}};
 return {state,storage,api,calls,trade:createOwnerOfflineTrade({api,project,device,storage}),fresh:async()=>({...state,revision:9})};
}

test('catalog projection survives reopening and the same sealed batch is retried',async()=>{
 const {state,storage,api,calls,trade,fresh}=setup();
 await trade.enqueue(state,'product_create',draft);
 await assert.rejects(trade.enqueue(state,'product_create',{...draft,id:crypto.randomUUID()}),/الباركود/);
 const created=trade.catalog([product]).find(row=>row.id===draft.id);
 assert.equal(created.quantity_pieces,0);
 assert.equal(created.weighted_unit_cost,0);
 assert.equal(created.pending_sync,true);
 await trade.enqueue(state,'product_metadata',offlineProductEdit(product,{...product,name:'شاي أخضر',default_sale_price:17.505,low_stock_level:2.125}));
 const reopened=createOwnerOfflineTrade({api,project:'project',device:'device',storage});
 const [edited]=reopened.catalog([product]);
 assert.equal(edited.name,'شاي أخضر');
 assert.equal(edited.default_sale_price,17.51);
 assert.equal(edited.weighted_unit_cost,12);
 assert.equal(edited.quantity_pieces,3);
 assert.equal(product.name,'شاي');
 await assert.rejects(reopened.sync(fresh),/connection interrupted/);
 assert.equal(reopened.rows().length,2);
 await reopened.sync(fresh);
 assert.deepEqual(calls[0],calls[1]);
 assert.equal(calls[1].p_action,'offline_operations_v4');
 const [createdRow,editedRow]=calls[1].p_payload.sales;
 assert.equal(createdRow.values.sale_price,'20.25');
 assert.deepEqual(editedRow.values.expected_metadata,{name:'شاي',category:'',notes:'',default_sale_price:17.5,low_stock_level:0});
 assert.deepEqual(Object.keys(editedRow.values.metadata),['name','category','notes','default_sale_price','low_stock_level']);
 assert.equal(reopened.rows().length,0);
});

test('archive enforces confirmed stock and preserves the latest pending metadata checkpoint',async()=>{
 const empty={...product,id:'empty',barcode:'789',quantity_pieces:0};
 const {state,trade,storage}=setup([product,empty]);
 await assert.rejects(trade.enqueue(state,'product_archive',offlineProductEdit(product)),/رصيده المؤكد صفر/);
 const purchase={items:[{product_id:empty.id,quantity_pieces:'1'}]};
 storage.setItem('owner-path-v2:project',JSON.stringify({
  offline_trade:{device:'device',payload:{actor_id:'owner',generation:5,project_id:'project',revision:8,
   source_token:'stock-token',sales:[{action:'purchase',values:purchase}]}}
 }));
 await assert.rejects(trade.enqueue(state,'product_archive',offlineProductEdit(empty)),/الشراء المعلّق/);
 storage.setItem('owner-path-v2:project','{}');
 await trade.enqueue(state,'product_metadata',offlineProductEdit(empty,{...empty,name:'شاي أحمر'}));
 await assert.rejects(trade.enqueue(state,'product_archive',offlineProductEdit(empty)),/تغيّرت بيانات الصنف/);
 const changed=trade.catalog([product,empty]).find(row=>row.id===empty.id);
 await trade.enqueue(state,'product_archive',offlineProductEdit(changed));
 assert.equal(trade.rows().at(-1).values.expected_metadata.name,'شاي أحمر');
 assert.equal(trade.catalog([product,empty]).find(row=>row.id===empty.id).active,false);
 assert.deepEqual(trade.products(state).map(row=>row.product.id),[product.id]);
 assert.equal(empty.quantity_pieces,0);
 assert.equal(empty.active,undefined);
});
test('a purchase can follow offline creation in the same batch without confirming stock or replaying the invoice',async()=>{
 const {state,storage,trade,calls,fresh}=setup();
 state.stock.products[0].source_token='confirmed-source';
 state.operating_suppliers=[{id:'supplier'}];
 state.money={accounts:[{id:'cash',balance:'7'}]};
 const purchaseDraft={version:2,items:[],entry:{product_id:draft.id}};
 await trade.enqueue(state,'product_create',draft,{purchase:purchaseDraft});
 const journal=()=>JSON.parse(storage.getItem('owner-path-v2:project'));
 assert.deepEqual(journal()['draft:purchase'],purchaseDraft);
 const rows=trade.purchaseProducts(state);
 assert.equal(rows.find(row=>row.product.id===draft.id).product.quantity_pieces,0);
 assert.ok(!trade.products(state).some(row=>row.product.id===draft.id));
 const items=[
  {product_id:draft.id,quantity_pieces:'2',unit_cost:'4',source_token:`local-pending:${draft.id}`},
  {product_id:product.id,quantity_pieces:'1',unit_cost:'4',source_token:'confirmed-source'}
 ];
 const invoice={items,payments:[{account_id:'cash',amount:'5'}],supplier_id:'supplier'};
 storage.setItem('owner-path-v2:project',JSON.stringify({...journal(),'draft:purchase':{...purchaseDraft,items}}));
 await assert.rejects(trade.enqueue(state,'purchase',{...invoice,supplier_id:''}),/اختر المورد لتسجيل الباقي/);
 await assert.rejects(trade.enqueue(state,'purchase',{...invoice,payments:[{account_id:'cash',amount:'8'}]}),/أكبر من الرصيد/);
 await trade.enqueue(state,'purchase',invoice,{purchase:{}});
 assert.equal(trade.pendingPurchases().get(draft.id),2);
 assert.equal(trade.purchaseProducts(state).find(row=>row.product.id===draft.id).product.quantity_pieces,0);
 assert.equal(trade.accounts(state)[0].balance,2);
 await assert.rejects(trade.enqueue(state,'purchase',invoice,{purchase:{}}),/تغيّرت مسودة/);
 await assert.rejects(trade.sync(fresh),/connection interrupted/);
 await trade.sync(fresh);
 assert.deepEqual(calls[0],calls[1]);
 assert.equal(calls[1].p_action,'offline_operations_v2');
 assert.deepEqual(calls[1].p_payload.sales.map(row=>row.action),['product_create','purchase']);
 assert.deepEqual(calls[1].p_payload.sales[1].values,invoice);
 assert.equal(trade.pendingPurchases().size,0);
});
