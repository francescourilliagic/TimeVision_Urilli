(function(){
const KEY = 'timevision-demo-v1';
const TODAY = '2026-11-11';
const people=['Giulia Rossi','Paolo Ferri','Elena Riva'];
const deliveryTasks=[
 {id:'analysis',name:'Analisi e progettazione',code:'200'},
 {id:'development',name:'Sviluppo e configurazione',code:'300'},
 {id:'workshop',name:'Workshop/Collaudi',code:'400'},
 {id:'deploy',name:'Deploy (collaudo e produzione)',code:'500'},
 {id:'golive',name:'Go-Live e Follow-Up',code:'600'},
 {id:'evolutive',name:'Evolutive',code:'700'},
 {id:'governance',name:'Governance',code:'999'}
];
const demoProject=(id,code)=>({id,name:'Commessa dimostrativa',code:`DEMO-${code}`,tasks:deliveryTasks});
const clients = [
 {id:'tanks',name:'TANKS INTERNATIONAL SRL · CL_2535',projects:[{id:'ta',name:'Tanks - Progetto assistenza',code:'26/0921',tasks:[{id:'a',name:'Analisi processi',code:'0002'},...deliveryTasks]},{id:'te',name:'Tanks - Evolutive SW',code:'26/0940',tasks:[{id:'test',name:'Test e validazione',code:'0400'},...deliveryTasks]}]},
 {id:'agic',name:'AGIC TECHNOLOGY SRL · CL_0614',projects:[{id:'meet',name:'Meeting interni ed esterni',code:'18/0015',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'sick',name:'Malattia',code:'18/0006',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'holiday',name:'Ferie',code:'18/0002',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'festivity',name:'Festività',code:'18/0001',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'training',name:'Formazione autorizzata',code:'19/0551',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'team-building',name:'Action per team building',code:'22/0752',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'bc-extension',name:'Business Central - Investimento Extension 2026',code:'26/0597',tasks:deliveryTasks}]},
 {id:'bionics',name:'GENERATIVE BIONICS SRL · CL_2483',projects:[{id:'bc',name:'GBionics - Impl. BC Fase 2 - Magazzino - Produzione/Progetti',code:'24/1183',tasks:[{id:'mag',name:'Sviluppo e configurazione',code:'300'},{id:'uat',name:'Workshop/Collaudi',code:'400'},...deliveryTasks.filter(x=>!['development','workshop'].includes(x.id))]}]},
 {id:'blueice',name:'BLUE ICE MOUNTAIN WORKS SA · CL_2537',projects:[demoProject('blueice-demo','2537')]},
 {id:'errekappa',name:'ERREKAPPA EUROTERAPICI SPA · CL_1871',projects:[demoProject('errekappa-demo','1871')]},
 {id:'goodyear',name:'GOODYEAR OPERATION SA · CL_2227',projects:[demoProject('goodyear-demo','2227')]},
 {id:'teha',name:'TEHA GROUP SPA · CL_2262',projects:[demoProject('teha-demo','2262')]}
];
function periodDemoEntries(){return Array.from({length:15},(_,i)=>i+1).filter(d=>![0,6].includes(new Date(2026,9,d,12).getDay())).map(d=>({id:`period-demo-oct-${d}`,date:`2026-10-${String(d).padStart(2,'0')}`,client:'tanks',project:'ta',task:'a',hours:d===15?4:8,note:'Dati dimostrativi · quindicina ottobre',onsite:false}));}
const demoPeriodStates={'2026-10-16':'Elaborato','2026-09-16':'Elaborato','2026-09-01':'Elaborato','2026-08-16':'Elaborato','2026-08-01':'Elaborato'};
function stateDemoEntries(){return Object.entries(demoPeriodStates).flatMap(([start,status])=>{const year=Number(start.slice(0,4)),month=Number(start.slice(5,7)),first=Number(start.slice(8)),last=first===1?15:new Date(year,month,0).getDate();return Array.from({length:last-first+1},(_,i)=>first+i).filter(day=>![0,6].includes(new Date(year,month-1,day,12).getDay())).map((day,i)=>({id:`state-demo-${start}-${day}`,date:`${start.slice(0,8)}${String(day).padStart(2,'0')}`,client:'tanks',project:'ta',task:'a',hours:status==='In errore'&&i===0?4:8,note:'Attività dimostrativa',onsite:false}));});}
function addAbsenceExamples(data){if(!data.absences.some(x=>x.from<='2026-11-19'&&(x.to||x.from)>='2026-11-19')&&!data.entries.some(x=>x.date==='2026-11-19'))data.absences.push({id:'absence-demo-vacation',type:'Ferie',from:'2026-11-19',to:'2026-11-19',status:'Approvata',approver:'Giulia Rossi',cc:'',note:'Giornata di ferie approvata'});if(!data.entries.some(x=>x.date==='2026-11-18')&&data.absences.some(x=>x.from==='2026-11-18'&&x.status==='Approvata'&&x.type==='Permesso'))data.entries.push({id:'absence-demo-work',date:'2026-11-18',client:'tanks',project:'ta',task:'a',hours:6,note:'Analisi funzionale',onsite:false});data.absenceTimesheetDemoVersion=1;return data;}
const seed = () => addAbsenceExamples({
 entries:[
 ...periodDemoEntries(),...stateDemoEntries(),
 {id:'e1',date:TODAY,client:'tanks',project:'ta',task:'a',hours:2,note:'Revisione flusso ordini',onsite:false},
 {id:'e2',date:TODAY,client:'tanks',project:'ta',task:'development',hours:2,note:'Verifica configurazione',onsite:false},
 {id:'e3',date:TODAY,client:'bionics',project:'bc',task:'mag',hours:3,note:'Test delle ubicazioni',onsite:false},
 {id:'e4',date:TODAY,client:'agic',project:'meet',task:'default',hours:1,note:'Riunione di progetto',onsite:false},
 ...['2026-11-09','2026-11-10'].map((date,i)=>({id:'past'+i,date,client:'tanks',project:'ta',task:'a',hours:8,note:'Analisi funzionale e confronto con il team',onsite:false}))],
 expenses:[{id:'x1',date:TODAY,client:'tanks',project:'ta',task:'a',category:'Pranzo di lavoro',amount:24.5,trace:'yes',note:'',files:[],status:'Bozza'},{id:'x2',date:'2026-11-10',client:'bionics',project:'bc',task:'mag',category:'Trasferta',amount:92,trace:'yes',note:'Trasferta di progetto',files:[],status:'Registrata'},{id:'x3',date:'2026-11-09',client:'tanks',project:'ta',task:'a',category:'Parcheggio',amount:30,trace:'no',note:'',files:[],status:'Registrata'}],
 absences:[{id:'l1',type:'Ferie',from:'2026-11-23',to:'2026-11-24',status:'In approvazione',approver:'Giulia Rossi',cc:'',note:''},{id:'l2',type:'Permesso',from:'2026-11-18',to:'2026-11-18',start:'14:00',end:'16:00',status:'Approvata',approver:'Paolo Ferri',cc:'',note:''},{id:'l3',type:'Permesso',from:'2026-11-06',to:'2026-11-06',start:'09:00',end:'10:00',status:'Respinta',approver:'Elena Riva',note:'',reason:'Esempio: concordare una fascia oraria alternativa con il responsabile.'}],
 permissions:[{id:'p1',client:'tanks',project:'ta',manager:'Paolo Ferri',unlimited:false,period:'1–30 novembre 2026',status:'Attiva',reason:''},{id:'p2',client:'bionics',project:'bc',manager:'Giulia Rossi',unlimited:true,period:'',status:'Attiva',reason:''},{id:'p3',client:'tanks',project:'te',manager:'Elena Riva',unlimited:false,period:'16–30 novembre 2026',status:'In approvazione',reason:'Supporto ai test'}],
 settings:{weekends:false},periodSubmissions:{},periodStates:{...demoPeriodStates},periodStatesDemoVersion:1,processedHistoryDemoVersion:1,periodDemoVersion:1
});

const dayDate = day => new Date(day+'T12:00:00');
const toDay = day => [day.getFullYear(), String(day.getMonth()+1).padStart(2,'0'), String(day.getDate()).padStart(2,'0')].join('-');
const today = () => toDay(new Date());
function addDecemberExamples(db){
 if(db.agicDecemberDemoVersion)return false;
 const demoNames={'Alessio Cona':'Giulia Rossi','Franco Belli':'Paolo Ferri','Amedeo Tatone':'Elena Riva'};
 for(const row of db.absences)if(demoNames[row.approver])row.approver=demoNames[row.approver];
 for(const row of db.permissions)if(demoNames[row.manager])row.manager=demoNames[row.manager];
 const add=(table,row)=>{if(!db[table].some(item=>item.id===row.id))db[table].push(row);};
 for(const [date,client,project,task,note] of [['2026-12-01','bionics','bc','mag','UAT magazzino e produzione · scenari validati'],['2026-12-02','tanks','ta','a','Workshop Finance · riconciliazioni e analisi requisiti']]){
  const existing=dayAccounting(db,date).total,available=Math.max(0,8-existing);
  if(available){const internal=Math.min(1,available),external=available-internal;
   if(external)add('entries',{id:'agic26-hours-'+date,date,client,project,task,hours:external,note,onsite:true});
   add('entries',{id:'agic26-training-'+date,date,client:'agic',project:'training',task:'default',hours:internal,note:'Preparazione MB-800 e condivisione casi di test BC',onsite:false});
  }
 }
 add('expenses',{id:'agic26-expense',date:'2026-12-01',client:'bionics',project:'bc',task:'mag',category:'Trasferta',amount:85,trace:'yes',note:'Trasferta Roma–Bologna per workshop Operations · ricevuta dimostrativa',files:[],status:'Registrata'});
 add('expenses',{id:'agic26-expense-draft',date:'2026-12-02',client:'tanks',project:'ta',task:'a',category:'Pranzo di lavoro',amount:22.5,trace:'yes',note:'Workshop Finance · giustificativo da allegare',files:[],status:'Bozza'});
 add('absences',{id:'agic26-absence',type:'Ferie',from:'2026-12-28',to:'2026-12-30',status:'Approvata',approver:'Giulia Rossi',cc:'',note:'Piano ferie concordato per chiusura anno.'});
 add('absences',{id:'agic26-permission',type:'Permesso',from:'2026-12-11',to:'2026-12-11',start:'15:00',end:'17:00',status:'In approvazione',approver:'Giulia Rossi',cc:'',note:'Richiesta personale dimostrativa.'});
 add('permissions',{id:'agic26-project-access',client:'tanks',project:'ta',manager:'Giulia Rossi',unlimited:false,period:'1–31 dicembre 2026',status:'Attiva',reason:'Presidio assistenza Finance BC · 26/0921'});
 db.agicDecemberDemoVersion=1;return true;
}
// Completed demo history through the presentation day. Only pristine generated rows
// can be reclassified; user-created or modified activities retain their hours and client.
function addTimesheetHistory(db,through='2026-12-02'){
 if(db.timesheetHistoryDemoVersion===1)return false;
 const baseline=new Map(seed().entries.map(row=>[row.id,row]));
 const signature=row=>JSON.stringify([row.date,row.client,row.project,row.task,row.hours,row.note,Boolean(row.onsite),row.absenceId||null]);
 const editable=new Set(db.entries.filter(row=>/^(period-demo-|state-demo-)/.test(row.id)&&baseline.has(row.id)&&signature(row)===signature(baseline.get(row.id))).map(row=>row.id));
 const targets=[86,89,83,91,88,84,92,87,85,87.5];
 const tasks=[['tanks','ta','analysis','Analisi requisiti Finance e confronto con il referente cliente'],['bionics','bc','mag','Configurazione magazzino e produzione; verifica scenari Operations'],['tanks','te','test','Test delle evolutive SW e documentazione degli esiti'],['bionics','bc','uat','Workshop UAT e raccolta evidenze per il rilascio'],['tanks','ta','development','Configurazione e risoluzione anomalie del progetto assistenza']];
 for(let month=3;month<=12;month++){
  const prefix='2026-'+String(month).padStart(2,'0'),end=month===12?Number(through.slice(8)):new Date(2026,month,0).getDate(),days=[];
  for(let n=1;n<=end;n++){
   const date=prefix+'-'+String(n).padStart(2,'0');
   if([0,6].includes(dayDate(date).getDay()))continue;
   days.push(date);
   const missing=Math.max(0,8-dayAccounting(db,date).total);
   if(missing){
    const [client,project,task,note]=tasks[(n+month)%tasks.length],id='history26-work-'+date;
    if(!db.entries.some(row=>row.id===id)){db.entries.push({id,date,client,project,task,hours:missing,note,onsite:n%4===0});editable.add(id);}
   }
   for(const row of db.entries.filter(row=>row.date===date&&!String(row.note||'').trim()))row.note=row.client==='agic'?'Allineamento interno, pianificazione e condivisione delle attività':'Analisi funzionale e verifica degli scenari di progetto';
  }
  const billing=days.map(date=>billingDay(db,date)),total=billing.reduce((sum,d)=>sum+d.total,0),charge=billing.reduce((sum,d)=>sum+d.chargeable,0);
  let remaining=Math.max(0,charge-Math.round(total*targets[month-3]/100*2)/2);
  const candidates=db.entries.filter(row=>row.date.startsWith(prefix)&&row.date<=through&&editable.has(row.id)&&category(row)==='chargeable').sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
  // Spread internal work across the month in half-hour increments, preserving each activity ID.
  for(let pass=0;pass<4&&remaining>0;pass++)for(const row of candidates){
   const move=Math.min(remaining,1.5,Math.max(0,Number(row.hours)-.5));
   if(!move)continue;
   row.hours-=move;remaining-=move;
   const id='history26-internal-'+row.date,existing=db.entries.find(item=>item.id===id);
   if(existing)existing.hours+=move;
   else{const training=Number(row.date.slice(8))%2===0;db.entries.push({id,date:row.date,client:'agic',project:training?'training':'meet',task:'default',hours:move,note:training?'Formazione autorizzata Microsoft: Finance BC, Operations e casi di test riutilizzabili':'Pianificazione delivery, revisione interna e confronto con il team AGIC',onsite:false});}
  }
  if(month<12)for(const first of [1,16]){
   const start=prefix+'-'+String(first).padStart(2,'0');
   if(!db.periodSubmissions[start])db.periodStates[start]='Elaborato';
  }
  const existingExpenses=db.expenses.filter(row=>row.date.startsWith(prefix)).length,target=month===12?2:month%2===0?3:2;
  for(let index=existingExpenses;index<target;index++){
   const date=days[Math.min(days.length-1,[3,10,17][index]??3)],[client,project,task]=tasks[(month+index)%tasks.length];
   db.expenses.push({id:'history26-expense-'+prefix+'-'+index,date,client,project,task,category:index%2===0?'Pranzo di lavoro':'Trasferta',amount:index%2===0?22.5+(month%4)*2:65+(month%5)*8,trace:'yes',note:index%2===0?'Pranzo durante il workshop di analisi con il cliente · nota spese demo':'Trasferta tra sedi AGIC per workshop e test di progetto · nota spese demo',files:[],status:'Registrata'});
  }
 }
 const originalExpense=seed().expenses.find(row=>row.id==='x1'),expense=db.expenses.find(row=>row.id==='x1');
 if(expense&&JSON.stringify(expense)===JSON.stringify(originalExpense)){expense.status='Registrata';expense.note='Pranzo di lavoro durante il workshop Finance · nota spese demo';}
 for(const expense of db.expenses)if(expense.date>='2026-03-01'&&expense.date<=through&&!String(expense.note||'').trim())expense.note=expense.category+' per attività e incontri di progetto · nota spese demo';
 db.timesheetHistoryDemoVersion=1;
 return true;
}
function initialize(referenceDay=today()){
 let storageAvailable=true, db, newWebInstall=false;
 try { const raw=localStorage.getItem(KEY);newWebInstall=!raw; db=raw?JSON.parse(raw):seed(); if(!Array.isArray(db.entries)||!Array.isArray(db.expenses)||!Array.isArray(db.absences)||!Array.isArray(db.permissions)||!db.settings) throw Error(); } catch { db=seed(); }
 db.periodSubmissions ||= {};
 db.periodStates ||= {};
 if(db.settings.notifications && Object.hasOwn(db.settings.notifications,'projectDisabled')){db.settings.notifications.projectEnabled ??= db.settings.notifications.projectDisabled;delete db.settings.notifications.projectDisabled;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
 if(!db.periodStatesDemoVersion){for(const [start,status] of Object.entries(demoPeriodStates)){if(db.periodSubmissions[start]||db.periodStates[start]||db.entries.some(x=>x.date.slice(0,7)===start.slice(0,7)&&((Number(x.date.slice(8))<=15)===(Number(start.slice(8))<=15))))continue;db.periodStates[start]=status;db.entries.push(...stateDemoEntries().filter(x=>x.date.slice(0,7)===start.slice(0,7)&&((Number(x.date.slice(8))<=15)===(Number(start.slice(8))<=15))));}db.periodStatesDemoVersion=1;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
 if(!db.periodDemoVersion){if(!db.entries.some(x=>x.date.startsWith('2026-10-')))db.entries.push(...periodDemoEntries());db.periodDemoVersion=1;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
 if(!db.processedHistoryDemoVersion){for(const start of Object.keys(db.periodStates)){if(start<'2026-11-01')db.periodStates[start]='Elaborato';}for(const start of Object.keys(db.periodSubmissions)){if(start<'2026-11-01')db.periodSubmissions[start].status='Elaborato';}db.periodStates['2026-11-01']='Aperto';delete db.periodSubmissions['2026-11-01'];db.processedHistoryDemoVersion=1;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
 if(!db.absenceTimesheetDemoVersion){addAbsenceExamples(db);try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
 if(!db.directoryDemoVersion){
  db.absences.forEach(x=>{if(x.approver==='Responsabile di progetto')x.approver='Giulia Rossi';});
  db.permissions.forEach((x,i)=>{if(['Responsabile di commessa','Responsabile di progetto'].includes(x.manager))x.manager=people[i%people.length];});
  db.directoryDemoVersion=1;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}
 }
 if(newWebInstall){
  const current=dayAccounting(db,referenceDay);
  if(![0,6].includes(dayDate(referenceDay).getDay())){
   if(current.total+2<=8)db.entries.push({id:'web-demo-missing-note',date:referenceDay,client:'tanks',project:'ta',task:'a',hours:2,note:'',onsite:false});
   else if(current.entries.length&&current.entries.every(entry=>String(entry.note||'').trim()))current.entries[0].note='';
  }
  try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}
 }
 if(addDecemberExamples(db)){try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
 if(addTimesheetHistory(db)){try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
 return {db,storageAvailable};
}
const states=['Aperto','In approvazione','Approvato','In errore','Elaborato','Stornato'];
function periodBounds(anchor){
 const d=dayDate(anchor),year=d.getFullYear(),month=d.getMonth(),second=d.getDate()>15;
 return {start:toDay(new Date(year,month,second?16:1,12)),end:toDay(new Date(year,month,second?new Date(year,month+1,0).getDate():15,12))};
}
function periodState(db,day){
 const {start}=periodBounds(day);
 if(db.processedHistoryDemoVersion&&start<periodBounds(TODAY).start)return 'Elaborato';
 const status=db.periodSubmissions?.[start]?.status||db.periodStates?.[start]||'Aperto';
 return states.includes(status)?status:'In approvazione';
}
function timeHours(start,end){
 if(!start||!end)return 0;
 const minutes=value=>Number(value.slice(0,2))*60+Number(value.slice(3,5));
 return Math.max(0,(minutes(end)-minutes(start))/60);
}
function approvedDayAbsences(db,day){
 if([0,6].includes(dayDate(day).getDay()))return [];
 return db.absences.filter(item=>item.status==='Approvata'&&item.from<=day&&(item.to||item.from)>=day)
  .map(item=>({...item,hours:item.type==='Ferie'?8:timeHours(item.start,item.end)})).filter(item=>item.hours>0);
}
const sum = items => items.reduce((total,item)=>total+Number(item.hours),0);
function accountWithEntries(db,day,entries){
 const absences=approvedDayAbsences(db,day),ids=new Set(absences.map(item=>item.id));
 const work=entries.filter(item=>!item.absenceId||!ids.has(item.absenceId));
 const worked=sum(work),absenceHours=sum(absences);
 return {entries:work,absences,worked,absenceHours,total:worked+absenceHours};
}
function dayAccounting(db,day,excludeId=null){
 return accountWithEntries(db,day,db.entries.filter(item=>item.date===day&&item.id!==excludeId));
}
const clientById=id=>clients.find(item=>item.id===id);
const category=entry=>entry.client!=='agic'&&!entry.absenceId&&clientById(entry.client)?'chargeable':'nonChargeable';
function billingDay(db,day){
 const account=dayAccounting(db,day);
 let chargeable=0,nonChargeable=account.absenceHours;
 for(const item of account.entries){
  if(category(item)==='chargeable')chargeable+=Number(item.hours)||0;
  else nonChargeable+=Number(item.hours)||0;
 }
 return {total:chargeable+nonChargeable,chargeable,unchargeable:nonChargeable};
}
function chargeability(db,year,asOf=today()){
 const byDay=new Map();
 for(const entry of db.entries){
  if(!entry.date?.startsWith(year+'-'))continue;
  if(!byDay.has(entry.date))byDay.set(entry.date,[]);
  byDay.get(entry.date).push(entry);
 }
 const months=Array.from({length:12},(_,month)=>{
  const totals={chargeable:0,nonChargeable:0,unclassified:0};
  const projects=new Map();
  function add(entry,date){
   const hours=Number(entry.hours);
   if(!Number.isFinite(hours)||hours<=0)return;
   const kind=entry.syntheticAbsence?'nonChargeable':category(entry);
   totals[kind]+=hours;
   const key=entry.syntheticAbsence?'absence':entry.client+'|'+entry.project+'|'+kind;
   let row=projects.get(key);
   if(!row){
    const client=clientById(entry.client),project=client?.projects.find(item=>item.id===entry.project);
    row={clientId:entry.client,projectId:entry.project,client:entry.syntheticAbsence?'Timesheet':client?.name||entry.client||'Cliente non disponibile',
     project:entry.syntheticAbsence?'Assenze approvate':project?.name||entry.project||'Commessa non disponibile',category:kind,hours:0,firstDay:date};
    projects.set(key,row);
   }
   row.hours+=hours;
  }
  for(let d=new Date(year,month,1,12);d.getMonth()===month;d.setDate(d.getDate()+1)){
   const day=toDay(d);
   if(day>asOf)continue;
   const account=accountWithEntries(db,day,byDay.get(day)||[]);
   for(const row of account.entries)add(row,day);
   if(account.absenceHours)add({syntheticAbsence:true,hours:account.absenceHours},day);
  }
  return complete({ ...totals,projects:[...projects.values()] });
 });
 function complete(totals){
  const classified=totals.chargeable+totals.nonChargeable;
  return {...totals,classified,percent:classified?100*totals.chargeable/classified:null};
 }
 const annual=complete(months.reduce((out,month)=>{
  out.chargeable+=month.chargeable;out.nonChargeable+=month.nonChargeable;return out;
 },{chargeable:0,nonChargeable:0,unclassified:0}));
 return {annual,months};
}
window.TimeVisionData=Object.freeze({KEY,TODAY,people,clients,seed:()=>{const db=seed();addDecemberExamples(db);addTimesheetHistory(db);return db;},initialize,today,dayDate,toDay,states,periodBounds,periodState,timeHours,
 approvedDayAbsences,dayAccounting,billingDay,chargeability});
})();
