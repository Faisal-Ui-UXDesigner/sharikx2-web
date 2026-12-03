import test from 'node:test';
import assert from 'node:assert/strict';
import {partnerAmendmentPayload,partnerAmendmentCashDelta,partnerMovementAmendable,expenseAmendmentPayload,expenseCashChanges,amendmentRejected} from '../owner-amendment.js';
const id='11111111-1111-4111-8111-111111111111',account='22222222-2222-4222-8222-222222222222',other='33333333-3333-4333-8333-333333333333';
const event=()=>({request_id:id,partner_id:'p',kind:'partner_loan',snapshot:{review:{values:{amount:'10'}}}});
const expense=()=>({id,project_id:'project',account_id:account,amount:'10.50',category:'operating_expense',description:'كهرباء',cancelled_at:null});
test('partner amendment uses latest amount and same original cash direction, never rewrites capital',()=>{
 const source={...event(),latest_amendment:{new_amount:'12'}},payload=partnerAmendmentPayload(source,{amount:'15',reason:'تصحيح المبلغ'});assert.equal(payload.expected_amount,'12');assert.equal(partnerAmendmentCashDelta(source,payload),3);
 assert.equal(partnerAmendmentCashDelta({...source,kind:'cash_borrowing'},payload),-3);
 const cancel=partnerAmendmentPayload(source,{mode:'cancel',reason:'إلغاء خاطئ'});assert.equal(cancel.amount,'0');assert.equal(partnerAmendmentCashDelta(source,cancel),-12);
 assert.equal(partnerMovementAmendable({...event(),kind:'capital_increase'}),false);assert.equal(partnerMovementAmendable({...event(),latest_amendment:{new_amount:'0'}}),false);
 assert.equal(partnerMovementAmendable({...event(),snapshot:{...event().snapshot,result:{fraction_settlement:{discount_amount:1}}}}),false);
 assert.throws(()=>partnerAmendmentPayload({...event(),kind:'profit_withdrawal'},{amount:'10.5',reason:'تعديل السحب'}));
});
test('expense changes preserve expected snapshot and refund old account before charging the selected account',()=>{
 const input={kind:'edit',description:'كهرباء جديدة',amount:'12',account_id:other,category:'daily_wage',reason:'تصحيح تسجيل المصروف'},payload=expenseAmendmentPayload(expense(),'project',input);
 assert.equal(payload.expected_amount,'10.5');assert.equal(payload.expected_description,'كهرباء');assert.deepEqual(expenseCashChanges(expense(),payload),[{account_id:account,amount:10.5},{account_id:other,amount:-12}]);
 const cancel=expenseAmendmentPayload(expense(),'project',{kind:'cancel',reason:'إلغاء مصروف مكرر'});assert.deepEqual(expenseCashChanges(expense(),cancel),[{account_id:account,amount:10.5}]);
 assert.throws(()=>expenseAmendmentPayload(expense(),'other',input));assert.throws(()=>expenseAmendmentPayload({...expense(),cancelled_at:'2026-12-02'},'project',input));assert.throws(()=>expenseAmendmentPayload(expense(),'project',{...input,amount:'12.5'}));
 const description=expenseAmendmentPayload(expense(),'project',{kind:'description',description:'وصف مصحح',reason:'توضيح الوصف'});assert.equal(description.amount,'10.5');assert.deepEqual(expenseCashChanges(expense(),description),[]);
});
test('uncertain network failures never release a durable request',()=>{
 assert.equal(amendmentRejected('expense_amendment',{status:400,message:'EXPENSE_IN_APPROVED_PERIOD'}),true);assert.equal(amendmentRejected('partner_movement_amendment',{status:400,message:'PARTNER_AMENDMENT_CHANGED'}),true);
 for(const error of [Error('network'),{status:500,message:'EXPENSE_AMENDMENT_CHANGED'},{status:400,message:'UNKNOWN'}])assert.equal(amendmentRejected('expense_amendment',error),false);
});
