import test from 'node:test';
import assert from 'node:assert/strict';
import {ownerPurchaseAmounts,ownerPurchaseAccounts,ownerPurchaseBreakdown,ownerPurchasePlan,ownerPurchaseSettlementSupported,prefillOwnerPurchaseDraft} from '../owner-purchase.js';
const projectId='project';
function fixture(){return {projectId,draft:{product_id:'p',supplier_id:'supplier',account_id:'cash',quantity:'0.125',unit_cost:'16.0050',paid:'1'},products:[{product:{id:'p',project_id:projectId,name:'صنف',base_unit:'كغم'},source_token:'source-original'}],suppliers:[{id:'supplier',name:'مورد'}],accounts:[{id:'cash',balance:1}]};}
test('catalog handoff preserves unfinished quantities and earlier lines',()=>{
 const entry={product_id:'other',quantity:'0.25',unit_cost:''};
 const draft={step:2,items:[{product_id:'saved'}],entry,supplier_id:'supplier'};
 const resumed=prefillOwnerPurchaseDraft(draft,'new');
 assert.deepEqual(resumed,{...draft,version:2,step:0});
 assert.deepEqual(prefillOwnerPurchaseDraft({product_id:'legacy',unit_cost:'2'},'new').entry,{product_id:'legacy',quantity:'',unit_cost:'2'});
 assert.deepEqual(prefillOwnerPurchaseDraft({...draft,entry:{product_id:'other'}},'new').entry,{product_id:'new',quantity:'',unit_cost:''});
});
test('multi-product invoice sums rounded lines and split payments while preserving each stock token',()=>{
 const f=fixture();f.products.push({product:{id:'second',project_id:projectId},source_token:'second-source'});f.accounts.push({id:'bank',balance:10});
 f.settlementSupported=true;
 f.draft={supplier_id:'supplier',items:[{product_id:'p',quantity_pieces:'0.125',unit_cost:'17.0050',source_token:'source-original'},{product_id:'second',quantity_pieces:'0.5',unit_cost:'2.0000',source_token:'second-source'}],payments:[{account_id:'cash',amount:'1'},{account_id:'bank',amount:'1'}]};
 const before=structuredClone(f),result=ownerPurchasePlan(f);
 assert.deepEqual(ownerPurchaseBreakdown(result.items,true),{gross:3.13,total:3,discount:0.13});
 assert.deepEqual(ownerPurchaseAmounts(result,true),{total:3,paid:2,debt:1});
 assert.equal(result.fraction_settlement_version,1);
 assert.deepEqual(f,before);assert.deepEqual(result.items,f.draft.items);
 f.draft.items.push(f.draft.items[0]);assert.throws(()=>ownerPurchasePlan(f),/مضاف/);f.draft.items.pop();
 f.draft.items[1].source_token='changed';assert.throws(()=>ownerPurchasePlan(f),/تغيّر/);
});
test('owner purchase preserves four-place cost, three-place quantity and native payload source token',()=>{
 const f=fixture(),before=structuredClone(f);assert.deepEqual(ownerPurchaseAmounts(f.draft),{quantity:'0.125',cost:'16.0050',paid:'1',total:2,debt:1});
 assert.deepEqual(ownerPurchasePlan(f),{items:[{product_id:'p',quantity_pieces:'0.125',unit_cost:'16.0050',source_token:'source-original'}],payments:[{account_id:'cash',amount:'1'}],supplier_id:'supplier'});assert.deepEqual(f,before);
});
test('purchase preview matches native/server per-line HALF_UP including binary-sensitive halves',()=>{
 assert.equal(ownerPurchaseAmounts({...fixture().draft,quantity:'1.005',unit_cost:'1.0000',paid:0}).total,1.01);
 assert.equal(ownerPurchaseAmounts({...fixture().draft,quantity:'0.001',unit_cost:'5',paid:0}).total,0.01);
 const f=fixture();Object.assign(f.draft,{quantity:'٠٫١٢٥',unit_cost:'١٦٫٠٠٥٠',paid:'١'});assert.equal(ownerPurchasePlan(f).payments[0].amount,'1');
});
test('fraction settlement requires the purchase capability and whole account payments',()=>{
 assert.equal(ownerPurchaseSettlementSupported({fraction_settlement_bridge:1,fraction_settlement_actions:['expense','purchase']}),true);
 for(const state of [null,{fraction_settlement_bridge:true,fraction_settlement_actions:['purchase']},{fraction_settlement_bridge:1,fraction_settlement_actions:['expense']}]){
  assert.equal(ownerPurchaseSettlementSupported(state),false);
 }
 const f=fixture();f.draft.unit_cost='17.0050';
 assert.throws(()=>ownerPurchasePlan(f),/تحديث الخادم/);
 f.settlementSupported=true;f.draft.paid='0.50';
 assert.throws(()=>ownerPurchasePlan(f),/مبلغًا صحيحًا/);
 f.draft.unit_cost='1.0050';f.draft.paid='0';f.draft.supplier_id='';
 const result=ownerPurchasePlan(f);
 assert.deepEqual(ownerPurchaseBreakdown(result.items,true),{gross:0.13,total:0,discount:0.13});
 assert.deepEqual(result.payments,[]);
});
test('overpayment and any debt without supplier fail before creating a journal or RPC',()=>{
 const f=fixture();f.accounts[0].balance=4;f.draft.paid='3';assert.throws(()=>ownerPurchasePlan(f),/أكبر من قيمة/);
 f.draft.paid='1';f.draft.supplier_id='';assert.throws(()=>ownerPurchasePlan(f),/المورد/);
 f.draft.paid='2';assert.equal(ownerPurchasePlan(f).supplier_id,'');
 f.draft.paid='0';assert.throws(()=>ownerPurchasePlan(f),/المورد/);
});
test('account availability is exact opening balance plus captured movement net, not zero or opening alone',()=>{
 const rows=[{id:'cash',project_id:projectId,opening_balance:'0.30',movement_net:'-0.10'}],before=structuredClone(rows);
 assert.equal(ownerPurchaseAccounts(rows,projectId)[0].balance,0.2);assert.deepEqual(rows,before);
 assert.equal(ownerPurchaseAccounts([{...rows[0],balance:'0.60'}],projectId)[0].balance,0.6);
 assert.equal(ownerPurchaseAccounts([{...rows[0],balance:'0'}],projectId)[0].balance,0);
 assert.throws(()=>ownerPurchaseAccounts([{...rows[0],balance:'bad'}],projectId));
 for(const row of [{id:'cash',opening_balance:1},{id:'cash',opening_balance:1,movement_net:'bad'},{...rows[0],project_id:'foreign'}])assert.throws(()=>ownerPurchaseAccounts([row],projectId));
 assert.throws(()=>ownerPurchaseAccounts([rows[0],rows[0]],projectId));
});
test('paid amount needs a current available account and cannot exceed its balance',()=>{
 const f=fixture();f.accounts[0].balance='0.99';assert.throws(()=>ownerPurchasePlan(f),/الرصيد/);
 f.accounts[0].balance='1.00';assert.equal(ownerPurchasePlan(f).payments.length,1);
 f.draft.account_id='missing';assert.throws(()=>ownerPurchasePlan(f),/حسابات الدفع/);
 f.draft.paid='0';assert.deepEqual(ownerPurchasePlan(f).payments,[]);
});
test('stale/missing/foreign product, supplier and source identities never fall back to another row',()=>{
 for(const mutate of [f=>f.draft.product_id='missing',f=>f.products[0].product.project_id='foreign',f=>f.products[0].product.active=false,f=>delete f.products[0].source_token,f=>f.draft.supplier_id='missing',f=>f.suppliers[0].project_id='foreign',f=>f.accounts[0].project_id='foreign',f=>f.products.push(f.products[0])]){
  const f=fixture();mutate(f);assert.throws(()=>ownerPurchasePlan(f));
 }
});
test('invalid precision and empty/negative fields are rejected rather than rounded or changed to zero',()=>{
 for(const [key,value] of [['quantity','0'],['quantity','0.0001'],['quantity',''],['quantity','-1'],['unit_cost','1.00001'],['unit_cost',''],['paid','0.001'],['paid','bad']]){
  const f=fixture();f.draft[key]=value;assert.throws(()=>ownerPurchasePlan(f));
 }
 // Zero cost is allowed by the new-model server; do not import the legacy >0 cost rule.
 const f=fixture();f.draft.unit_cost='0';f.draft.paid='0';assert.equal(ownerPurchasePlan(f).items[0].unit_cost,'0');
});
