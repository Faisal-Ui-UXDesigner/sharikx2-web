import test from 'node:test';
import assert from 'node:assert/strict';
import {createOpeningProject} from '../owner-path-store.js';

test('registration recovers the same request without a PIN and restores the selected business type',async()=>{
 const values=new Map(),requests=[];
 const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
 const id='11111111-1111-4111-8111-111111111111';
 let receipt;
 const api={config:{url:'https://fixture.invalid'},async rpc(name,args){
  requests.push({name,args});
  if(name==='sharikx2_opening_creation_status_v1')return receipt??{status:'not_found'};
  receipt={status:'created',accounting_version:2,request_id:args.p_request,project_id:id,project:{id,name:args.p_name}};
  throw Error('lost reply');
 }};
 const registration=createOpeningProject({api,storage});
 await assert.rejects(registration.create('بقالة النور','0591234567','4321','PS','grocery'),/lost reply/);
 assert.ok([...values.values()].every(raw=>!raw.includes('"4321"')));
 const restored=createOpeningProject({api,storage});
 assert.equal(restored.pending().business_type,'grocery');
 assert.deepEqual(await restored.check(),receipt.project);
 assert.equal(storage.getItem('shopBusinessType:'+id),'grocery');
 assert.equal(restored.pending(),null);
 assert.equal(requests[0].args.p_request,requests[2].args.p_request);
 assert.equal(requests.filter(row=>row.name==='sharikx2_create_opening_project_v1').length,1);
 assert.ok(!Object.hasOwn(requests[2].args,'p_pin'));
});
