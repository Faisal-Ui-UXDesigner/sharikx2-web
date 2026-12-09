import test from 'node:test';
import assert from 'node:assert/strict';
import {setupNumber,setupCapitalTotal,setupTotalMatches,proposedSetupCapital,checkedPartnerSetup,openingCapitalReview} from '../owner-partner-setup.js';
test('capital review compares exact recorded values and keeps a previous approval basis',()=>{
 const state={partners_saved:true,opening_locked:false,partners:[{capital:'12.1250001'}],value_recorded_so_far:'12.1250001'};
 assert.equal(openingCapitalReview({},state),null);
 assert.deepEqual(openingCapitalReview({}, {...state,value_recorded_so_far:'12.1250002'}),{recorded:'12.1250002',saved:'12.1250001'});
 assert.deepEqual(openingCapitalReview({capital_approved_basis:'12'},state),{recorded:'12.1250001',saved:'12.1250001'});
 assert.equal(openingCapitalReview({capital_review_required:true},{...state,opening_locked:true}),null);
});
test('setup accepts seven exact capital places and redundant zeros without relaxing precision',()=>{
 assert.equal(setupNumber('٠٫١٠٠٥٠٠٠٠٠',7),'0.1005');assert.equal(setupNumber(.0000001,7),'0.0000001');assert.equal(setupNumber('1.0000',0),'1');
 for(const value of ['0.00000001','bad','-1','1000000000000',null])assert.throws(()=>setupNumber(value,7));
 assert.equal(setupCapitalTotal([{capital:'0.1'},{capital:'0.2'}]),'0.3');
 assert.equal(setupTotalMatches([{share:'99.9999'},{share:'0.0001'}],'share','100'),true);
 assert.equal(setupTotalMatches([{share:'100'},{share:'0.0001'}],'share','100'),false);
});
test('Android proposal truncates at seven places and gives exact remainder to last partner',()=>{
 const rows=[{id:'a',share:'33.3333'},{id:'b',share:'33.3333'},{id:'c',share:'33.3334'}],before=structuredClone(rows);
 const proposed=proposedSetupCapital(rows,'0.1005');assert.deepEqual(proposed.map(row=>row.capital),['0.0334999','0.0334999','0.0335002']);assert.equal(setupCapitalTotal(proposed),'0.1005');assert.deepEqual(rows,before);
 const large=proposedSetupCapital([{id:'a',share:'50'},{id:'b',share:'50'}],'999999999999.9999999');assert.equal(setupCapitalTotal(large),'999999999999.9999999');
 assert.throws(()=>proposedSetupCapital([{share:'99.9999'}],'100'));
});
test('setup payload uses exact totals, preserves custom capital and removes view-only state',()=>{
 const partners=[{id:'a',name:' أ ',share:'70',capital:'0.1005'},{id:'b',name:'ب',share:'30',capital:'0.2'}],draft={partners,retained_rate:'10.000',capital_mode:'custom',ownership:'multi'};
 const result=checkedPartnerSetup(draft,{value_recorded_so_far:'0.3005'},'1000.00');assert.equal(result.partners[0].capital,'0.1005');assert.equal(result.partners[0].name,'أ');assert.equal(result.capital_mode,undefined);assert.equal(result.retained_cap,'1000');
 assert.throws(()=>checkedPartnerSetup(draft,{value_recorded_so_far:'0.3005001'},'1000'));
 assert.throws(()=>checkedPartnerSetup({...draft,partners:[partners[0],partners[0]]},{value_recorded_so_far:'0.201'},'1000'));
});
