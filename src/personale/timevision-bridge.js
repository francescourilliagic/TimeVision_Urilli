(function(){
 const data=TimeVisionData;
 let db=TimeVisionWorkspace.read();
 const {dayDate:dt,toDay:iso,timeHours}=data;
 const accounting=day=>data.dayAccounting(db,day);
 const periodLocked=day=>data.periodState(db,day)!=='Aperto';
 const formatDate=(day,options)=>dt(day).toLocaleDateString('it-IT',options);
 function label(start,end){return Number(start.slice(8))+'–'+formatDate(end,{day:'numeric',month:'long',year:'numeric'});}
 function write(next){
  TimeVisionWorkspace.save(next);
  db=next;
  window.dispatchEvent(new Event('timevision:change'));
 }
 function refresh(){
  db=TimeVisionWorkspace.read();
  window.dispatchEvent(new Event('timevision:change'));
 }
 addEventListener('timevision:sync',refresh);
 addEventListener('pageshow',event=>{if(event.persisted)refresh();});
 function period(anchor=data.today()){
  const {start,end}=data.periodBounds(anchor),days=[];
  for(let date=dt(start);date<=dt(end);date.setDate(date.getDate()+1)){
   const day=iso(date),expected=[0,6].includes(date.getDay())?0:8,recorded=accounting(day).total;
   days.push({date:day,expected,recorded,complete:expected>0&&recorded>=expected});
  }
  const working=days.filter(day=>day.expected),status=data.periodState(db,start);
  const missingNotes=db.entries.filter(entry=>entry.date>=start&&entry.date<=end&&Number(entry.hours)>0&&!entry.absenceId&&!String(entry.note||'').trim());
  return {start,end,days,status,missingNotes,label:label(start,end),
   sent:db.periodSubmissions?.[start]||(status!=='Aperto'?{status}:null),working:working.length,
   complete:working.filter(day=>day.complete).length,expected:working.reduce((sum,day)=>sum+day.expected,0),
   recorded:days.reduce((sum,day)=>sum+day.recorded,0),missing:working.reduce((sum,day)=>sum+Math.max(0,day.expected-day.recorded),0)};
 }
 function reviewRequests(){
  const periods=Object.values(db.periodSubmissions).map(row=>({
   id:row.start,kind:'period',type:'Timesheet',summary:label(row.start,row.end||data.periodBounds(row.start).end)+' · '+row.hours+' ore',status:row.status,reviewedAt:row.reviewedAt,reason:row.reviewReason
  }));
  const absences=db.absences.map(row=>({
   id:row.id,kind:'absence',type:row.type,summary:row.type==='Permesso'?`${row.from} · ${row.start}–${row.end}`:`${row.from} → ${row.to||row.from}`,
   status:row.status,note:row.note,reviewedAt:row.reviewedAt,reason:row.reason
  }));
  const permissions=db.permissions.map(row=>{
   const project=data.clients.find(client=>client.id===row.client)?.projects.find(project=>project.id===row.project);
   return {id:row.id,kind:'permission',type:'Abilitazione',summary:project?project.name+' · '+project.code:'Commessa',status:row.status,note:row.reason,reviewedAt:row.reviewedAt,reason:row.reviewReason};
  });
  return [...periods,...absences,...permissions];
 }
 function checkDays(start,end,check){
  let count=0;
  for(let date=dt(start),last=dt(end);date<=last;date.setDate(date.getDate()+1)){
   if([0,6].includes(date.getDay()))continue;
   count++;
   const day=iso(date);
   if(periodLocked(day))throw Error('La data '+day+' appartiene a una quindicina chiusa.');
   check?.(day);
  }
  return count;
 }
 function checkCapacity(row,day){
  const account=accounting(day),others=account.absences.filter(item=>item.id!==row.id);
  const hours=row.type==='Ferie'?8:timeHours(row.start,row.end);
  const worked=account.entries.filter(item=>item.absenceId!==row.id).reduce((n,item)=>n+Number(item.hours),0);
  const overlap=others.some(item=>row.type==='Ferie'||item.type==='Ferie'||row.start<item.end&&item.start<row.end);
  if(overlap||worked+others.reduce((n,item)=>n+item.hours,0)+hours>8)throw Error('Conflitto con ore o assenze approvate del '+day+'.');
 }
 function decideReview(kind,id,approve,reason=''){
  if(!approve&&!reason.trim())throw Error('Indica il motivo del rifiuto.');
  db=data.initialize().db;
  const next=structuredClone(db);
  const row=kind==='period'?next.periodSubmissions[id]:kind==='absence'?next.absences.find(item=>item.id===id):kind==='permission'?next.permissions.find(item=>item.id===id):null;
  if(row?.status!=='In approvazione')throw Error('La richiesta è già stata gestita.');
  if(approve&&kind==='absence'&&!checkDays(row.from,row.to||row.from,day=>checkCapacity(row,day)))throw Error('La richiesta deve riguardare un giorno lavorativo.');
  if(kind==='period')row.status=approve?'Approvato':'In errore';
  if(kind==='absence'){row.status=approve?'Approvata':'Respinta';row.reason=reason.trim();}
  if(kind==='permission')row.status=approve?'Attiva':'Respinta';
  row.reviewedAt=new Date().toISOString();
  row.reviewReason=reason.trim();row.reviewedBy='Responsabile';
  write(next);
 }
 function applyAbsenceVariation(requestId,id,original,change,from,to){
  db=TimeVisionWorkspace.read();
  if(db.absenceChanges?.[requestId])return;
  const row=db.absences.find(item=>item.id===id);
  if(row?.status!=='Approvata'||row.from!==original.from||(row.to||row.from)!==original.to)throw Error('L’assenza originale è cambiata.');
  checkDays(original.from,original.to);
  if(change==='Spostamento'){
   if(row.type==='Permesso'&&from!==to)throw Error('Un permesso orario riguarda una sola giornata.');
   if(!checkDays(from,to,day=>checkCapacity(row,day)))throw Error('Scegli almeno un giorno lavorativo.');
  }
  const next=structuredClone(db),target=next.absences.find(item=>item.id===id);
  if(change==='Spostamento')Object.assign(target,{from,to});else target.status='Annullata';
  next.entries=next.entries.filter(entry=>entry.absenceId!==id);
  (next.absenceChanges||={})[requestId]={at:new Date().toISOString(),absence:id,change};
  write(next);
 }
 window.TimeVision={
  get today(){return data.today();}, snapshot:()=>structuredClone(db), accounting,period,
  chargeability:year=>data.chargeability(db,year),reviewRequests,decideReview,applyAbsenceVariation
 };
})();
