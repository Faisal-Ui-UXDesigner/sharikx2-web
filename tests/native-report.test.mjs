import test from 'node:test';
import {nativeReportMetrics,reportExportText,reportWorkbook} from '../native-report-export.js';
import assert from 'node:assert/strict';
import {nativeReport,loadNativeReport,NATIVE_REPORT_FILTERS} from '../native-report.js';
import {nativeReportState,reportPreset} from '../native-report-state.js';
import {reportPeriod} from '../reports.js';
import {decimalSum} from '../decimal-sum.js';
const first='2026-10-01',second='2026-10-02';
// The original invoice, return relief and debt settlements follow
// Android SharedReportData.buildDebtRows/profitImpact, not current debt balances.
const fixture=()=>({sales:[{id:'s',sale_number:1,status:'completed',created_at:first,total:70,cost_total:28,customer_id:'c',payment_account_id:'cash',paid_amount:70,debt_amount:0,returns:[{id:'r',total:30,created_at:second,items:[{cost_amount:12}]}]}],
 purchases:[{id:'p',status:'received',purchased_at:first,total:170,returns:[{id:'pr',total:30,created_at:second}],payments:[{amount:50}],credits:[{amount:10}]}],
 expenses:[{id:'e',amount:7,category:'operating_expense',occurred_at:first},{id:'w',amount:10,category:'daily_wage',occurred_at:first}],
 writeoffs:[{id:'l',amount:3,created_at:first}],supplier_discounts:[{id:'d',amount:5,payment_kind:'discount',paid_at:first},{id:'pay',amount:20,payment_kind:'payment',paid_at:second}],discount_reversals:[{id:'pr',discount_reversal:2,created_at:second}],
 sale_payments:[{id:'initial',reference_id:'s',amount:25}],sale_refunds:[{id:'refund',reference_id:'r',amount:10}],customer_collections:[{id:'collection',amount:15,paid_at:second}],debt_purchase_returns:[{id:'pr',debt_reduction:12,created_at:second}],supplier_old_debts:[{id:'old',amount:10,created_at:second}]});
test('split sale payment uses initial cash, later collections never reduce the original new debt',()=>{
 const result=nativeReport(fixture(),reportPeriod(first),'ديون الزبائن');
 assert.equal(result.summary.customerDebt,75);assert.deepEqual(result.debt,{newDebt:75,settled:0,adjustments:-3,change:72});
 const later=nativeReport(fixture(),reportPeriod(second),'ديون الزبائن');assert.deepEqual(later.debt,{newDebt:0,settled:15,adjustments:-20,change:-35});
});
test('supplier debt splits original invoice, discounts, settlement, return and prior debt',()=>{
 const result=nativeReport(fixture(),reportPeriod(first,second,true),'ديون الموردين');
 assert.deepEqual(result.debt,{newDebt:150,settled:20,adjustments:-15,change:115});
 assert.equal(result.rows.length,6);assert.equal(result.summary.supplierDebt,140);
});
test('profit effect reconciles exactly and excludes purchases and collections in all seven filters',()=>{
 const source=fixture(),copy=structuredClone(source),period=reportPeriod(first,second,true);
 const result=nativeReport(source,period,'صافي الربح');assert.equal(result.summary.net,25);assert.equal(decimalSum(result.rows.map(row=>row.impact)),25);
 assert.equal(result.rows.find(row=>row.id==='sale_return:r').impact,-18);
 assert.ok(result.rows.every(row=>!row.id.startsWith('purchase:')&&!row.kind.includes('ديون')));
 for(const filter of NATIVE_REPORT_FILTERS){const r=nativeReport(source,period,filter);if(['المبيعات','المصاريف','اليوميات'].includes(filter))assert.ok(r.rows.every(row=>row.kind===filter));}
 assert.deepEqual(source,copy);
});
test('duplicate server pages cannot double financial or debt movements',()=>{
 const source=fixture(),period=reportPeriod(first,second,true),expected=nativeReport(source,period,'ديون الموردين');
 for(const key of Object.keys(source))source[key]=[...source[key],...structuredClone(source[key])];
 assert.deepEqual(nativeReport(source,period,'ديون الموردين'),expected);
 assert.equal(nativeReport(source,period,'صافي الربح').summary.net,25);
});
test('incomplete payment and return sources fail closed rather than reporting zero or a full debt',()=>{
 for(const key of Object.keys(fixture())){const source=fixture();delete source[key];assert.throws(()=>nativeReport(source,reportPeriod(first)));}
 const source=fixture();source.sale_refunds[0].amount=31;assert.throws(()=>nativeReport(source,reportPeriod(second)),/رد النقد/);
});
test('fractional money and refund cost use exact decimal accumulation',()=>{
 const source=fixture();source.sales=[];source.purchases=[];source.writeoffs=[];source.supplier_discounts=[];source.discount_reversals=[];
 source.expenses=[{id:'a',amount:.1,occurred_at:first},{id:'b',amount:.2,occurred_at:first}];
 assert.equal(nativeReport(source,reportPeriod(first),'صافي الربح').summary.net,-.3);
});
test('date presets use Hebron days, inclusive seven days and preserve independent tab filters',()=>{
 const now=new Date('2026-12-01T23:30:00Z'),state={range:false};
 reportPreset(state,'today',now);assert.equal(nativeReportState(state).start,'2026-12-02');nativeReportState(state).type='المبيعات';
 reportPreset(state,'yesterday',now);state.range=true;reportPreset(state,'week',now);
 assert.deepEqual(nativeReportState(state),{start:'2026-11-26',end:'2026-12-02',type:'الجميع'});
 reportPreset(state,'month',now);assert.equal(nativeReportState(state).start,'2026-12-01');state.range=false;
 assert.deepEqual(nativeReportState(state),{start:'2026-12-01',end:'2026-12-01',type:'المبيعات'});
});
test('loader scopes eleven paginated sources and filters original payment/refund directions',async()=>{
 const calls=[];await loadNativeReport({allRows:async(...args)=>{calls.push(args);return [];}},'project',reportPeriod(first),'الجميع');
 assert.equal(calls.length,11);assert.ok(calls.every(row=>row[1]==='project'));
 assert.deepEqual(calls.filter(row=>row[0]==='account_movements').map(row=>row[3]),[{reference_type:'eq.sale',movement_type:'eq.sale',direction:'eq.in'},{reference_type:'eq.sale_return',movement_type:'eq.sale_refund',direction:'eq.out'}]);
 await assert.rejects(loadNativeReport({},'',reportPeriod(first)));
});

test('operation links retain the parent record and exact return across report filters',()=>{
 const period=reportPeriod(first,second,true);
 const refs=filter=>new Map(nativeReport(fixture(),period,filter).rows.map(row=>[row.id,row.operation]));
 assert.deepEqual(refs('الجميع').get('sale_return:r'),{kind:'sales',id:'s',returnId:'r'});
 assert.deepEqual(refs('الجميع').get('purchase_return:pr'),{kind:'purchases',id:'p',returnId:'pr'});
 assert.deepEqual(refs('الجميع').get('expense:e'),{kind:'expenses',id:'e'});
 assert.deepEqual(refs('ديون الزبائن').get('return:r'),{kind:'sales',id:'s',returnId:'r'});
 assert.deepEqual(refs('ديون الموردين').get('debt_purchase_returns:pr'),{kind:'purchases',id:'p',returnId:'pr'});
 assert.equal(refs('ديون الزبائن').get('customer_collections:collection'),undefined);
});

test('report Excel and sharing use the selected confirmed metrics and full filtered ledger',()=>{
 const report={
  period:{from:'2026-11-01',to:'2026-11-06',range:true},filter:'صافي الربح',
  summary:{sales:11.125,cost:12,expenses:0,wages:0,writeoffs:0,supplierDiscounts:0,net:-0.875},
  rows:Array.from({length:51},(_,index)=>({
   at:'2026-11-04 10:00',title:index===50?'=عمل <51>':'مبيعة',amount:11.125,impact:-0.875,kind:'المبيعات'
  }))
 };
 const project={name:'المحل',currency:'JOD'};
 assert.equal(nativeReportMetrics(report).at(-1).value,-0.875);
 const file=reportWorkbook(report,project);
 const xml=Buffer.concat(file.content.map(part=>Buffer.from(part))).toString('utf8');
 assert.equal(file.filename,'SharikX2-report-2026-11-01-2026-11-06.xlsx');
 assert.match(xml,/>JOD</);
 assert.match(xml,/<v>-0\.875<\/v>/);
 assert.match(xml,/<v>11\.125<\/v>/);
 assert.match(xml,/<t xml:space="preserve">=عمل &lt;51&gt;<\/t>/);
 assert.doesNotMatch(xml,/<f>/);
 const shared=reportExportText(report,project);
 assert.match(shared,/=عمل <51>/);
 assert.match(shared,/د\.أ/);
});
