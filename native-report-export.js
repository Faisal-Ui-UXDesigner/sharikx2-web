import {writeApprovalXlsx} from './approval-xlsx.js';
import {currencySymbol,currencyCode} from './currency.js';
import {roundedDecimalDisplay} from './money-display.js';

export function nativeReportMetrics({summary:s,filter,debt:d}){
 const result=[];
 const add=(label,value,tone='')=>result.push({label,value,tone});
 if(['ديون الزبائن','ديون الموردين'].includes(filter)){
  add('ديون مضافة خلال الفترة',d.newDebt);
  add('تسديدات الديون',d.settled,'positive');
  add('صافي التسويات والمرتجعات',d.adjustments,d.adjustments>0?'negative':'');
  add('صافي تغيّر الدين',d.change,d.change>0?'negative':'');
  return result;
 }
 const all=filter==='الجميع',net=filter==='صافي الربح';
 if(all||net||filter==='المبيعات')add('المبيعات بعد المرتجعات',s.sales);
 if(net)add('تكلفة البضاعة المباعة بعد المرتجعات',s.cost,'negative');
 if(all)add('المشتريات بعد المرتجعات',s.purchases);
 if(all||net||filter==='المصاريف')add('مصاريف',s.expenses,'negative');
 if(all||net||filter==='اليوميات')add('اليوميات',s.wages,'negative');
 if(all){
  add('ديون زبائن جديدة',s.customerDebt,'negative');
  add('ديون موردين جديدة',s.supplierDebt,'negative');
 }
 if(all||net){
  if(s.writeoffs>0)add('خسائر شطب الديون',s.writeoffs,'negative');
  if(s.supplierDiscounts!==0)add('صافي خصومات الموردين',s.supplierDiscounts,'positive');
  add('صافي الربح',s.net,s.net<0?'report-net negative':'report-net positive');
 }
 return result;
}

const filterName=filter=>filter==='الجميع'?'كل العمليات':filter;
const displayNumber=new Intl.NumberFormat('ar-u-nu-latn',{maximumFractionDigits:2});

export function reportExportText(report,project){
 const {period:{from,to,range},filter,rows}=report;
 const value=amount=>displayNumber.format(roundedDecimalDisplay(amount,2))+' '+currencySymbol(project.currency);
 const metrics=nativeReportMetrics(report).map(metric=>metric.label+' · '+value(metric.value));
 const operations=rows.map(row=>{
  const fields=[row.at,String(row.title).replace(/[\r\n]+/g,' '),value(row.amount)];
  if(filter==='صافي الربح'&&row.impact!=null)fields.push('أثر الربح '+value(row.impact));
  return fields.join(' · ');
 });
 return ['تقرير '+(project.name||'SharikX2'),(range?from+' — '+to:from)+' · '+filterName(filter),'',...metrics,'','سجل العمليات',...operations].join('\n');
}

export function reportWorkbook(report,project){
 const {period:{from,to,range},filter,rows}=report;
 const text=value=>({value,type:'String'});
 const number=value=>Number.isFinite(value)?{value,type:'Number'}:text('');
 const summary=[
  ['التقرير',project.name||'SharikX2'],['من',from],['إلى',to],['نوع العمليات',filterName(filter)],['العملة',currencyCode(project.currency)],
  ['مصدر البيانات','العمليات المؤكدة']
 ].map(row=>row.map(text));
 summary.push([text('المؤشر'),text('المبلغ')],...nativeReportMetrics(report).map(metric=>[text(metric.label),number(metric.value)]));
 const showImpact=filter==='صافي الربح';
 const headings=['التاريخ والوقت','الحركة','نوع الحركة','المبلغ'];
 if(showImpact)headings.push('الأثر في صافي الربح');
 const operations=[headings.map(text),...rows.map(row=>{
  const cells=[text(row.at),text(row.title),text(row.kind),number(row.amount)];
  if(showImpact)cells.push(number(row.impact));
  return cells;
 })];
 return {
  content:writeApprovalXlsx([{name:'إحصائيات التقرير',rows:summary},{name:'سجل العمليات',rows:operations}]),
  filename:'SharikX2-report-'+(range?from+'-'+to:from)+'.xlsx',
  type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
 };
}
