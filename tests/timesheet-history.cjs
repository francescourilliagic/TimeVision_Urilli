const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const saved=new Map(),window={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/core/timevision-data.js'),'utf8'),{window,Date,JSON,Map,Set,Math,Number,String,Object,Array,localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)}});
const api=window.TimeVisionData;
const initial=api.initialize('2026-12-02').db;
const report=api.chargeability(initial,2026,'2026-12-02'),months=[];
for(let month=3;month<=12;month++){
 const prefix='2026-'+String(month).padStart(2,'0'),end=month===12?2:new Date(2026,month,0).getDate();
 for(let day=1;day<=end;day++){
  const date=prefix+'-'+String(day).padStart(2,'0');
  if([0,6].includes(api.dayDate(date).getDay()))continue;
  assert.equal(api.dayAccounting(initial,date).total,8,date+' incomplete or overbooked');
  assert(initial.entries.filter(r=>r.date===date).every(r=>r.note.trim()),date+' missing annotation');
 }
 const value=report.months[month-1];assert(value.percent>=80&&value.percent<=93,prefix+' percentage '+value.percent);
 const expenses=initial.expenses.filter(row=>row.date.startsWith(prefix));assert(expenses.length>=1&&expenses.length<=3,prefix+' expenses');
 assert(expenses.every(row=>row.note.trim()),prefix+' missing expense note');
 if(month<12)for(const first of ['01','16'])assert.equal(api.periodState(initial,prefix+'-'+first),'Elaborato');
 months.push({month:prefix,chargeability:Number(value.percent.toFixed(2)),hours:value.classified,expenses:expenses.length});
}
assert.equal(report.months[11].classified,16,'future approved leave must not enter the current actuals');
assert(!initial.entries.some(r=>r.id.startsWith('history26-')&&r.date>'2026-12-02'));
const snapshot=JSON.stringify(initial);assert.equal(JSON.stringify(api.initialize('2026-12-02').db),snapshot,'migration must be idempotent');
const customized=JSON.parse(snapshot);delete customized.timesheetHistoryDemoVersion;
customized.entries=customized.entries.filter(row=>!row.id.startsWith('history26-'));
const custom={id:'personal-work',date:'2026-03-03',client:'bionics',project:'bc',task:'mag',hours:6,note:'Nota personale da conservare',onsite:true};customized.entries.push(custom);
const changed=customized.entries.find(row=>row.id==='state-demo-2026-08-01-3');
if(changed){changed.note='Attività modificata dall’utente';changed.hours=7;}
saved.set(api.KEY,JSON.stringify(customized));
const migrated=api.initialize('2026-12-02').db;
assert.equal(JSON.stringify(migrated.entries.find(r=>r.id===custom.id)),JSON.stringify(custom));
if(changed)assert.equal(JSON.stringify(migrated.entries.find(r=>r.id===changed.id)),JSON.stringify(changed));
const reset=api.seed();assert(reset.timesheetHistoryDemoVersion===1);assert.equal(api.dayAccounting(reset,'2026-03-02').total,8);
console.log(JSON.stringify({months,annual:Number(report.annual.percent.toFixed(2)),idempotent:true,preservesEdits:true,resetPopulated:true}));
