import {palestineDate} from './financial.js';
export function shiftReportDay(day,offset){const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+offset);return date.toISOString().slice(0,10);}
export function nativeReportState(state,now=new Date()){
 if(!state.nativeTabs){const today=palestineDate(now);state.nativeTabs={day:{start:state.start||today,end:state.start||today,type:'الجميع'},range:{start:today.slice(0,8)+'01',end:today,type:'الجميع'}};}
 return state.nativeTabs[state.range?'range':'day'];
}
export function reportPreset(state,preset,now=new Date()){
 const today=palestineDate(now),tab=nativeReportState(state,now);
 if(preset==='today'||preset==='yesterday')tab.start=tab.end=preset==='today'?today:shiftReportDay(today,-1);
 if(preset==='week'){tab.start=shiftReportDay(today,-6);tab.end=today;}
 if(preset==='month'){tab.start=today.slice(0,8)+'01';tab.end=today;}
}
