import test from 'node:test';
import assert from 'node:assert/strict';
import {partnerEntryPayload,partnerEntryAvailability} from '../owner-partner-entry.js';
import {entryRejectedBeforeReview} from '../owner-partner-entry-errors.js';
import {partnerEventMatches,showPartnerBalance} from '../owner-partner-statement.js';
import {createOwnerPath} from '../owner-path-store.js';
const state=()=>({project_id:'project',accounting_version:2,revision:1,opening_locked:true,partner_entry_bridge:1,profit:{partners:[{id:'old',name:'الحالي',capital:'100'}],summary:{accounts:[{id:'cash',balance:'30'}]}}});
const draft=()=>({partner_id:'new',name:' الداخل ',entry_mode:'shop_contribution',amount:'20',account_id:'cash',profit_shares:{old:'60',new:'40'}});
test('contribution payload preserves whole amount and explicit shares without proportional capital inference',()=>{
 const value=partnerEntryPayload(draft(),state());assert.deepEqual(value,{partner_id:'new',name:'الداخل',entry_mode:'shop_contribution',amount:'20',account_id:'cash',shares:[{id:'old',share:'60'},{id:'new',share:'40'}],transfers:[]});
});
test('personal purchase separates the deal price from capital transferred and excludes shop cash account',()=>{
 const d={...draft(),entry_mode:'personal_purchase',amount:'80',capital_transfers:{old:'12.500000000001'}};const value=partnerEntryPayload(d,state());assert.equal(value.account_id,undefined);assert.equal(value.amount,'80');assert.deepEqual(value.transfers,[{id:'old',amount:'12.500000000001'}]);
 assert.throws(()=>partnerEntryPayload({...d,capital_transfers:{old:'101'}},state()));assert.throws(()=>partnerEntryPayload({...d,capital_transfers:{}},state()));
});
test('capability, free partner limit, identity, exact share total and integer amount stay mandatory',()=>{
 for(const change of [{opening_locked:false},{partner_entry_bridge:0},{partner_entry_plan_limit_reached:true}])assert.ok(partnerEntryAvailability({...state(),...change}));
 for(const change of [{amount:'1.5'},{amount:'0'},{account_id:'other'},{partner_id:'old'},{profit_shares:{old:'59.9999',new:'40'}},{profit_shares:{old:'100',new:'0'}}])assert.throws(()=>partnerEntryPayload({...draft(),...change},state()));
});
test('only precise pre-review transactional rejection releases an entry request',async()=>{
 const map=new Map(),storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)},api={request:async()=>[],rpc:async(name,p)=>{if(p.p_action==='state')return state();const error=Error('FREE_PARTNER_LIMIT');error.status=400;throw error;}};
 const flow=createOwnerPath({api,project:'project',device:'web',storage});await flow.load();const values={...partnerEntryPayload(draft(),state()),kind:'partner_entry'};
 await assert.rejects(flow.command('prepare_finance',values));assert.equal(flow.snapshot().pending,undefined);
 api.rpc=async()=>{throw Error('network');};await assert.rejects(flow.command('prepare_finance',values));assert.ok(flow.snapshot().pending);
 assert.equal(entryRejectedBeforeReview('commit_finance',{values},{status:400,message:'FREE_PARTNER_LIMIT'}),false);
});
test('entry history includes the seller and incoming partner without leaking unrelated events',()=>{
 const event={kind:'partner_entry',partner_id:'new',snapshot:{review:{values:{transfers:[{id:'old',amount:'12.5'}]}}}};
 assert.equal(partnerEventMatches(event,'old'),true);assert.equal(partnerEventMatches(event,'new'),true);assert.equal(partnerEventMatches(event,'other'),false);
 assert.equal(showPartnerBalance({debt:0},'debt'),false);assert.equal(showPartnerBalance({debt:null},'debt'),true);assert.equal(showPartnerBalance({debt:0},'debt',true),true);
});
