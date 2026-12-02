import test from 'node:test';
import assert from 'node:assert/strict';
import {monthlyPlan} from '../monthly-plan.js';
import {Api} from '../api.js';
import {deviceRequestScope} from '../device-write-gate.js';
export const usage=()=>({version:2,project_id:'project',paid:false,sales_used:590,period_start:'2026-11-17T08:00:00Z',period_end:'2026-12-17T08:00:00Z',server_time:'2026-12-02T08:00:00Z',expires_at:null,plan_policy_version:3,sales_limit:600,free_partner_limit:2,products_unlimited:true,purchases_unlimited:true,suppliers_unlimited:true,customer_debts_unlimited:true,period_reports_available:true,sharing_available:true});
test('free cycle comes from registration dates, sales counts saturate without inventing capacity',()=>{
 const value=monthlyPlan(usage(),'project');assert.equal(value.remaining,10);assert.equal(value.currentPolicy,true);assert.equal(new Date(value.start).getUTCDate(),17);
 assert.equal(monthlyPlan({...usage(),sales_used:601},'project').remaining,0);
 for(const changes of [{version:1},{project_id:'other'},{paid:'false'},{sales_used:null},{sales_used:-1},{sales_used:.5},{period_end:'bad'},{period_start:'2027-01-01'}])assert.throws(()=>monthlyPlan({...usage(),...changes},'project'));
 assert.equal(monthlyPlan({...usage(),sharing_available:false},'project').currentPolicy,false);
});
test('paid days and reminder use server clock with ceil and unknown dates stay unknown',()=>{
 const paid={...usage(),paid:true,expires_at:'2026-12-05T08:00:00Z'};
 assert.equal(monthlyPlan(paid,'project').daysLeft,3);assert.equal(monthlyPlan(paid,'project').nearExpiry,true);
 assert.equal(monthlyPlan({...paid,expires_at:'2026-12-05T08:00:01Z'},'project').nearExpiry,false);
 assert.equal(monthlyPlan({...paid,expires_at:null},'project').daysLeft,null);
 assert.equal(monthlyPlan({...paid,server_time:'bad'},'project').daysLeft,null);
});
test('usage API is an explicit device-independent read and ignores a closed session result',async()=>{
 const api=new Api({});api.rpc=async(name,p)=>{assert.equal(name,'sharikx2_plan_usage_v2');assert.deepEqual(p,{p_project_id:'project'});return usage();};
 assert.equal((await api.planUsage('project')).sales_used,590);
 assert.deepEqual(deviceRequestScope('/rest/v1/rpc/sharikx2_plan_usage_v2',{method:'POST',body:JSON.stringify({p_project_id:'project'})}),{kind:'read'});
 api.rpc=async()=>{api.clearSession();return usage();};await assert.rejects(api.planUsage('project'),/SESSION_CLOSED/);
});
