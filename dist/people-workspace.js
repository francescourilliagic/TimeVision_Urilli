(() => {
// timevision-bridge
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

// app
const paths={home:'m3 10 9-7 9 7v10H3z M9 20v-7h6v7',clock:'M12 8v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2',receipt:'M5 3h14v18l-3-2-4 2-4-2-3 2z M9 7h6 M9 11h6 M9 15h3',briefcase:'M3 7h18v13H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3',users:'M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3 M13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 3a4 4 0 0 1 0 8 M22 21v-3a4 4 0 0 0-3-4',check:'m5 12 4 4L19 6',checklist:'M8 5h13 M8 12h13 M8 19h13 M2 5h1 M2 12h1 M2 19h1',file:'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h6',growth:'M4 20V4 M4 20h17 M7 15l5-6 4 3 5-8',help:'M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 18h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',close:'m6 6 12 12 M6 18 18 6',arrow:'M5 12h14 m-5-5 5 5-5 5',chevron:'m9 5 7 7-7 7',plus:'M12 5v14 M5 12h14',book:'M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1z M12 5v15',settings:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6',cup:'M6 3h12v5a6 6 0 0 1-12 0z M6 5H2v3a4 4 0 0 0 5 4 M18 5h4v3a4 4 0 0 1-5 4 M12 14v6 M7 21h10'};
function icon(n){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]||paths.file}"/></svg>`}
function hydrate(){document.querySelectorAll('.tv-hr [data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))}
let role='employee',page='home',section='',detail='',filter='all';

function heading(title,sub='',extra=''){
 return `<header class="intro"><div><h1>${title}</h1>${sub?'<p>'+sub+'</p>':''}</div>${extra}</header>`;
}
function actionRow(i,color,title,sub,end,href){return `<a class="action-row" href="#${href}"><span class="icon-tile ${color}">${icon(i)}</span><span class="row-content"><strong>${title}</strong><small>${sub}</small></span><span class="row-tail">${end}${icon('chevron')}</span></a>`}
function reviewList(){
 const rows=TimeVision.reviewRequests().filter(row=>managerBusinessUnit==='Business Central'&&(filter==='all'||row.status==='In approvazione'));
 return `<section class="panel portal-reviews"><h2>Richieste dal portale</h2>${rows.length?portalRows(rows.map(row=>actionRow('checklist','',portalEscape(row.type),portalEscape(row.summary),portalBadge(row.status,row.status==='In approvazione'?'amber':''),'approvazioni/'+row.kind+'/'+row.id))):portalEmpty('Nessuna richiesta in questa vista.')}</section>`;
}
function reviewDetail(kind,id){
 const row=managerBusinessUnit==='Business Central'?TimeVision.reviewRequests().find(item=>item.kind===kind&&item.id===id):null;
 return `${heading('Dettaglio richiesta','Vista Responsabile · dati locali')}${portalBack('approvazioni','Torna alle approvazioni')}${row?`<section class="panel portal-detail">
 <div class="section-line"><h2>${portalEscape(row.type)}</h2>${portalBadge(row.status,row.status==='In approvazione'?'amber':'')}</div>
 <p>Francesco Urilli · ${portalEscape(row.summary)}</p>${row.note?`<p class="portal-preserve">${portalEscape(row.note)}</p>`:''}
 ${row.reviewedAt?'<p>Decisione del responsabile · '+portalLabelDate(row.reviewedAt)+'</p>':''}
 ${row.reason?`<p>Motivo della decisione · ${portalEscape(row.reason)}</p>`:''}
 ${row.status==='In approvazione'?`<div class="portal-actions"><button type="button" class="primary" data-review-decision="approve">Approva</button><button type="button" class="outline" data-review-decision="reject">Respingi</button></div>`:''}</section>`:portalEmpty('La richiesta non è disponibile.')}`;
}

document.addEventListener('click',event=>{
 const decision=event.target.closest('[data-review-decision]')?.dataset.reviewDecision;
 if(role!=='manager' || !decision || page!=='approvazioni')return;
 const kind=section,id=detail,approve=decision==='approve';
 showPeopleForm(approve?'Conferma approvazione':'Motiva il rifiuto',approve?'<p class="portal-muted">La decisione aggiorna la richiesta nei dati locali del portale.</p>':'<label>Motivo<textarea name="reason" rows="4" required maxlength="500"></textarea></label>',
  approve?'Conferma approvazione':'Conferma rifiuto',async form=>{
   if(role!=='manager'||managerBusinessUnit!=='Business Central')throw Error('La richiesta appartiene a un’altra business unit.');
   const save=()=>TimeVision.decideReview(kind,id,approve,form.get('reason')||'');
   await (navigator.locks?.request('timevision-review',save)||Promise.resolve().then(save));
   return {message:approve?'Richiesta approvata.':'Richiesta respinta.'};
  });
});

// people-data
const portalPeople = [
 {id:'francesco',name:'Francesco Urilli',job:'Consulente Business Central',team:'Business Central',location:'Roma',manager:'giulia',level:'Consultant',skills:['Processi ERP','Business Central'],tint:0},
 {id:'giulia',name:'Giulia Rossi',job:'Responsabile Business Central',team:'Business Central',location:'Roma',manager:'bc-partner',level:'Manager',skills:['Delivery','Gestione progetti'],tint:1},
 {id:'luca',name:'Luca Bianchi',job:'Consulente funzionale',team:'Business Central',location:'Milano',manager:'bc-lead',level:'Consultant',skills:['Finance','Business Central'],tint:2},
 {id:'marco',name:'Marco Conti',job:'Sviluppatore ERP',team:'Business Central',location:'Milano',manager:'bc-lead',level:'Consultant',skills:['AL','Integrazioni'],tint:3},
 {id:'sara',name:'Sara De Luca',job:'Consulente junior',team:'Business Central',location:'Roma',manager:'bc-lead',level:'Junior',skills:['Test funzionali','Business Central'],tint:4},
 {id:'elena',name:'Elena Riva',job:'People Operations',team:'People',location:'Roma',manager:'ceo',level:'Manager',skills:['Onboarding','Formazione'],tint:2},
 {id:'davide',name:'Davide Costa',job:'Supporto IT',team:'IT',location:'Milano',manager:'cto',level:'Team Leader',skills:['Accessi','Dotazioni'],tint:1}
,
 {id:'ceo',name:'Valerio Bellandi',job:'CEO',team:'Direzione',location:'Milano',manager:null,level:'Senior Partner',skills:['Strategia','Governance'],tint:1},
 {id:'cto',name:'Irene Valenti',job:'CTO',team:'Direzione',location:'Bologna',manager:'ceo',level:'Partner',skills:['Architetture cloud','Innovazione'],tint:2},
 {id:'cfo',name:'Tommaso Guidi',job:'CFO',team:'Finance',location:'Milano',manager:'ceo',level:'Partner',skills:['Controllo di gestione','Budget'],tint:3},
 {id:'bc-partner',name:'Marta Sarti',job:'Partner Business Central',team:'Business Central',location:'Roma',manager:'ceo',level:'Partner',skills:['Delivery ERP','Presales'],tint:4},
 {id:'bc-lead',name:'Paolo Ferri',job:'Team Leader Business Central',team:'Business Central',location:'Bologna',manager:'giulia',level:'Team Leader',skills:['BC Operations','Pianificazione risorse'],tint:2},
 {id:'bc-analyst',name:'Alice Monti',job:'Experienced Analyst Business Central',team:'Business Central',location:'Bologna',manager:'bc-lead',level:'Experienced Analyst',skills:['BC Finance','Riconciliazioni'],tint:4},
 {id:'crm-manager',name:'Riccardo Valli',job:'Manager CRM',team:'CRM',location:'Milano',manager:'cto',level:'Manager',skills:['Dynamics 365 Sales','Customer Service'],tint:1},
 {id:'crm-lead',name:'Claudia Serra',job:'Team Leader CRM',team:'CRM',location:'Roma',manager:'crm-manager',level:'Team Leader',skills:['Dataverse','Customer Journey'],tint:2},
 {id:'crm-consultant',name:'Filippo Nardi',job:'Consulente CRM',team:'CRM',location:'Bologna',manager:'crm-lead',level:'Consultant',skills:['Dynamics 365 Sales','Modello di sicurezza'],tint:3},
 {id:'crm-analyst',name:'Beatrice Rosi',job:'Experienced Analyst CRM',team:'CRM',location:'Milano',manager:'crm-lead',level:'Experienced Analyst',skills:['Qualità dati','Gestione lead'],tint:4},
 {id:'crm-junior',name:'Diego Fonti',job:'Junior CRM',team:'CRM',location:'Roma',manager:'crm-lead',level:'Junior',skills:['Test CRM','Import dati'],tint:0},
 {id:'bi-manager',name:'Silvia Galli',job:'Manager Power BI',team:'Power BI',location:'Bologna',manager:'cto',level:'Manager',skills:['Data governance','Fabric'],tint:1},
 {id:'bi-lead',name:'Enrico Basile',job:'Team Leader Power BI',team:'Power BI',location:'Milano',manager:'bi-manager',level:'Team Leader',skills:['Modelli semantici','DAX'],tint:2},
 {id:'bi-consultant',name:'Viola Greco',job:'Consulente Power BI',team:'Power BI',location:'Roma',manager:'bi-lead',level:'Consultant',skills:['DAX','Power Query'],tint:4},
 {id:'bi-analyst',name:'Nicolò Rinaldi',job:'Experienced Analyst Power BI',team:'Power BI',location:'Bologna',manager:'bi-lead',level:'Experienced Analyst',skills:['KPI Finance','Visualizzazione dati'],tint:3},
 {id:'bi-junior',name:'Emma Pellegrini',job:'Junior Power BI',team:'Power BI',location:'Milano',manager:'bi-lead',level:'Junior',skills:['Power Query','Test report'],tint:0},
 {id:'lc-manager',name:'Federico Lotti',job:'Manager Low Code',team:'Low Code',location:'Roma',manager:'cto',level:'Manager',skills:['Power Platform','Governance ambienti'],tint:1},
 {id:'lc-lead',name:'Camilla Bruni',job:'Team Leader Low Code',team:'Low Code',location:'Bologna',manager:'lc-manager',level:'Team Leader',skills:['Power Apps','ALM'],tint:2},
 {id:'lc-consultant',name:'Leonardo Fabbri',job:'Consulente Low Code',team:'Low Code',location:'Milano',manager:'lc-lead',level:'Consultant',skills:['Power Automate','Dataverse'],tint:3},
 {id:'lc-analyst',name:'Arianna Vitale',job:'Experienced Analyst Low Code',team:'Low Code',location:'Roma',manager:'lc-lead',level:'Experienced Analyst',skills:['Process mining','Power Apps'],tint:4},
 {id:'lc-junior',name:'Gabriele Martini',job:'Junior Low Code',team:'Low Code',location:'Bologna',manager:'lc-lead',level:'Junior',skills:['Canvas apps','Test automazioni'],tint:0},
 {id:'procurement',name:'Diana Leoni',job:'Responsabile acquisti',team:'Procurement',location:'Milano',manager:'cfo',level:'Manager',skills:['Fornitori','Ordini'],tint:2},
 {id:'facilities',name:'Michele Riva',job:'Responsabile sedi',team:'Facilities',location:'Bologna',manager:'cfo',level:'Manager',skills:['Spazi','Sicurezza sedi'],tint:3}
];
const portalDocuments = [
 {id:'contract',title:'Contratto di lavoro',tab:'personali',type:'Rapporto di lavoro',file:'contratto-esempio.pdf',version:'1.0',date:'2026-09-01'},
 {id:'regulations',title:'Regolamento aziendale',tab:'aziendali',type:'Procedure interne',file:'regolamento-esempio.pdf',version:'2026',date:'2026-10-01',action:'read'},
 {id:'equipment',title:'Verbale di consegna dotazioni',tab:'personali',type:'Dotazioni IT',file:'dotazione-esempio.pdf',version:'1.0',date:'2026-11-11',action:'accept'},
 {id:'october',title:'Cedolino · Ottobre 2026',tab:'cedolini',type:'Cedolino',file:'cedolino-2026-10.pdf',version:'1.0',date:'2026-11-10'},
 {id:'september',title:'Cedolino · Settembre 2026',tab:'cedolini',type:'Cedolino',file:'cedolino-2026-09.pdf',version:'1.0',date:'2026-10-10'}
];
const portalOnboarding = [
 {id:'welcome',title:'Incontra il tuo referente',detail:'Fai un primo incontro con Giulia Rossi per concordare responsabilità e modalità di lavoro.'},
 {id:'profile',title:'Controlla il tuo profilo',detail:'Verifica nome e azienda dal profilo TimeVision.',href:'#profilo'},
 {id:'rules',title:'Leggi il regolamento aziendale',detail:'Apri il documento e registra la presa visione.',href:'#documenti/aziendali/regulations',document:'regulations'},
 {id:'it',title:'Verifica la consegna delle dotazioni',detail:'Confronta il materiale ricevuto con il verbale di consegna.',href:'#documenti/personali/equipment',document:'equipment'},
 {id:'course',title:'Completa la formazione iniziale',detail:'Segui i moduli introduttivi del percorso Business Central.',href:'#crescita/formazione/bc-foundations',course:'bc-foundations'}
];
const portalCourses = [
 {id:'bc-foundations',title:'Fondamenti di Business Central',type:'Percorso assegnato',due:'2026-12-15',
  lessons:[['processi','Processi ERP','Ripassa il ciclo acquisti e il ciclo vendite.'],['contabilita','Contabilità','Rivedi registrazioni, dimensioni e periodi contabili.'],['test','Test funzionali','Definisci dati, prerequisiti ed esito atteso per ogni caso.'],['rilascio','Preparazione al rilascio','Documenta validazione, rollback e consegna.']]},
 {id:'security',title:'Sicurezza digitale',type:'Percorso assegnato',due:'2026-12-04',
  lessons:[['accessi','Gestione degli accessi','Usa l’autenticazione a più fattori e segnala richieste di accesso inattese.'],['dati','Protezione dei dati','Condividi documenti attraverso i canali aziendali autorizzati.']]}
];
// Training preparation only: internal completion is not a Microsoft credential.
portalCourses.push(
 {id:'mb800',title:'MB-800 · Business Central Functional Consultant',type:'Preparazione esame Microsoft',due:'2026-12-18',lessons:[['finance','BC Finance','Configura contabilità generale, dimensioni, IVA e riconciliazioni bancarie su Generative Bionics · CL_2483.'],['operations','BC Operations','Verifica acquisti, magazzino e produzione sulla commessa 24/1183.'],['uat','Laboratorio UAT','Prepara test end-to-end con esiti e criteri di accettazione.']]},
 {id:'mb820',title:'MB-820 · Business Central Developer',type:'Preparazione esame Microsoft',due:'2026-12-21',lessons:[['al','Estensioni AL','Definisci tabelle, pagine ed eventi mantenendo il perimetro di una estensione.'],['api','API e integrazioni','Progetta API, gestione errori e autenticazione per integrazioni BC.'],['tests','Test e rilascio','Automatizza i test e documenta la pipeline di rilascio.']]},
 {id:'pl300',title:'PL-300 · Power BI Data Analyst',type:'Preparazione esame Microsoft',due:'2026-12-22',lessons:[['query','Power Query','Prepara dati Finance da Business Central e verifica qualità e granularità.'],['dax','Modello e DAX','Crea misure di margine e scostamento budget su un modello a stella.'],['rls','Sicurezza e distribuzione','Configura RLS per responsabile e verifica la distribuzione dei report.']]},
 {id:'pl400',title:'PL-400 · Power Platform Developer',type:'Preparazione esame Microsoft',due:'2026-12-23',lessons:[['dataverse','Dataverse','Progetta tabelle e ruoli di sicurezza per il processo richieste.'],['automate','Power Automate','Gestisci approvazioni, retry e idempotenza delle automazioni.'],['alm','ALM','Distribuisci soluzioni gestite tra sviluppo, test e produzione.']]},
 {id:'crm-lab',title:'Dynamics 365 CRM · Sales e Customer Service',type:'Laboratorio AGIC',due:'2026-12-17',lessons:[['sales','Pipeline Sales','Qualifica lead e opportunità e verifica la qualità dei dati cliente.'],['service','Customer Service','Configura code, SLA e regole di assegnazione dei casi.'],['security','Sicurezza CRM','Verifica business unit, team e privilegi Dataverse.']]}
);
const portalGoals = [
 {id:'finance2026',title:'Riconciliazioni Finance BC 2026',unit:'scenari',start:0,target:12,initial:8,due:'2026-12-18',description:'Validare contabilità, IVA e riconciliazioni su Generative Bionics · 24/1183.'},
 {id:'operations2026',title:'UAT Operations BC 2026',unit:'test',start:0,target:24,initial:18,due:'2026-12-22',description:'Coprire acquisti, magazzino e produzione con casi approvati dal referente di progetto.'},
 {id:'cases',title:'Documentare i casi di test BC',unit:'casi',start:4,target:16,initial:9,due:'2026-12-18',description:'Condividi nel team casi di test riutilizzabili per gli scenari di progetto.'},
 {id:'reviewtime',title:'Ridurre i tempi di revisione',unit:'giorni',start:10,target:6,initial:8,due:'2026-12-18',description:'Misura il tempo medio tra consegna del caso di test e chiusura della revisione.'}
];
const portalAssets = [
 {id:'laptop',title:'Notebook di lavoro',serial:'DEMO-NB-001',date:'2026-11-11'},
 {id:'headset',title:'Cuffie',serial:'DEMO-AU-002',date:'2026-11-11'},
 {id:'charger',title:'Alimentatore USB-C',serial:'DEMO-AL-003',date:'2026-11-11'}
];
const portalArticles = [
 {id:'hours',title:'Compilare la quindicina',category:'Timesheet',body:'Apri la quindicina, verifica i giorni lavorativi e registra le attività scegliendo cliente, commessa e task. Completa le note mancanti dal riepilogo, poi controlla e invia il periodo.',href:'#timesheet'},
 {id:'access',title:'Chiedere accesso a una commessa',category:'Commesse',body:'Apri Commesse e cerca le abilitazioni attive. Per accedere a una nuova commessa, crea una richiesta indicando cliente e progetto e segui lo stato dal portale.',href:'#commesse'},
 {id:'equipment',title:'Gestire la consegna delle dotazioni',category:'Supporto IT',body:'Controlla le dotazioni assegnate e consulta il verbale. Se trovi un dato errato, apri una richiesta di supporto indicando articolo e codice inventario.',href:'#servizi/dotazioni'}
];
const portalEvent = {title:'Incontro della community Business Central',date:'2026-12-10',time:'12:00',place:'Online',body:'Il team condivide un caso di test riutilizzabile e discute le novità del progetto.'};

// people
const peopleKey='timevision-people-demo-v1';
const newPeopleStore=()=>({
 documents:{},onboarding:['welcome'],lessons:{'bc-foundations':['processi','contabilita']},goals:{},
 meetings:[],tickets:[],bookings:[],punches:[],eventAttendance:false
});
function readPeopleStore(){
 try {
  const saved=JSON.parse(localStorage.getItem(peopleKey));
  return saved && saved.version===1 ? {...newPeopleStore(),...saved} : newPeopleStore();
 } catch {
  return newPeopleStore();
 }
}
let peopleStore=readPeopleStore();
const portalEscape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const portalDate=value=>new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'short',year:'numeric'}).format(new Date(value+'T12:00:00'));
const portalLabelDate=timestamp=>new Intl.DateTimeFormat('it-IT',{dateStyle:'short',timeStyle:'short'}).format(new Date(timestamp));
const portalBadge=(label,tone='')=>`<span class="badge ${tone}">${portalEscape(label)}</span>`;
const portalTabs=(root,items,active)=>`<nav class="portal-tabs" aria-label="Sezioni">${items.map(([id,label])=>`<a href="#${root}/${id}" ${active===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
const portalEmpty=message=>`<p class="portal-empty">${message}</p>`;
const portalBack=(href,label)=>`<a class="text-link portal-back" href="#${href}"><span aria-hidden="true">‹</span> ${label}</a>`;
const portalButton=(action,label,id='',style='outline')=>`<button class="${style}" type="button" data-people-action="${action}" data-people-id="${id}">${label}</button>`;
const portalProgress=(value,max,label)=>`<progress class="portal-progress" max="${max}" value="${value}" aria-label="${label}"></progress>`;
const portalPerson=id=>portalPeople.find(person=>person.id===id);
const portalInitials=name=>name.split(' ').slice(0,2).map(part=>part[0]).join('');
const portalAvatar=person=>`<span class="avatar portal-avatar tone-${person.tint}" aria-hidden="true">${portalInitials(person.name)}</span>`;
const portalRows=rows=>`<div class="rows">${rows.join('')}</div>`;
const portalSearch=(label,placeholder)=>`<label class="portal-search"><span>${label}</span><input type="search" data-people-search placeholder="${placeholder}" autocomplete="off"></label>`;
function setPeopleState(next,message){
 try {
  localStorage.setItem(peopleKey,JSON.stringify({...next,version:1}));
 } catch {
  window.dispatchEvent?.(new Event('timevision:save-error'));
  throw Error('Il browser non ha salvato la modifica. Verifica lo spazio disponibile e riprova.');
 }
 peopleStore=next;
 window.dispatchEvent?.(new Event('timevision:saved'));
 return message;
}
function updatePeopleState(mutate){
 // Re-read before writing, so separate open tabs can work from the latest saved demo state.
 const next=readPeopleStore();
 const message=mutate(next);
 return setPeopleState(next,message);
}
let peopleFeedbackTimer;
function peopleAnnounce(message){
 const feedback=document.querySelector('#people-feedback');
 clearTimeout(peopleFeedbackTimer);
 feedback.textContent=message;
 peopleFeedbackTimer=setTimeout(()=>{feedback.textContent='';},4500);
}
function peopleWorkspace(title,description,tabs,body){
 return `${heading(title,description)}${tabs}<div id="people-content" class="people-content">${body}</div>`;
}
function showPerson(person){
 if(!person)return portalEmpty('Questa scheda collega non è disponibile.');
 const manager=portalPerson(person.manager);
 const reports=portalPeople.filter(row=>row.manager===person.id);
 return `${portalBack('persone/directory','Torna alla directory')}<section class="panel people-profile">
 <div class="person-heading">${portalAvatar(person)}<div><h2>${person.name}</h2><p>${person.job}</p></div></div>
 <dl class="portal-fields"><div><dt>Team</dt><dd>${person.team}</dd></div><div><dt>Sede</dt><dd>${person.location}</dd></div><div><dt>Responsabile</dt><dd>${manager?`<a class="portal-inline-link" href="#persone/directory/${manager.id}">${manager.name}</a>`:'—'}</dd></div></dl>
 <h3>Competenze</h3><div class="portal-badges">${person.skills.map(skill=>portalBadge(skill)).join('')}</div>
 ${reports.length?`<h3>Riporti diretti</h3>${portalRows(reports.map(row=>actionRow('users','',row.name,row.job,'','persone/directory/'+row.id)))}`:''}</section>`;
}
function directory(){
 return `<section class="panel"><div class="section-line"><h2>Directory</h2>${portalBadge(portalPeople.length+' persone')}</div>
 <div class="portal-filters">${portalSearch('Cerca colleghi','Nome, ruolo o competenza')}
 <label>Team<select data-people-filter="team"><option value="">Tutti</option>${[...new Set(portalPeople.map(row=>row.team))].map(team=>`<option>${team}</option>`).join('')}</select></label>
 <label>Sede<select data-people-filter="location"><option value="">Tutte</option>${[...new Set(portalPeople.map(row=>row.location))].map(location=>`<option>${location}</option>`).join('')}</select></label></div>
 ${portalRows(portalPeople.map(row=>`<a class="action-row" data-people-result data-team="${row.team}" data-location="${row.location}" data-match="${row.name} ${row.job} ${row.skills.join(' ')}" href="#persone/directory/${row.id}">${portalAvatar(row)}<span class="row-content"><strong>${row.name}</strong><small>${row.job} · ${row.team} · ${row.location}</small></span>${icon('chevron')}</a>`))}
 <p class="portal-empty" data-people-no-results hidden>Nessun collega corrisponde ai filtri.</p></section>`;
}
function orgChart(){
 return `<section class="panel"><h2>Organigramma</h2><div class="portal-org">${portalPeople.filter(row=>!row.manager).map(lead=>{
  const reports=portalPeople.filter(row=>row.manager===lead.id);
  return `<details ${lead.id==='giulia'?'open':''}><summary>${lead.team} <small>${reports.length+1} ${reports.length?'persone':'persona'}</small></summary>
  ${portalRows([lead,...reports].map(row=>actionRow('users','',row.name,row.job,'','persone/directory/'+row.id)))}</details>`;
 }).join('')}</div></section>`;
}
function completedLessons(course,state=peopleStore){
 return course.lessons.filter(([id])=>state.lessons[course.id]?.includes(id)).length;
}
function onboardingComplete(item,state=peopleStore){
 if(item.document)return Boolean(receiptAt(documentInfo(item.document),state));
 if(item.course){
  const course=portalCourses.find(row=>row.id===item.course);
  return course && courseHasCertificate(course);
 }
 return state.onboarding.includes(item.id);
}
function onboarding(itemId){
 const completed=portalOnboarding.filter(item=>onboardingComplete(item)).length;
 const item=portalOnboarding.find(row=>row.id===itemId);
 if(item){
  return `${portalBack('persone/onboarding','Torna al percorso')}<section class="panel portal-detail"><div class="section-line"><h2>${item.title}</h2>${onboardingComplete(item)?portalBadge('Completata','green'):portalBadge('Da completare','amber')}</div><p>${item.detail}</p>
   <div class="portal-actions">${item.href?`<a class="outline" href="${item.href}">Apri risorsa</a>`:''}${!item.document&&!item.course&&!onboardingComplete(item)?portalButton('onboard','Segna come completata',item.id,'primary'):''}</div></section>`;
 }
 return `${employeeHireLinks()}<section class="panel"><div class="section-line"><h2>Il mio percorso</h2>${portalBadge(`${completed} di ${portalOnboarding.length} completate`)}</div>
 <p class="portal-muted">Referente <a class="portal-inline-link" href="#persone/directory/giulia">Giulia Rossi</a></p>${portalProgress(completed,portalOnboarding.length,'Avanzamento onboarding')}
 ${portalRows(portalOnboarding.map(item=>actionRow('checklist','',item.title,item.detail,portalBadge(onboardingComplete(item)?'Completata':'Da fare',onboardingComplete(item)?'green':'amber'),'persone/onboarding/'+item.id)))}</section>`;
}
function community(){
 return `<section class="panel portal-detail"><h2>${portalEvent.title}</h2><p>${portalDate(portalEvent.date)} · ${portalEvent.time} · ${portalEvent.place}</p><p>${portalEvent.body}</p>
 <div class="portal-actions">${peopleStore.eventAttendance?portalBadge('Partecipazione confermata','green'):''}${portalButton('event',peopleStore.eventAttendance?'Annulla partecipazione':'Partecipa','','primary')}</div></section>`;
}
function peoplePage(section,id){
 const tabs=[['directory','Directory'],['organigramma','Organigramma'],['onboarding','Onboarding'],['community','Community']];
 const active=tabs.some(([key])=>key===section)?section:'directory';
 const body={directory:()=>id?showPerson(portalPerson(id)):directory(),organigramma:()=>orgChart(id),onboarding:()=>onboarding(id),community}[active]();
 return peopleWorkspace('Persone','Colleghi, team e attività in azienda.',portalTabs('persone',tabs,active),body);
}
function documentState(doc){
 const entry=receiptAt(doc);
 if(entry)return portalBadge(doc.action==='read'?'Presa visione':'Confermato in demo','green');
 if(doc.action)return portalBadge(doc.action==='read'?'Da leggere':'Da confermare','amber');
 return portalBadge('Disponibile');
}
function documentsPage(section,id){
 const tabs=[['personali','Personali'],['aziendali','Aziendali'],['cedolini','Cedolini']];
 const active=tabs.some(([key])=>key===section)?section:'personali';
 const docs=portalDocuments.filter(doc=>doc.tab===active);
 const doc=docs.find(row=>row.id===id);
 if(id&&!doc)return suiteNoAccess();
 const version=doc&&activeVersion(doc),receipt=doc&&receiptAt(doc);
 const versionHistory=doc&&publishedVersions(doc);
 const body=doc?`${portalBack('documenti/'+active,'Torna ai documenti')}<section class="panel portal-detail">
 <div class="section-line"><h2>${doc.title}</h2>${documentState(doc)}</div>
 <dl class="portal-fields"><div><dt>Categoria</dt><dd>${doc.type}</dd></div><div><dt>Versione</dt><dd>${portalEscape(version.version)}</dd></div><div><dt>Data</dt><dd>${portalDate(version.date)}</dd></div></dl>
 <p>${version.base?'Facsimile PDF':'Documento PDF pubblicato da HR'}</p>
 <div class="portal-actions">${documentFile(doc,version)}${documentFile(doc,version,true)}
 ${doc.action&&!receipt?portalButton('document',doc.action==='read'?'Registra presa visione':'Conferma consegna',doc.id,'primary').replace('<button ','<button data-document-version="'+portalEscape(version.version)+'" '):''}</div>
 ${receipt?`<p class="portal-muted">Registrazione del ${portalLabelDate(receipt)} · versione ${portalEscape(version.version)}</p>`:''}
 ${doc.action==='accept'?'<p class="portal-muted">La conferma di consegna viene salvata nell’anteprima.</p>' :''}</section>${documentEnvelopes(doc)}${versionHistory.length>1?specialPanel('Storico versioni',suiteList(versionHistory.slice().reverse().map(item=>'<strong>Versione '+portalEscape(item.version)+'</strong><span>'+portalDate(item.date)+'</span>'+(receiptAt(doc,peopleStore,item.version)?portalBadge('Confermata','green'):'')+documentFile(doc,item)))):''}`:
 `<section class="panel"><h2>${tabs.find(([key])=>key===active)[1]}</h2>${portalRows(docs.map(doc=>actionRow('file','',doc.title,`${doc.type} · ${portalDate(doc.date)}`,documentState(doc),`documenti/${active}/${doc.id}`)))}</section>`;
 return peopleWorkspace('Documenti','Consulta documenti, procedure e cedolini dimostrativi.',portalTabs('documenti',tabs,active),body);
}
function training(id){
 const course=portalCourses.find(row=>row.id===id);
 if(!course)return `<section class="panel"><h2>La mia formazione</h2>${portalRows(portalCourses.map(item=>actionRow('book','',item.title,`${completedLessons(item)} di ${item.lessons.length} moduli · Scadenza ${portalDate(item.due)}`,portalBadge(item.type),'crescita/formazione/'+item.id)))}</section>`;
 const done=completedLessons(course);
 return `${portalBack('crescita/formazione','Torna alla formazione')}<section class="panel portal-detail">
 <div class="section-line"><h2>${course.title}</h2>${portalBadge(`${done} di ${course.lessons.length} moduli`)}</div>
 <p>Scadenza ${portalDate(course.due)}</p>${portalProgress(done,course.lessons.length,'Moduli completati')}
 <div class="portal-org">${course.lessons.map(([id,title,description])=>{
  const complete=peopleStore.lessons[course.id]?.includes(id);
  return `<details ${!complete&&course.lessons.find(([key])=>!peopleStore.lessons[course.id]?.includes(key))?.[0]===id?'open':''}><summary>${title} ${complete?portalBadge('Completato','green'):''}</summary><div class="portal-lesson"><p>${description}</p>
  ${complete?'':portalButton('lesson','Completa modulo',course.id+'|'+id,'primary')}</div></details>`;
 }).join('')}</div></section>`;
}
function goalValue(goal){return peopleStore.goals[goal.id]?.at(-1)?.value??goal.initial;}
const goalProgress=(goal,value)=>goal.start===goal.target?(value===goal.target?100:0):Math.max(0,(value-goal.start)/(goal.target-goal.start)*100);
function goals(id){
 const goal=portalGoals.find(row=>row.id===id);
 if(!goal)return `<section class="panel"><h2>I miei obiettivi</h2>${portalRows(portalGoals.map(row=>actionRow('growth','',row.title,`Scadenza ${portalDate(row.due)}`,portalBadge(percentLabel(goalProgress(row,goalValue(row)))),'crescita/obiettivi/'+row.id)))}</section>`;
 const value=goalValue(goal),progress=goalProgress(goal,value);
 return `${portalBack('crescita/obiettivi','Torna agli obiettivi')}<section class="panel portal-detail"><div class="section-line"><h2>${goal.title}</h2>${portalBadge(progress>=100?'Raggiunto':TimeVision.today>goal.due?'Scaduto':'In corso',progress>=100?'green':'')}</div>
 <p>${goal.description}</p><p>Scadenza ${portalDate(goal.due)}</p><dl class="portal-fields"><div><dt>Valore iniziale</dt><dd>${goal.start} ${goal.unit}</dd></div><div><dt>Valore attuale</dt><dd>${value} ${goal.unit}</dd></div><div><dt>Target</dt><dd>${goal.target} ${goal.unit}</dd></div></dl>
 ${portalProgress(Math.min(progress,100),100,'Avanzamento obiettivo')}<p>Avanzamento ${percentLabel(progress)}</p>
 ${portalButton('goal-form','Registra misura',goal.id,'primary')}
 <h3>Cronologia</h3><ul class="portal-history">${(peopleStore.goals[goal.id]||[]).slice().reverse().map(row=>`<li><strong>${row.value} ${goal.unit}</strong> · ${portalLabelDate(row.at)}${row.note?`<p>${portalEscape(row.note)}</p>`:''}</li>`).join('')}<li><strong>${goal.initial} ${goal.unit}</strong> · Misura dimostrativa iniziale</li></ul></section>`;
}
function meetings(id){
 const meeting=peopleStore.meetings.find(row=>row.id===id);
 if(meeting)return `${portalBack('crescita/incontri','Torna agli incontri')}<section class="panel portal-detail"><div class="section-line"><h2>1:1 con ${portalPerson(meeting.person).name}</h2>${portalBadge(meeting.closed?'Concluso':'Pianificato',meeting.closed?'green':'')}</div>
 <p>${portalDate(meeting.date)} · ${meeting.time}</p>${meeting.closed?'<h3>Punti da discutere</h3><p class="portal-preserve">'+portalEscape(meeting.agenda)+'</p>':'<div data-kokonut-save-status="original-editor" data-kokonut-meeting="'+portalEscape(meeting.id)+'"><p class="portal-preserve">'+portalEscape(meeting.agenda)+'</p></div>'}
 ${meeting.closed?'':portalButton('meeting-close','Concludi incontro',meeting.id,'primary')}</section>`;
 return `<section class="panel"><div class="section-line"><h2>I miei incontri</h2>${portalButton('meeting-form','Prepara 1:1','','primary')}</div>
 ${peopleStore.meetings.length?portalRows(peopleStore.meetings.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(row=>actionRow('users','','1:1 con '+portalPerson(row.person).name,`${portalDate(row.date)} · ${row.time}`,portalBadge(row.closed?'Concluso':'Pianificato'),'crescita/incontri/'+row.id))):portalEmpty('Nessun incontro pianificato.')}</section>`;
}
function growthPage(section,id){
 const tabs=[['formazione','Formazione'],['obiettivi','Obiettivi'],['competenze','Competenze'],['incontri','Incontri 1:1']];
 const active=tabs.some(([key])=>key===section)?section:'formazione';
 const body={formazione:training,obiettivi:goals,incontri:meetings,competenze:()=>`<section class="panel portal-detail"><h2>Le mie competenze</h2><p>${portalPerson('francesco').job}</p><ul class="portal-history"><li><strong>Processi ERP</strong><p>Attesa di ruolo: saper descrivere acquisti e vendite e identificarne le eccezioni.</p></li><li><strong>Business Central</strong><p>Attesa di ruolo: configurare e verificare i flussi concordati.</p><a class="text-link" href="#crescita/formazione/bc-foundations">Apri il percorso formativo ${icon('arrow')}</a></li></ul></section>`}[active](id);
 return peopleWorkspace('Crescita e obiettivi','Segui formazione, competenze e obiettivi di sviluppo.',portalTabs('crescita',tabs,active),body);
}
function tickets(id) {
 const ticket=peopleStore.tickets.find(row=>row.id===id);
 const manager=['manager','it'].includes(role);
 if(ticket)return `${portalBack('servizi/ticket','Torna alle richieste')}<section class="panel portal-detail">
 <div class="section-line"><h2>${portalEscape(ticket.title)}</h2>${portalBadge(ticket.status,ticket.status==='Risolto'?'green':'amber')}</div>
 <p>${portalEscape(ticket.category)} · ${portalLabelDate(ticket.created)} · ${portalEscape(ticket.reference)}</p><p class="portal-preserve">${portalEscape(ticket.description)}</p>
 <h3>Cronologia</h3><ul class="portal-history">${ticket.events.map(event=>`<li><strong>${portalEscape(event.label)}</strong> · ${portalLabelDate(event.at)}${event.note?`<p class="portal-preserve">${portalEscape(event.note)}</p>`:''}</li>`).join('')}</ul>
 <div class="portal-actions">${manager&&ticket.status==='Aperto'?portalButton('ticket-assign','Prendi in carico',ticket.id,'primary'):''}${manager&&ticket.status==='In lavorazione'?portalButton('ticket-resolve-form','Risolvi richiesta',ticket.id,'primary'):''}${ticket.status!=='Risolto'?portalButton('ticket-reply-form','Aggiungi risposta',ticket.id):''}</div></section>`;
 return `<section class="panel"><div class="section-line"><h2>${manager?'Coda assistenza demo':'Le mie richieste'}</h2>${manager?'':portalButton('ticket-form','Nuova richiesta','','primary')}</div>
 ${peopleStore.tickets.length?portalRows(peopleStore.tickets.slice().reverse().map(row=>actionRow('help','',portalEscape(row.title),`${portalEscape(row.category)} · ${portalEscape(row.reference)}`,portalBadge(row.status,row.status==='Risolto'?'green':'amber'),'servizi/ticket/'+row.id))):portalEmpty('Nessuna richiesta di supporto.')}</section>`;
}
function assets(id){
 const asset=portalAssets.find(row=>row.id===id);
 if(asset)return `${portalBack('servizi/dotazioni','Torna alle dotazioni')}<section class="panel portal-detail"><h2>${asset.title}</h2>
 <dl class="portal-fields"><div><dt>Inventario</dt><dd>${asset.serial}</dd></div><div><dt>Consegna</dt><dd>${portalDate(asset.date)}</dd></div><div><dt>Assegnato a</dt><dd>Francesco Urilli</dd></div></dl>
 <div class="portal-actions"><a class="outline" href="#documenti/personali/equipment">Apri verbale di consegna</a>${portalButton('ticket-form','Chiedi assistenza',asset.id)}</div></section>`;
 return `<section class="panel"><h2>Le mie dotazioni</h2>${portalRows(portalAssets.map(row=>actionRow('briefcase','',row.title,row.serial,portalBadge('In dotazione'),'servizi/dotazioni/'+row.id)))}</section>`;
}
function handbook(id){
 const item=portalArticles.find(row=>row.id===id);
 if(item)return `${portalBack('servizi/procedure','Torna alle procedure')}<section class="panel portal-detail"><h2>${item.title}</h2><p>${item.category} · Versione 1</p><p>${item.body}</p><a class="outline" href="${item.href}">Vai alla funzione</a></section>`;
 return `<section class="panel"><h2>Procedure</h2><div class="portal-filters">${portalSearch('Cerca una procedura','Titolo o argomento')}</div>${portalRows(portalArticles.map(row=>`<div data-people-result data-match="${row.title} ${row.category}">${actionRow('book','',row.title,row.category,'','servizi/procedure/'+row.id)}</div>`))}<p class="portal-empty" data-people-no-results hidden>Nessuna procedura corrisponde alla ricerca.</p></section>`;
}
function servicesPage(section,id){
 const tabs=[['ticket','Assistenza'],['dotazioni','Dotazioni'],['spazi','Sale e scrivanie'],['procedure','Procedure']];
 const active=tabs.some(([key])=>key===section)?section:'ticket';
 const visible=tabs.filter(([target])=>canOpenBase('servizi',target));
 return peopleWorkspace('Servizi e supporto','Richieste di assistenza, strumenti e procedure di lavoro.',portalTabs('servizi',visible,active),{ticket:tickets,dotazioni:assets,spazi:spaces,procedure:handbook}[active](id));
}
const peoplePages={persone:peoplePage,documenti:documentsPage,crescita:growthPage,servizi:servicesPage};

function filterPeople(){
 const root=document.querySelector('#people-content');
 const normalize=value=>value.toLocaleLowerCase('it').normalize('NFD').replace(/\p{Diacritic}/gu,'');
 const words=normalize(root.querySelector('[data-people-search]')?.value||'').trim().split(/\s+/);
 const filters=[...root.querySelectorAll('[data-people-filter]')];
 let shown=0;
 for(const node of root.querySelectorAll('[data-people-result]')){
  node.hidden=!(words.every(word=>normalize(node.dataset.match).includes(word))&&filters.every(filter=>!filter.value||node.dataset[filter.dataset.peopleFilter]===filter.value));
  if(!node.hidden)shown++;
 }
 root.querySelector('[data-people-no-results]').hidden=shown>0;
}
document.addEventListener('input',event=>{if(event.target.matches('[data-people-search]'))filterPeople();});
document.addEventListener('change',event=>{if(event.target.matches('[data-people-filter]'))filterPeople();});

const peopleDialog=document.querySelector('#people-dialog');
const peopleForm=document.querySelector('#people-form');
let peopleDialogSubmit=null;
function showPeopleForm(title,fields,label,save){
 peopleDialog.querySelector('h2').textContent=title;
 peopleForm.querySelector('.portal-form-fields').innerHTML=fields;
 peopleForm.querySelector('[type="submit"]').textContent=label;
 peopleForm.querySelector('.portal-error').textContent='';
 peopleDialogSubmit=save;
 peopleDialog.showModal();
}
function refreshPeople(message,selector){
 render();
 const target=(selector && document.querySelector(selector)) || document.querySelector('#people-content h2,.portal-detail h2');
 if(target){
  if(target.tagName==='H2')target.tabIndex=-1;
  target.focus({preventScroll:true});
 }
 peopleAnnounce(message);
}
function savePeopleAndOpen(mutate,path){
 const message=updatePeopleState(mutate);
 return {message,path};
}
function configurePeopleForm(action,id){
 if(action==='goal-form'){
  const goal=portalGoals.find(row=>row.id===id);
  showPeopleForm('Registra misura',`<label>Valore misurato (${goal.unit})<input type="number" name="value" required min="0" step="${goal.unit==='casi'?'1':'0.01'}" value="${goalValue(goal)}"></label><label>Nota facoltativa<textarea name="note" maxlength="500" rows="3"></textarea></label>`,'Salva misura',form=>savePeopleAndOpen(next=>{
   (next.goals[id]||=[]).push({value:Number(form.get('value')),note:form.get('note').trim(),at:new Date().toISOString()});
   return 'Misura salvata.';
  }));
 }
 if(action==='meeting-form'){
  const options=portalPeople.filter(row=>row.id!=='francesco').map(row=>`<option value="${row.id}">${row.name}</option>`).join('');
  showPeopleForm('Prepara incontro 1:1',`<label>Collega<select name="person" required><option value="">Scegli una persona</option>${options}</select></label><div class="portal-form-pair"><label>Data<input type="date" name="date" min="${TimeVision.today}" required></label><label>Ora<input type="time" name="time" required></label></div><label>Punti da discutere<textarea name="agenda" required maxlength="1000" rows="4"></textarea></label>`,'Salva incontro',form=>{
   const meetingId=crypto.randomUUID();
   return savePeopleAndOpen(next=>{
    const agenda=form.get('agenda').trim();
    if(!agenda)throw Error('Inserisci almeno un punto da discutere.');
    const date=form.get('date'),time=form.get('time');
    if(next.meetings.some(row=>!row.closed&&row.date===date&&row.time===time))throw Error('Hai già un incontro pianificato a quest’ora.');
    next.meetings.push({id:meetingId,person:form.get('person'),date,time,agenda,closed:false});
    return 'Incontro salvato nel portale demo.';
   },'crescita/incontri/'+meetingId);
  });
 }
 if(action==='ticket-form'){
  const asset=portalAssets.find(row=>row.id===id);
  showPeopleForm('Nuova richiesta di assistenza',`<label>Categoria<select name="category" required><option value="">Scegli categoria</option><option ${asset?'selected':''}>Dotazioni</option><option>Accessi e applicazioni</option><option>Portale TimeVision</option></select></label>
  <label>Oggetto<input name="title" maxlength="100" required value="${asset?'Assistenza · '+asset.title:''}"></label><label>Descrizione<textarea name="description" maxlength="1500" rows="4" required>${asset?'Dotazione '+asset.serial+'\n':''}</textarea></label>`,'Crea richiesta',form=>{
   const ticketId=crypto.randomUUID();
   return savePeopleAndOpen(next=>{
    const title=form.get('title').trim(),description=form.get('description').trim();
    if(!title || !description)throw Error('Compila oggetto e descrizione.');
    const created=new Date().toISOString(),reference='IT-'+String(next.tickets.length+1).padStart(3,'0');
    next.tickets.push({id:ticketId,title,description,reference,category:form.get('category'),created,status:'Aperto',events:[{label:'Richiesta creata',at:created}]});
    return 'Richiesta '+reference+' creata nella coda demo.';
   },'servizi/ticket/'+ticketId);
  });
 }
 if(action==='ticket-reply-form'||action==='ticket-resolve-form'){
  const resolve=action==='ticket-resolve-form';
  showPeopleForm(resolve?'Risolvi richiesta':'Aggiungi risposta',`<label>${resolve?'Esito':'Risposta'}<textarea name="note" maxlength="1500" rows="4" required></textarea></label>`,resolve?'Registra risoluzione':'Salva risposta',form=>savePeopleAndOpen(next=>{
   const ticket=next.tickets.find(row=>row.id===id);
   if(!ticket||ticket.status==='Risolto'||(resolve&&(!['manager','it'].includes(role)||ticket.status!=='In lavorazione')))throw Error('Lo stato è cambiato. Riapri la richiesta.');
   const note=form.get('note').trim();
   if(!note)throw Error('Inserisci un testo.');
   if(resolve)ticket.status='Risolto';
   ticket.events.push({label:resolve?'Richiesta risolta':['manager','it'].includes(role)?'Risposta assistenza':'Risposta dipendente',note,at:new Date().toISOString()});
   return resolve?'Richiesta risolta.':'Risposta salvata.';
  }));
 }
}
function applyPeopleAction(action,id,expectedVersion){
 const now=new Date().toISOString();
 return updatePeopleState(next=>{
  switch(action){
   case 'onboard':
    if(!next.onboarding.includes(id))next.onboarding.push(id);
    return 'Attività di onboarding completata.';
   case 'event':
    next.eventAttendance=!next.eventAttendance;
    return next.eventAttendance?'Partecipazione confermata.':'Partecipazione annullata.';
   case 'document': {
    const doc=documentInfo(id),version=doc&&activeVersion(doc).version;
    if(role!=='employee'||!doc?.action||version!==expectedVersion)throw Error('Il documento è cambiato. Riapri la versione attuale.');
    if(!receiptAt(doc,next,version)){
     const ledger=next.documentReceipts||={};
     (ledger[id]||=[]).push({person:'francesco',version,at:now});
     if(version===doc.version)next.documents[id] ||= now;
    }
    return 'Conferma registrata nel portale demo.';
   }
   case 'lesson': {
    const [course,lesson]=id.split('|');
    const lessons=next.lessons[course] ||= [];
    if(!lessons.includes(lesson))lessons.push(lesson);
    return 'Modulo completato.';
   }
   case 'meeting-close': {
    const meeting=next.meetings.find(row=>row.id===id);
    if(!meeting||meeting.closed)throw Error('L’incontro è già concluso.');
    meeting.closed=true;
    return 'Incontro concluso.';
   }
   case 'ticket-assign': {
    const ticket=next.tickets.find(row=>row.id===id);
    if(!['manager','it'].includes(role)||!ticket||ticket.status!=='Aperto')throw Error('La richiesta non è più disponibile per la presa in carico.');
    ticket.status='In lavorazione';
    ticket.events.push({label:'Presa in carico dall’assistenza demo',at:now});
    return 'Richiesta presa in carico.';
   }
   default: throw Error('Azione non disponibile.');
  }
 });
}
document.addEventListener('click',event=>{
 const control=event.target.closest('[data-people-action]');
 if(!control)return;
 const {peopleAction:action,peopleId:id}=control.dataset;
 try{
  if(action.endsWith('-form'))configurePeopleForm(action,id);
  else refreshPeople(applyPeopleAction(action,id,control.dataset.documentVersion),`[data-people-action="${action}"][data-people-id="${id}"]`);
 }catch(error){peopleAnnounce(error.message);}
});
peopleForm.addEventListener('submit',async event=>{
 event.preventDefault();
 try{
  const submit=peopleForm.querySelector('[type="submit"]');
  if(submit.disabled)return;
  submit.disabled=true;
  let result;try{result=await peopleDialogSubmit(new FormData(peopleForm));}finally{submit.disabled=false;}
  const {message,path}=result;
  peopleDialog.close();
  if(path)location.hash=path;
  else refreshPeople(message);
  if(path)peopleAnnounce(message);
 }catch(error){peopleForm.querySelector('.portal-error').textContent=error.message;}
});
peopleDialog.querySelectorAll('[data-people-cancel]').forEach(button=>button.addEventListener('click',()=>peopleDialog.close()));
window.addEventListener('storage',event=>{
 if(event.key!==peopleKey)return;
 peopleStore=readPeopleStore();
 if(peoplePages[page]&&!peopleDialog.open)render();
});

// Narrow bridge for the original Kokonut editor: only personal open meetings.
window.TimeVisionKokonutMeetings={
 read(id){if(role!=='employee')return null;const item=readPeopleStore().meetings.find(row=>row.id===id);return item?{agenda:item.agenda,closed:item.closed}:null;},
 save(id,text){
  if(role!=='employee')throw Error('Apri l’incontro dalla tua vista dipendente.');
  if(!String(text).trim()||text.length>1000)throw Error('Inserisci da 1 a 1000 caratteri nei punti da discutere.');
  updatePeopleState(next=>{const item=next.meetings.find(row=>row.id===id);if(!item||item.closed)throw Error('L’incontro è concluso o non è più disponibile.');item.agenda=text;return 'Punti da discutere salvati.';});
 }
};

// operations
const presenceTransitions={
 'In servizio':[['pause','Inizia pausa'],['out','Registra uscita']],
 'In pausa':[['resume','Riprendi lavoro']],
 'Fuori servizio':[['in','Registra entrata']]
};
const presenceLabels={in:'Entrata',pause:'Inizio pausa',resume:'Fine pausa',out:'Uscita'};
const localPortalDay=date=>{
 const parts=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const part=type=>parts.find(item=>item.type===type).value;
 return [part('year'),part('month'),part('day')].join('-');
};
function presenceStatus(punches){
 const last=punches.at(-1)?.type;
 return last==='pause'?'In pausa':last==='in'||last==='resume'?'In servizio':'Fuori servizio';
}
function savePunch(type){
 return updatePeopleState(next=>{
  const state=presenceStatus(next.punches);
  if(!presenceTransitions[state].some(([action])=>action===type))throw Error('Lo stato della timbratura è cambiato.');
  const now=new Date();
  if(next.punches.length&&now<new Date(next.punches.at(-1).at))throw Error('L’orario attuale precede l’ultima timbratura.');
  next.punches.push({type,at:now.toISOString()});
  return presenceLabels[type]+' registrata.';
 });
}
const romeHourMinute=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit'});
const romeOffset=new Intl.DateTimeFormat('en',{timeZone:'Europe/Rome',timeZoneName:'longOffset'});
function correctedPunches(rows,state){
 const changes=new Map(ownRecords('rettifiche-presenza',state).filter(row=>row.status==='Accolta').reverse()
  .map(row=>[row.data.punchKey,row.data.correctedAt]));
 return rows.map(raw=>({...raw,originalAt:raw.at,at:changes.get(raw.type+'|'+raw.at)||raw.at}));
}
function revisedPunch(d,type,state){
 const punches=correctedPunches(peopleStore.punches,state);
 const matches=punches.map((event,index)=>({event,index})).filter(({event})=>{
  const time=new Date(event.at);
  return localPortalDay(time)===d.date&&romeHourMinute.format(time)===d.before&&presenceLabels[event.type]===type;
 });
 if(matches.length!==1)throw Error('L’orario deve identificare una registrazione univoca del registro.');
 const {event,index}=matches[0];
 const offset=romeOffset.formatToParts(new Date(event.at)).find(part=>part.type==='timeZoneName').value.replace('GMT','')||'Z';
 const next=new Date(d.date+'T'+d.after+':00'+offset);
 if(!Number.isFinite(next.getTime())||localPortalDay(next)!==d.date||romeHourMinute.format(next)!==d.after)throw Error('Orario non valido per il fuso di Roma.');
 if(next>new Date())throw Error('La rettifica non può indicare un orario futuro.');
 if((punches[index-1]&&next<=new Date(punches[index-1].at))||(punches[index+1]&&next>=new Date(punches[index+1].at)))throw Error('La rettifica altera l’ordine delle timbrature.');
 return {punchKey:event.type+'|'+event.originalAt,correctedAt:next.toISOString()};
}
function presencePage(){
 const punches=correctedPunches(peopleStore.punches,readSuite()),state=presenceStatus(punches);
 const today=localPortalDay(new Date());
 const displayTime=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'medium'});
 const netMs=punches.reduce((sum,row,index)=>{
  if(row.type!=='out'&&row.type!=='pause')return sum;
  const previous=punches[index-1];
  if(!previous)return sum;
  const start=new Date(previous.at),end=new Date(row.at);
  if(localPortalDay(end)!==today)return sum;
  return sum+Math.max(0,end-start);
 },0);
 const minutes=Math.floor(netMs/60000);
 return peopleWorkspace('Presenze','Registra entrata, pausa e uscita nella demo locale.','',`<section class="panel portal-detail"><div class="section-line"><h2>Timbratura</h2>${portalBadge(state,state==='In servizio'?'green':'')}</div>
 <p>${portalDate(today)} · Fuso orario di Roma</p><div class="portal-actions">${presenceTransitions[state].map(([type,title])=>`<button class="outline" type="button" data-punch="${type}">${title}</button>`).join('')}</div></section>
 <section class="panel portal-reviews"><div class="section-line"><h2>Registro presenze</h2>${portalBadge(`${Math.floor(minutes/60)} h ${minutes%60} min chiusi oggi`)}</div>
 ${punches.length?`<ul class="portal-history">${punches.slice().reverse().map(row=>`<li><strong>${presenceLabels[row.type]}</strong> · ${displayTime.format(new Date(row.at))}${row.originalAt!==row.at?' · Rettifica approvata':''}</li>`).join('')}</ul>`:portalEmpty('Nessuna timbratura registrata.')}
 <p class="portal-muted">Le timbrature sono salvate nel browser. Per imputare ore a cliente e commessa, apri il <a class="portal-inline-link" href="#timesheet">Timesheet</a>.</p></section>`);
}
const portalSpaces=[
 {id:'bologna-torri',name:'Sala Due Torri',place:'Bologna',capacity:10,equipment:'Schermo, videocamera e lavagna'},
 {id:'bologna-portici',name:'Scrivania Portici',place:'Bologna',capacity:1,equipment:'Monitor e docking station'},
 {id:'roma-atlas',name:'Sala Atlas',place:'Roma',capacity:6,equipment:'Schermo e videocamera'},
 {id:'roma-aurora',name:'Scrivania Aurora',place:'Roma',capacity:1,equipment:'Monitor e docking station'},
 {id:'milano-darsena',name:'Sala Darsena',place:'Milano',capacity:8,equipment:'Schermo e lavagna'},
 {id:'milano-isola',name:'Scrivania Isola',place:'Milano',capacity:1,equipment:'Monitor e docking station'}
];
const bookingActor=()=>role==='employee'?'francesco':role;
const bookingOwner=row=>row.owner||'francesco';
function lockedBooking(mutate,path){
 const save=()=>savePeopleAndOpen(mutate,path);
 return navigator.locks?.request('timevision-spazi',save)||Promise.resolve().then(save);
}
function spaces(id){
 const mine=peopleStore.bookings.filter(row=>bookingOwner(row)===bookingActor());
 const booking=(role==='facilities'?peopleStore.bookings:mine).find(row=>row.id===id);
 if(booking){
  const room=portalSpaces.find(row=>row.id===booking.space);
  return `${portalBack('servizi/spazi','Torna alle prenotazioni')}<section class="panel portal-detail"><div class="section-line"><h2>${room.name}</h2>${portalBadge(booking.cancelled?'Annullata':'Prenotata',booking.cancelled?'':'green')}</div>
  <p>${room.place} · ${portalDate(booking.date)} · ${booking.start}–${booking.end}</p><p>${room.equipment}</p>
  ${booking.cancelled||bookingOwner(booking)!==bookingActor()?'':`<button class="outline" data-booking-cancel="${booking.id}">Annulla prenotazione</button>`}</section>`;
 }
 return `<section class="panel portal-detail"><div class="section-line"><h2>Sale e scrivanie</h2><button type="button" class="primary" data-booking-create>Prenota spazio</button></div>
 ${portalRows(portalSpaces.map(room=>`<div class="action-row"><span class="row-content"><strong>${room.name}</strong><small>${room.place} · ${room.equipment}</small></span>${portalBadge(room.capacity===1?'1 posto':room.capacity+' posti')}</div>`))}
 </section><section class="panel portal-reviews"><h2>Le mie prenotazioni</h2>${mine.length?portalRows(mine.slice().reverse().map(row=>{
  const room=portalSpaces.find(item=>item.id===row.space);
  return actionRow('calendar','',room.name,portalDate(row.date)+' · '+row.start+'–'+row.end,portalBadge(row.cancelled?'Annullata':'Prenotata',row.cancelled?'':'green'),'servizi/spazi/'+row.id);
 })):portalEmpty('Nessuna prenotazione.')}</section>`;
}
function showBookingForm(){
 const today=localPortalDay(new Date());
 const options=portalSpaces.map(room=>`<option value="${room.id}">${room.place} · ${room.name}</option>`).join('');
 showPeopleForm('Prenota spazio',`<label>Spazio<select name="space" required><option value="">Scegli sala o scrivania</option>${options}</select></label>
 <label>Data<input type="date" name="date" required min="${today}"></label>
 <div class="portal-form-pair"><label>Dalle<input name="start" type="time" required></label><label>Alle<input name="end" type="time" required></label></div>`,'Conferma prenotazione',form=>{
  const {space,date,start,end}=Object.fromEntries(form),id=crypto.randomUUID();
  return lockedBooking(next=>{
   if(date<localPortalDay(new Date())||end<=start)throw Error('Scegli un orario finale successivo all’inizio e una data valida.');
   if(!portalSpaces.some(item=>item.id===space))throw Error('Seleziona uno spazio disponibile.');
   const overlaps=next.bookings.filter(row=>!row.cancelled&&row.date===date&&start<row.end&&row.start<end);
   if(overlaps.some(row=>bookingOwner(row)===bookingActor()))throw Error('Hai già una prenotazione in questa fascia. Scegli un altro orario.');
   if(overlaps.some(row=>row.space===space)){
    const free=portalSpaces.filter(item=>!overlaps.some(row=>row.space===item.id)).map(item=>item.name);
    throw Error('Spazio occupato.'+(free.length?' Disponibili in questa fascia: '+free.join(', ')+'.':' Scegli un altro orario.'));
   }
   next.bookings.push({id,owner:bookingActor(),space,date,start,end,cancelled:false});
   return 'Prenotazione salvata nel portale demo.';
  },'servizi/spazi/'+id);
 });
}
document.addEventListener('click',event=>{
 const punch=event.target.closest('[data-punch]')?.dataset.punch;
 const booking=event.target.closest('[data-booking-cancel]')?.dataset.bookingCancel;
 try {
  if(punch)refreshPeople(savePunch(punch));
  if(event.target.closest('[data-booking-create]'))showBookingForm();
  if(booking)showPeopleForm('Annulla prenotazione','<p class="portal-muted">Lo spazio tornerà disponibile nella demo.</p>','Conferma annullamento',()=>lockedBooking(next=>{
   const row=next.bookings.find(item=>item.id===booking);
   if(!row||bookingOwner(row)!==bookingActor()||row.cancelled)throw Error('La prenotazione è già annullata.');
   row.cancelled=true;
   return 'Prenotazione annullata.';
  }));
 }catch(error){peopleAnnounce(error.message);}
});
peoplePages.presenze=presencePage;

// chargeability
const chargeTarget = 85;
const referenceYear = Number(TimeVision.today.slice(0,4));
let chargeYear = referenceYear;
let chargeMonth = Number(TimeVision.today.slice(5,7))-1;
const chargeNumber = new Intl.NumberFormat('it-IT',{maximumFractionDigits:2});
const chargeMonthName = (month,style='long') => new Intl.DateTimeFormat('it-IT',{month:style}).format(new Date(referenceYear,month,1));
const percentLabel = value => value===null ? '—' : chargeNumber.format(value)+'%';
const hoursLabel = value => chargeNumber.format(value)+' h';

function chargeability(){
 const report=TimeVision.chargeability(chargeYear);
 const {annual,months}=report;
 const month=months[chargeMonth];
 const years=new Set([referenceYear,referenceYear-1,chargeYear,...TimeVision.snapshot().entries.map(e=>Number(e.date?.slice(0,4))).filter(y=>y>=1900&&y<=9999)]);
 const gap=annual.percent===null?null:Math.round((annual.percent-chargeTarget)*100)/100;
 return `<section class="panel charge-panel" aria-labelledby="charge-title">
 <div class="section-line"><h2 id="charge-title">Chargeability</h2><select id="charge-year" aria-label="Anno chargeability">${[...years].sort((a,b)=>b-a).map(year=>`<option${year===chargeYear?' selected':''}>${year}</option>`).join('')}</select></div>
 <div class="charge-kpis"><div><span>Chargeability annua</span><strong data-annual-rate>${percentLabel(annual.percent)}</strong></div><div><span>Obiettivo annuo</span><strong>${percentLabel(chargeTarget)}</strong></div></div>
 <p class="charge-gap">${gap===null?'Nessuna ora classificata nell’anno.':gap===0?'Obiettivo raggiunto.':`${chargeNumber.format(Math.abs(gap))} punti percentuali ${gap<0?'all’obiettivo':'sopra l’obiettivo'}`}</p>
 <h3>Andamento mensile</h3>
 ${chargeChart(months)}
 <div class="charge-legend"><span><i></i>Chargeable</span><span><i></i>Non chargeable</span></div>
 <div class="charge-month-control"><button type="button" data-charge-step="-1" aria-label="Mese precedente" ${chargeMonth===0?'disabled':''}>‹</button><label><span class="portal-sr-only">Mese chargeability</span><select id="charge-month">${months.map((_,i)=>`<option value="${i}" ${i===chargeMonth?'selected':''}>${chargeMonthName(i)} ${chargeYear}</option>`).join('')}</select></label><button type="button" data-charge-step="1" aria-label="Mese successivo" ${chargeMonth===11?'disabled':''}>›</button></div>
 <div class="charge-values" aria-live="polite" aria-atomic="true">
  <div><span>Chargeable</span><strong>${month.classified?hoursLabel(month.chargeable):'—'}</strong><small>${percentLabel(month.percent)}</small></div>
  <div><span>Non chargeable</span><strong>${month.classified?hoursLabel(month.nonChargeable):'—'}</strong><small>${percentLabel(month.percent===null?null:(10000-Math.round(month.percent*100))/100)}</small></div>
 </div>
 ${month.percent===null?'<p class="charge-note">Nessuna ora classificata per questo mese.</p>':''}
 ${annual.unclassified?`<p class="charge-note">Ore da classificare: ${hoursLabel(month.unclassified)} nel mese, ${hoursLabel(annual.unclassified)} nell’anno.</p>`:''}
 ${page==='statistiche'?'':`<a class="text-link charge-link" href="#statistiche">Dettaglio ore ${icon('arrow')}</a>`}
 </section>`;
}

function chargeChart(months){
 const x=i=>i*20,y=p=>100-p;
 const categoryValue=(month,key)=>key==='chargeable'?month.percent:100-month.percent;
 const plot=key=>{
  let path='',connected=false;
  for(const [i,month] of months.entries()){
   if(month.percent===null){connected=false;continue;}
   path+=`${connected?'L':'M'} ${x(i)} ${y(categoryValue(month,key))} `;
   connected=true;
  }
  return `<path class="charge-series ${key}" d="${path}"/>`;
 };
 return `<div class="charge-plot" aria-hidden="true">
 <div class="charge-y-labels"><span>100%</span><span>50%</span><span>0%</span></div>
 <div class="charge-plot-area"><svg viewBox="0 0 220 100" preserveAspectRatio="none">
 ${[100,50,0].map(v=>`<line class="charge-gridline" x1="0" x2="220" y1="${y(v)}" y2="${y(v)}"/>`).join('')}
 <line class="charge-target-line" x1="0" x2="220" y1="${y(chargeTarget)}" y2="${y(chargeTarget)}"/>
 <line class="charge-cursor" x1="${x(chargeMonth)}" x2="${x(chargeMonth)}" y1="0" y2="100"/>
 ${plot('chargeable')}${plot('nonChargeable')}</svg>
 ${['chargeable','nonChargeable'].flatMap(key=>months.map((month,index)=>month.percent===null?'':`<span class="charge-point ${key} ${index===chargeMonth?'selected':''}" style="left:${index/11*100}%;top:${y(categoryValue(month,key))}%"></span>`)).join('')}
 <div class="charge-hit">${months.map((_,i)=>`<span data-charge-point="${i}" title="${chargeMonthName(i)} · ${percentLabel(months[i].percent)}"></span>`).join('')}</div>
 <div class="charge-x-labels">${months.map((_,i)=>i%2===0?`<span style="left:${i/11*100}%">${chargeMonthName(i,'short').replace('.','')}</span>`:'').join('')}</div>
 </div></div>`;
}

function chargeabilityPage(){
 const {months,annual}=TimeVision.chargeability(chargeYear);
 const month=months[chargeMonth];
 const category={chargeable:'Chargeable',nonChargeable:'Non chargeable',unclassified:'Da classificare'};
 return `${heading('Ore e chargeability','Analisi delle ore registrate nel Timesheet.')}
 <div class="charge-detail-layout">${chargeability()}<section class="panel portal-table-panel"><div class="section-line"><h2>Ore per commessa</h2><span class="badge">${chargeMonthName(chargeMonth)} ${chargeYear}</span></div>
 ${month.projects.length?`<div class="table-wrap" tabindex="0" aria-label="Ore per commessa"><table><thead><tr><th>Commessa</th><th>Classificazione</th><th class="numeric">Ore</th></tr></thead><tbody>${month.projects.slice().sort((a,b)=>b.hours-a.hours).map(row=>`<tr><th scope="row"><a class="portal-inline-link" href="#timesheet/${portalEscape(row.firstDay)}">${portalEscape(row.project)}</a><small>${portalEscape(row.client)}</small></th><td>${category[row.category]}</td><td class="numeric">${hoursLabel(row.hours)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="portal-empty">Nessuna attività registrata per questo mese.</p>'}
 <p class="page-info">Calcolo dimostrativo dalle ore del Timesheet. La percentuale divide le ore chargeable per le ore di lavoro classificate. Le ore su clienti esterni sono chargeable. Le ore AGIC e le assenze approvate sono non chargeable. Le ore del periodo aperto sono provvisorie.</p></section></div>
 <section class="panel portal-table-panel charge-annual"><h2>Riepilogo per mese · ${chargeYear}</h2><div class="table-wrap" tabindex="0" aria-label="Riepilogo per mese"><table><thead><tr><th>Mese</th><th class="numeric">Chargeable</th><th class="numeric">Non chargeable</th><th class="numeric">Da classificare</th><th class="numeric">Chargeability</th></tr></thead><tbody>
 ${months.map((m,i)=>`<tr><th scope="row"><button class="portal-inline-link" data-charge-table="${i}" aria-pressed="${i===chargeMonth}">${chargeMonthName(i)}</button></th><td class="numeric">${hoursLabel(m.chargeable)}</td><td class="numeric">${hoursLabel(m.nonChargeable)}</td><td class="numeric">${hoursLabel(m.unclassified)}</td><td class="numeric">${percentLabel(m.percent)}</td></tr>`).join('')}
 </tbody><tfoot><tr><th scope="row">Totale annuo</th><td class="numeric">${hoursLabel(annual.chargeable)}</td><td class="numeric">${hoursLabel(annual.nonChargeable)}</td><td class="numeric">${hoursLabel(annual.unclassified)}</td><td class="numeric">${percentLabel(annual.percent)}</td></tr></tfoot></table></div></section>`;
}

function changeChargePeriod(control){
 render();
 document.querySelector(control)?.focus({preventScroll:true});
}
document.addEventListener('change',event=>{
 if(event.target.id==='charge-year'){
  chargeYear=Number(event.target.value);
  changeChargePeriod('#charge-year');
 }
 if(event.target.id==='charge-month'){
  chargeMonth=Number(event.target.value);
  changeChargePeriod('#charge-month');
 }
});
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-charge-step],[data-charge-point],[data-charge-table]');
 if(!button)return;
 const {chargeStep,chargePoint,chargeTable}=button.dataset;
 chargeMonth=chargeStep?chargeMonth+Number(chargeStep):Number(chargePoint??chargeTable);
 changeChargePeriod(chargeTable!==undefined?`[data-charge-table="${chargeMonth}"]`:chargeStep&&chargeMonth>0&&chargeMonth<11?`[data-charge-step="${chargeStep}"]`:'#charge-month');
});

// suite/catalog
const suiteAreas = [
 {
  "id": "01",
  "slug": "home",
  "group": "personale",
  "title": "Home e contesti",
  "summary": "Priorità, richieste e scadenze del contesto selezionato.",
  "href": "#home"
 },
 {
  "id": "02",
  "slug": "profilo",
  "group": "personale",
  "title": "Profilo e rapporto",
  "summary": "Rapporto di lavoro e richieste di correzione dei dati.",
  "href": "#profilo"
 },
 {
  "id": "03",
  "slug": "organizzazione",
  "group": "hr",
  "title": "Organizzazione",
  "summary": "Directory, organigramma, posizioni e livelli.",
  "href": "#persone"
 },
 {
  "id": "04",
  "slug": "approvazioni",
  "group": "personale",
  "title": "Da fare e approvazioni",
  "summary": "Attività da svolgere, decisioni e deleghe.",
  "href": "#moduli/attivita"
 },
 {
  "id": "05",
  "slug": "presenze",
  "group": "lavoro",
  "title": "Timbratura e rilevazione presenze",
  "summary": "Timbrature, pause, registro e rettifiche.",
  "href": "#presenze"
 },
 {
  "id": "06",
  "slug": "turni",
  "group": "lavoro",
  "title": "Orari, turni e copertura",
  "summary": "Turni pubblicati, disponibilità e cambi orario.",
  "href": "#moduli/turni"
 },
 {
  "id": "07",
  "slug": "timesheet",
  "group": "lavoro",
  "title": "Timesheet, note e quindicine TimeVision",
  "summary": "Attività su commessa, note e invio della quindicina.",
  "href": "#timesheet"
 },
 {
  "id": "08",
  "slug": "assenze",
  "group": "lavoro",
  "title": "Assenze, calendario e disponibilità",
  "summary": "Ferie, permessi, disponibilità e variazioni.",
  "href": "#assenze"
 },
 {
  "id": "09",
  "slug": "saldi",
  "group": "lavoro",
  "title": "Saldi e movimenti",
  "summary": "Residui per unità, movimenti e stato delle fonti demo.",
  "href": "#moduli/saldi"
 },
 {
  "id": "10",
  "slug": "commesse",
  "group": "lavoro",
  "title": "Progetti, commesse e abilitazioni",
  "summary": "Progetti, abilitazioni e assegnazioni.",
  "href": "#commesse"
 },
 {
  "id": "11",
  "slug": "spese",
  "group": "lavoro",
  "title": "Spese, trasferte e rimborsi",
  "summary": "Note spese, giustificativi e revisione Finance.",
  "href": "#spese"
 },
 {
  "id": "12",
  "slug": "carte",
  "group": "finance",
  "title": "Carte e transazioni",
  "summary": "Richieste carta e riconciliazione simulata dei movimenti.",
  "href": "#moduli/carte"
 },
 {
  "id": "13",
  "slug": "ingressi",
  "group": "hr",
  "title": "Preboarding e onboarding",
  "summary": "Percorsi di ingresso, referente e attività del preassunto.",
  "href": "#moduli/ingressi"
 },
 {
  "id": "14",
  "slug": "uscite",
  "group": "hr",
  "title": "Uscite e trasferimenti",
  "summary": "Piani di uscita, trasferimenti e verifiche IT.",
  "href": "#moduli/uscite"
 },
 {
  "id": "15",
  "slug": "recruiting",
  "group": "hr",
  "title": "Recruiting e ATS",
  "summary": "Candidature, colloqui, offerte e passaggio al preboarding.",
  "href": "#moduli/recruiting"
 },
 {
  "id": "16",
  "slug": "documenti",
  "group": "personale",
  "title": "Documenti, modelli e firme",
  "summary": "Documenti, cedolini facsimile e richieste di firma demo.",
  "href": "#documenti"
 },
 {
  "id": "17",
  "slug": "workflow",
  "group": "admin",
  "title": "Workflow",
  "summary": "Modelli versionati, prerequisiti ed esecuzioni.",
  "href": "#moduli/workflow"
 },
 {
  "id": "18",
  "slug": "competenze",
  "group": "crescita",
  "title": "Competenze, cataloghi e crescita",
  "summary": "Competenze attese ed evidenze da verificare.",
  "href": "#crescita/competenze"
 },
 {
  "id": "19",
  "slug": "formazione",
  "group": "crescita",
  "title": "Formazione, LMS e certificazioni",
  "summary": "Corsi, avanzamento e richieste di iscrizione.",
  "href": "#crescita/formazione"
 },
 {
  "id": "20",
  "slug": "performance",
  "group": "crescita",
  "title": "Performance e cicli di valutazione",
  "summary": "Cicli, autovalutazioni, calibrazione e risultati.",
  "href": "#moduli/performance"
 },
 {
  "id": "21",
  "slug": "obiettivi",
  "group": "crescita",
  "title": "Obiettivi e OKR",
  "summary": "Misure, target e avanzamento personale o di team.",
  "href": "#crescita/obiettivi"
 },
 {
  "id": "22",
  "slug": "feedback",
  "group": "crescita",
  "title": "Feedback continuo e incontri 1:1",
  "summary": "Incontri 1:1 e feedback al destinatario.",
  "href": "#moduli/feedback"
 },
 {
  "id": "23",
  "slug": "sondaggi",
  "group": "crescita",
  "title": "Sondaggi, clima ed eNPS",
  "summary": "Raccolta risposte e risultati aggregati sopra soglia.",
  "href": "#moduli/sondaggi"
 },
 {
  "id": "24",
  "slug": "community",
  "group": "azienda",
  "title": "Community, comunicazioni ed eventi",
  "summary": "Comunicazioni per gruppo e appuntamenti della community.",
  "href": "#persone/community"
 },
 {
  "id": "25",
  "slug": "kudos",
  "group": "azienda",
  "title": "Kudos e riconoscimenti",
  "summary": "Ringraziamenti a colleghi e visibilità del messaggio.",
  "href": "#moduli/kudos"
 },
 {
  "id": "26",
  "slug": "spazi",
  "group": "azienda",
  "title": "Spazi e prenotazioni",
  "summary": "Sale, scrivanie, disponibilità locale e prenotazioni.",
  "href": "#servizi/spazi"
 },
 {
  "id": "27",
  "slug": "dotazioni",
  "group": "it",
  "title": "Inventario, dotazioni e consegne",
  "summary": "Inventario, consegne, assegnazioni e restituzioni.",
  "href": "#servizi/dotazioni"
 },
 {
  "id": "28",
  "slug": "applicazioni",
  "group": "it",
  "title": "Servizi IT, applicazioni e accessi",
  "summary": "Richieste applicative, approvazione ed esiti IT demo.",
  "href": "#moduli/applicazioni"
 },
 {
  "id": "29",
  "slug": "assistenza",
  "group": "it",
  "title": "Ticket e assistenza interna",
  "summary": "Richieste di assistenza, risposte e risoluzioni.",
  "href": "#servizi/ticket"
 },
 {
  "id": "30",
  "slug": "procedure",
  "group": "azienda",
  "title": "Procedure, handbook e supporto",
  "summary": "Procedure pubblicate, ricerca e redazione.",
  "href": "#servizi/procedure"
 },
 {
  "id": "31",
  "slug": "paghe",
  "group": "finance",
  "title": "Retribuzioni, buste paga e variabili",
  "summary": "Cedolini facsimile e preparazione variabili paghe.",
  "href": "#moduli/variabili"
 },
 {
  "id": "32",
  "slug": "benefit",
  "group": "personale",
  "title": "Benefit e retribuzione flessibile",
  "summary": "Catalogo demo, adesioni e attivazioni simulate.",
  "href": "#moduli/benefit"
 },
 {
  "id": "33",
  "slug": "organico",
  "group": "hr",
  "title": "Organico e pianificazione delle assunzioni",
  "summary": "Scenari, FTE, costo previsto e posizioni da coprire.",
  "href": "#moduli/organico"
 },
 {
  "id": "34",
  "slug": "acquisti",
  "group": "finance",
  "title": "Acquisti, fornitori e ordini",
  "summary": "Richieste, approvazioni, ordini e consegne parziali.",
  "href": "#moduli/acquisti"
 },
 {
  "id": "35",
  "slug": "vendite",
  "group": "finance",
  "title": "CRM, preventivi, vendite e fatturazione",
  "summary": "Trattative, preventivi e richieste contabili.",
  "href": "#moduli/vendite"
 },
 {
  "id": "36",
  "slug": "report",
  "group": "analisi",
  "title": "Analytics, chargeability e controllo economico",
  "summary": "Ore, fonti, periodi, report ed export autorizzati nella demo.",
  "href": "#moduli/report"
 },
 {
  "id": "37",
  "slug": "assistente",
  "group": "personale",
  "title": "Assistente e fonti",
  "summary": "Ricerca locale nelle procedure consultabili.",
  "href": "#moduli/assistente"
 },
 {
  "id": "38",
  "slug": "permessi",
  "group": "admin",
  "title": "Amministrazione, permessi e audit",
  "summary": "Simulazione accessi e registro delle modifiche.",
  "href": "#moduli/permessi"
 },
 {
  "id": "39",
  "slug": "notifiche",
  "group": "personale",
  "title": "Notifiche, preferenze e scadenze",
  "summary": "Centro notifiche, preferenze e promemoria demo.",
  "href": "#moduli/notifiche"
 },
 {
  "id": "40",
  "slug": "import",
  "group": "admin",
  "title": "Integrazioni, import e qualità dei dati",
  "summary": "Anteprima CSV, errori per riga e conferma import.",
  "href": "#moduli/import"
 },
 {
  "id": "41",
  "slug": "canale",
  "group": "riservato",
  "title": "Canale dedicato",
  "summary": "Accesso separato a uno scenario sintetico.",
  "href": "#moduli/canale"
 },
 {
  "id": "42",
  "slug": "piattaforma",
  "group": "admin",
  "title": "Piattaforma e servizi",
  "summary": "Configurazione locale dei servizi ed escalation demo.",
  "href": "#moduli/piattaforma"
 },
 {
  "id": "43",
  "slug": "tesoreria",
  "group": "finance",
  "title": "Tesoreria, conti e pagamenti",
  "summary": "Richieste di pagamento, autorizzazione ed esiti simulati.",
  "href": "#moduli/tesoreria"
 },
 {
  "id": "44",
  "slug": "incentivi",
  "group": "finance",
  "title": "Incentivi e compensazione variabile",
  "summary": "Pesi, tassi di payout e premi consolidati in demo.",
  "href": "#moduli/incentivi"
 },
 {
  "id": "45",
  "slug": "software",
  "group": "it",
  "title": "Software, licenze e abbonamenti",
  "summary": "Licenze, scadenze contrattuali e revoche demo.",
  "href": "#moduli/software"
 },
 {
  "id": "46",
  "slug": "revisioni",
  "group": "hr",
  "title": "Revisioni salariali e promozioni",
  "summary": "Cicli retributivi, proposte, decisioni e finalizzazione.",
  "href": "#moduli/revisioni"
 },
 {
  "id": "47",
  "slug": "configurabili",
  "group": "admin",
  "title": "Campi, tabelle e configurazioni personalizzate",
  "summary": "Schemi tipizzati, valori e migrazioni versionate.",
  "href": "#moduli/configurabili"
 },
 {
  "id": "48",
  "slug": "costi",
  "group": "analisi",
  "title": "Pianificazione e chiusure",
  "summary": "Confronto piano e consuntivo, fonti e chiusure.",
  "href": "#moduli/costi"
 }
];

// suite/core
const suiteRoles = {
 employee:'Dipendente', manager:'Responsabile', prehire:'Preassunto', tutor:'Tutor',
 project:'Project manager', recruiter:'Recruiter', hr:'HR', finance:'Finance', procurement:'Procurement',
 it:'IT', facilities:'Facilities', director:'Direzione', admin:'Amministratore', casekeeper:'Gestore canale'
};
const suiteGroups={
 personale:'La mia area',lavoro:'Lavoro',hr:'Gestione persone',crescita:'Crescita',azienda:'Vita in azienda',
 finance:'Gestione economica',it:'Servizi IT',analisi:'Analisi',admin:'Amministrazione',riservato:'Canale dedicato'
};
const staff=Object.keys(suiteRoles).filter(key=>key!=='prehire'&&key!=='casekeeper');
const peopleRoles=['employee','manager','hr'];
const financeRoles=['finance','director'];
const hrRoles=['hr','recruiter'];
const allRoles=Object.keys(suiteRoles);
const suiteWorkflows=new Map();
const suiteSpecial=new Map();
const suiteStorageKey='timevision-factorial-demo-v1';
const suiteEmpty=()=>({tables:suiteInitialTables(),events:[],preferences:{},version:1});
function readSuite(){
 try{
  const data=JSON.parse(localStorage.getItem(suiteStorageKey));
  if(data?.version===1 && data.tables && Array.isArray(data.events) && data.preferences)return data;
 }catch{/* A new local workspace can still be opened. */}
 return suiteEmpty();
}
const demoNow=()=>new Date().toISOString();
const suiteId=()=>crypto.randomUUID?.()||'demo-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const cashFormatter=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',useGrouping:'always'});
const cash=cents=>cashFormatter.format(cents/100);
const moneyCents=value=>Math.round(Number(String(value).replace(',','.'))*100);
const formatValue=(value,field)=>{
 if(value===null||value===undefined||value==='')return '—';
 if(field.type==='money')return cash(value);
 if(field.type==='date')return portalDate(value);
 if(field.type==='person')return portalPerson(value)?.name||value;
 if(field.options)return liveFieldOptions(field).find(option=>Array.isArray(option)&&option[0]===value)?.[1]||value;
 if(field.unit)return chargeNumber.format(value)+' '+field.unit;
 return String(value);
};
function ownRecords(table,state=readSuite()){
 return Object.hasOwn(state.tables,table)?state.tables[table]:[];
}
function appendRecord(state,table,record){
 (state.tables[table]||=[]).unshift(record);
 return record;
}
function suiteCommit(mutator){
 const run=async()=>{
  const state=readSuite(),out=await mutator(state);
  try{localStorage.setItem(suiteStorageKey,JSON.stringify(state));}
  catch(error){window.dispatchEvent?.(new Event('timevision:save-error'));throw error;}
  window.dispatchEvent?.(new Event('timevision:saved'));
  return out;
 };
 return navigator.locks?.request('timevision-factorial-demo',run)||Promise.resolve().then(run);
}
function addSuiteEvent(state,module,record,action){
 state.events.push({id:suiteId(),module,record,action,actor:role,at:demoNow()});
}
function recordEvent(record,text){
 record.history.push({text,actor:role,at:demoNow()});
 record.revision+=1;
}
function liveFieldOptions(field){
 if(field.type==='person')return portalPeople.map(person=>[person.id,person.name]);
 return typeof field.options==='function'?field.options():field.options;
}
const field=(id,label,type='text',options={})=>({id,label,type,...options});
const choice=(id,label,options,extra={})=>field(id,label,'select',{options,...extra});
const step=(from,to,label,by,extra={})=>({from:Array.isArray(from)?from:[from],to,label,by,...extra});
function defineFlow(id,area,title,settings){
 if(suiteWorkflows.has(id)||suiteSpecial.has(id))throw Error('Modulo registrato due volte.');
 suiteWorkflows.set(id,{id,area,title,fields:[],view:staff,create:[],steps:[],start:'Bozza',...settings});
}
function defineScreen(id,area,title,view,draw){
 suiteSpecial.set(id,{id,area,title,view,draw});
}
function canViewModule(module,actor=role){
 return Boolean(module?.view.includes(actor));
}
function canSeeRecord(module,row,actor=role){
 if(!canViewModule(module,actor))return false;
 if(module.canSee)return module.canSee(row,actor);
 return !module.own?.includes(actor)||row.owner===actor;
}
function canAct(module,row,transition,actor=role){
 return canSeeRecord(module,row,actor)&&transition.from.includes(row.status)&&transition.by.includes(actor)&&
  (!transition.separate||actor!==row.owner)&&(!transition.allow||transition.allow(row,actor));
}
function parseSuiteFields(form,fields){
 const values={};
 for(const item of fields){
  const raw=String(form.get(item.id)??'').trim();
  if(!raw){
   if(!item.optional)throw Error('Compila '+item.label.toLowerCase()+'.');
   values[item.id]=null;
   continue;
  }
  if(item.type==='money'||item.type==='number'){
   const value=item.type==='money'?moneyCents(raw):Number(raw);
   const factor=item.type==='money'?100:1;
   if(!Number.isFinite(value)||(item.min!==undefined&&value<item.min*factor)||(item.max!==undefined&&value>item.max*factor)||(item.integer&&!Number.isInteger(value)))throw Error('Valore fuori intervallo per '+item.label.toLowerCase()+'.');
   values[item.id]=value;
  }else{
   const options=liveFieldOptions(item);
   if(options&&!options.some(option=>(Array.isArray(option)?option[0]:option)===raw))throw Error('Scegli un valore valido per '+item.label.toLowerCase()+'.');
   values[item.id]=raw;
  }
 }
 return values;
}
function inputMarkup(item,previous){
 const existing=previous===undefined||previous===null?item.initial:item.type==='money'?previous/100:previous;
 const name=portalEscape(item.id),label=portalEscape(item.label),required=item.optional?'':' required';
 const options=liveFieldOptions(item);
 let control='';
 if(options)control=`<select name="${name}"${required}><option value="">Seleziona</option>${options.map(option=>{
  const [id,caption]=Array.isArray(option)?option:[option,option];
  return `<option value="${portalEscape(id)}" ${existing===id?'selected':''}>${portalEscape(caption)}</option>`;
 }).join('')}</select>`;
 else if(item.type==='textarea')control=`<textarea name="${name}" rows="${item.rows||3}" maxlength="${item.maxlength||800}"${required}>${portalEscape(existing??'')}</textarea>`;
 else{
  const type=item.type==='money'?'number':item.type;
  control=`<input type="${type}" name="${name}"${required} ${item.min===undefined?'':`min="${portalEscape(item.min)}"`} ${item.max===undefined?'':`max="${portalEscape(item.max)}"`} ${type==='number'?`step="${item.integer?1:item.step||.01}"`:`maxlength="${item.maxlength||140}"`} ${existing===undefined?'':`value="${portalEscape(existing)}"`}>`;
 }
 return `<label>${label}${control}</label>`;
}
const suiteDialog=document.querySelector('#suite-dialog');
const suiteForm=suiteDialog.querySelector('form');
let suiteSubmit;
let suiteReturnFocus;
function openSuiteDialog(title,markup,action,submit){
 suiteReturnFocus=document.activeElement;
 suiteDialog.querySelector('h2').textContent=title;
 suiteForm.querySelector('.portal-form-fields').innerHTML=markup;
 suiteForm.querySelector('.portal-error').textContent='';
 suiteForm.querySelector('[type=submit]').textContent=action;
 suiteSubmit=submit;
 suiteDialog.showModal();
}
suiteDialog.querySelectorAll('[data-suite-close]').forEach(button=>button.addEventListener('click',()=>suiteDialog.close()));
suiteDialog.addEventListener('close',()=>{if(suiteReturnFocus?.isConnected)suiteReturnFocus.focus({preventScroll:true});});
suiteForm.addEventListener('submit',async event=>{
 event.preventDefault();
 const control=suiteForm.querySelector('[type=submit]');
 if(control.disabled)return;
 control.disabled=true;
 try{
  const result=await suiteSubmit(new FormData(suiteForm));
  suiteDialog.close();
  if(result?.href&&location.hash!==result.href)location.hash=result.href;
  else render();
  if(result?.message)peopleAnnounce(result.message);
 }catch(error){suiteForm.querySelector('.portal-error').textContent=error.message;}
 finally{control.disabled=false;}
});
function createFlowRecord(module,form){
 const actor=role,data=parseSuiteFields(form,module.fields);
 return suiteCommit(async state=>{
  if(actor!==role||!module.create.includes(role)||!canViewModule(module))throw Error('Il contesto non può creare questa pratica.');
  await module.beforeCreate?.(data,state);
  const row={id:suiteId(),data,owner:role,status:module.start,revision:0,history:[]};
  recordEvent(row,module.createdText||'Pratica registrata');
  appendRecord(state,module.id,row);
  module.afterCreate?.(row,state);
  addSuiteEvent(state,module.id,row.id,'create');
  return {href:`#moduli/${module.id}/${row.id}`,message:'Dati salvati nel portale demo.'};
 });
}
function canEditFlow(module,row,actor=role){
 return canSeeRecord(module,row,actor)&&row.owner===actor&&module.create.includes(actor)&&
  (module.editableStages||['Bozza']).includes(row.status);
}
function editFlowRecord(module,rowId,revision,form){
 const actor=role,data=parseSuiteFields(form,module.fields);
 return suiteCommit(async state=>{
  const entries=ownRecords(module.id,state),row=entries.find(item=>item.id===rowId);
  if(actor!==role||!row||!canEditFlow(module,row)||row.revision!==revision)throw Error('La bozza è cambiata o non è più modificabile.');
  const peers={...state,tables:{...state.tables,[module.id]:entries.filter(item=>item.id!==rowId)}};
  await module.beforeCreate?.(data,peers);
  row.data={...row.data,...data};
  recordEvent(row,'Bozza aggiornata');
  addSuiteEvent(state,module.id,row.id,'Modifica bozza');
  return {message:'Bozza aggiornata.'};
 });
}
function transitionFlowRecord(module,rowId,revision,transition,form){
 const actor=role,fields=transition.fields||[],data=parseSuiteFields(form,fields);
 return suiteCommit(async state=>{
  const row=ownRecords(module.id,state).find(record=>record.id===rowId);
  if(actor!==role||!row||!canAct(module,row,transition)||row.revision!==revision)throw Error('La pratica è cambiata. Chiudi, ricarica e riprova.');
  const nextStatus=await transition.apply?.(row,data,state)||transition.to;
  row.status=nextStatus;
  recordEvent(row,transition.label);
  addSuiteEvent(state,module.id,rowId,transition.label);
  return {message:'Stato aggiornato nella demo.'};
 });
}
const suiteLink=(id,label)=>`<a class="text-link" href="#moduli/${id}">${label} ${icon('arrow')}</a>`;
const suiteButton=(label,attr,style='outline')=>`<button type="button" class="${style}" ${attr}>${label}</button>`;
function suiteNoAccess(){
 const home=role==='employee'?'stats':role==='casekeeper'?'moduli/canale':'home';
 return heading('Accesso limitato','Questa pagina appartiene a un altro contesto demo.')+
  '<p><a class="outline" href="#'+home+'">Torna alla vista di lavoro</a></p>';
}

// suite/people-flows
const personField=field('person','Persona','person');
const effectiveDate=field('date','Data di decorrenza','date');
const noteField=field('note','Nota','textarea',{optional:true});
const decisionReason=field('reason','Motivo','textarea');
const financeReviewer=['finance','director'];
const teamActors=['manager','hr'];
const humanResources=['hr'];
const ownTitle='title';
const yesNo=['Sì','No'];
const remember=(key='reason')=>(row,values)=>{row.data[key]=values[key];};

defineFlow('rettifiche','02','Rettifiche dei dati personali',{
 view:peopleRoles,create:['employee'],own:['employee','manager'],item:'richiesta',display:['title','date'],
 description:'Richiedi una correzione e segui la decisione HR. Il dato di origine conserva la sua decorrenza.',
 fields:[choice('title','Campo',['Contatto aziendale','Sede di lavoro','Qualifica']),field('value','Valore proposto'),effectiveDate,decisionReason],
 steps:[step('Bozza','Inviata','Invia a HR',['employee']),step('Inviata','Accolta','Accogli',['hr'],{separate:true}),step('Inviata','Rifiutata','Rifiuta',['hr'],{separate:true,fields:[decisionReason],apply:remember()})]
});
defineFlow('posizioni','03','Catalogo posizioni e livelli',{
 view:['hr','manager','recruiter','director'],create:['hr'],item:'posizione',display:['title','family','level','date'],
 description:'Consulta la famiglia professionale, le aspettative di ruolo e le versioni con decorrenza.',
 fields:[field('title','Posizione'),field('family','Famiglia professionale'),field('level','Livello'),effectiveDate,field('expectation','Competenze attese','textarea')],
 beforeCreate(data,state){if(ownRecords('posizioni',state).some(row=>row.data.title===data.title&&row.data.date===data.date))throw Error('Esiste già una versione con questa decorrenza.');},
 steps:[step('Bozza','Attiva','Pubblica versione',['hr']),step('Attiva','Archiviata','Archivia versione',['hr'])]
});
defineFlow('deleghe','04','Deleghe operative',{
 view:['manager','hr','admin'],create:['manager','hr'],own:['manager'],item:'delega',display:['title','person','from','to'],
 description:'Registra una proposta di sostituzione per periodo e risorsa. Il simulatore dei privilegi rimane separato.',
 fields:[choice('title','Perimetro',['Assenze','Presenze','Formazione']),personField,field('from','Dal','date'),field('to','Al','date')],
 beforeCreate(data){if(data.from>data.to)throw Error('La fine deve essere successiva o uguale all’inizio.');},
 steps:[step('Bozza','Proposta','Proponi delega',['manager','hr']),step('Proposta','Verificata','Verifica perimetro',['admin']),step('Verificata','Revocata','Revoca',['admin','hr'])]
});
defineFlow('rettifiche-presenza','05','Rettifiche di presenza',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'rettifica',display:['title','date'],
 start:'Richiesta',description:'Confronta l’orario registrato con l’orario richiesto. La timbratura originaria resta consultabile.',
 fields:[choice('title','Tipo di rettifica',['Entrata','Inizio pausa','Fine pausa','Uscita']),effectiveDate,field('before','Ora registrata','time'),field('after','Ora proposta','time'),decisionReason],
 beforeCreate(data,state){
  if(data.before===data.after)throw Error('Scegli un orario diverso da quello registrato.');
  Object.assign(data,revisedPunch(data,data.title,state));
 },
 steps:[step('Richiesta','Accolta','Valida rettifica',teamActors,{separate:true,apply(row,values,state){
  const proposal=revisedPunch(row.data,row.data.title,state);
  if(proposal.punchKey!==row.data.punchKey||proposal.correctedAt!==row.data.correctedAt)throw Error('La timbratura originale è cambiata.');
 }}),step('Richiesta','Rifiutata','Rifiuta rettifica',teamActors,{separate:true,fields:[decisionReason],apply:remember()})]
});
const shiftIntervalsOverlap=(a,b)=>a.from<b.to&&b.from<a.to;
function shiftInterval(date,start,end){
 if(start===end)throw Error('Entrata e uscita non possono coincidere.');
 const dayNext=new Date(date+'T12:00:00Z');dayNext.setUTCDate(dayNext.getUTCDate()+1);
 return {from:date+'T'+start,to:(end>start?date:dayNext.toISOString().slice(0,10))+'T'+end};
}
defineFlow('turni','06','Turni e copertura',{
 view:['employee','manager','hr','facilities'],create:teamActors,item:'turno',display:['date','person','from','to','site'],
 description:'Il piano conserva le bozze. Solo i turni pubblicati entrano nel calendario personale.',
 canSee:(row,actor)=>actor!=='employee'||(row.status==='Pubblicato'&&row.data.person==='francesco'),
 fields:[field('title','Nome turno'),personField,effectiveDate,field('from','Inizio','time'),field('to','Fine','time'),choice('site','Sede',['Roma','Milano','Bologna'])],
 beforeCreate(data){shiftInterval(data.date,data.from,data.to);},
 steps:[step('Bozza','Pubblicato','Pubblica turno',teamActors,{apply(row,data,state){
  const d=row.data,slot=shiftInterval(d.date,d.from,d.to);
  if(ownRecords('turni',state).some(other=>other.id!==row.id&&other.status==='Pubblicato'&&other.data.person===d.person&&shiftIntervalsOverlap(slot,shiftInterval(other.data.date,other.data.from,other.data.to))))throw Error('La persona ha già un turno in questa fascia.');
  if(d.person==='francesco'&&TimeVision.snapshot().absences.some(absence=>absence.status==='Approvata'&&absence.type==='Ferie'&&absence.from<=d.date&&(absence.to||absence.from)>=d.date))throw Error('Il turno cade in una giornata di ferie approvate.');
 }}),step('Pubblicato','Annullato','Annulla turno',teamActors,{fields:[decisionReason],apply:remember()})]
});
defineFlow('cambi-turno','06','Richieste di cambio turno',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'cambio',start:'Richiesto',display:['title','date','from','to'],
 fields:[choice('title','Turno pubblicato',()=>ownRecords('turni').filter(r=>r.status==='Pubblicato'&&r.data.person==='francesco').map(r=>[r.id,`${r.data.title} · ${r.data.date} ${r.data.from}–${r.data.to}`])),effectiveDate,field('from','Inizio proposto','time'),field('to','Fine proposta','time'),decisionReason],
 describe:row=>row.data.shiftLabel,
 beforeCreate(data,state){
  const shift=ownRecords('turni',state).find(r=>r.id===data.title&&r.status==='Pubblicato'&&r.data.person==='francesco');
  if(!shift)throw Error('Il turno non è disponibile.');
  shiftInterval(data.date,data.from,data.to);
  data.shiftLabel=shift.data.title;
  data.shiftRevision=shift.revision;
 },
 steps:[step('Richiesto','Approvato','Approva cambio',teamActors,{separate:true,apply(row,values,state){
  const original=ownRecords('turni',state).find(r=>r.id===row.data.title);
  if(original?.status!=='Pubblicato'||original.revision!==row.data.shiftRevision)throw Error('Il turno originale è cambiato.');
  const {date,from,to}=row.data;
  const slot=shiftInterval(date,from,to);
  if(ownRecords('turni',state).some(other=>other.id!==original.id&&other.status==='Pubblicato'&&other.data.person===original.data.person&&shiftIntervalsOverlap(slot,shiftInterval(other.data.date,other.data.from,other.data.to))))throw Error('Il nuovo orario è già occupato.');
  if(TimeVision.snapshot().absences.some(absence=>absence.status==='Approvata'&&absence.type==='Ferie'&&absence.from<=date&&(absence.to||absence.from)>=date))throw Error('La data proposta coincide con ferie approvate.');
  Object.assign(original.data,{date,from,to});recordEvent(original,'Cambio turno approvato');
 }}),step('Richiesto','Rifiutato','Rifiuta cambio',teamActors,{fields:[decisionReason],apply:remember()})]
});
defineFlow('variazioni-assenze','08','Variazioni di assenze approvate',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'variazione',start:'In approvazione',display:['title','change','from','to'],
 description:'La richiesta conserva le date originali fino alla decisione. I periodi chiusi richiedono una rettifica dedicata.',
 fields:[choice('title','Assenza approvata',()=>TimeVision.snapshot().absences.filter(x=>x.status==='Approvata').map(x=>[x.id,`${x.type} · ${x.from}`])),choice('change','Variazione',['Annullamento','Spostamento']),field('from','Nuovo inizio','date',{optional:true}),field('to','Nuova fine','date',{optional:true}),decisionReason],
 describe:row=>row.data.absenceLabel,
 beforeCreate(data){
  const item=TimeVision.snapshot().absences.find(x=>x.id===data.title&&x.status==='Approvata');
  if(!item)throw Error('L’assenza selezionata non è più disponibile.');
  if(data.change==='Spostamento'&&(!data.from||!data.to||data.from>data.to||(item.type==='Permesso'&&data.from!==data.to)))throw Error('Indica un intervallo valido per il tipo di assenza.');
  data.original={from:item.from,to:item.to||item.from};
  data.absenceLabel=item.type+' · '+item.from;
 },
 steps:[step('In approvazione','Rifiutata','Rifiuta variazione',teamActors,{fields:[decisionReason],apply:remember()}),
 step('In approvazione','Applicata','Approva e aggiorna assenza',teamActors,{separate:true,apply(row){
  const {title,original,change,from,to}=row.data;
  TimeVision.applyAbsenceVariation(row.id,title,original,change,from,to);
 }})],
 extras:row=>`<p>Intervallo confermato all’apertura: ${portalDate(row.data.original.from)} → ${portalDate(row.data.original.to)}</p>`
});
defineFlow('assegnazioni','10','Assegnazioni di commessa',{
 view:['manager','project','finance'],create:['project'],item:'assegnazione',display:['title','person','from','to'],
 description:'Definisci perimetro e validità. L’abilitazione nel motore TimeVision segue il flusso Commesse.',
 fields:[choice('title','Commessa',['26/0921 · Progetto assistenza','24/1183 · Implementazione BC Fase 2','26/0940 · Evolutive SW']),personField,
 choice('scope','Ruolo',['Consulente','Project manager','Approvatore commessa']),field('from','Valida dal','date'),field('to','Valida al','date')],
 beforeCreate(data){if(data.from>data.to)throw Error('Intervallo di validità non valido.');},
 steps:[step('Bozza','Attiva','Conferma assegnazione',['project']),step('Attiva','Revocata','Registra revoca',['project'],{fields:[decisionReason],apply:remember()})]
});
defineFlow('ingressi','13','Ingressi e preboarding',{
 view:['hr','tutor'],create:['hr'],item:'percorso',start:'Preparazione',display:['title','date','tutor'],
 description:'Prepara il percorso HR con un referente. L’accesso regolare e la verifica delle attività sono due passaggi distinti.',
 fields:[field('title','Persona di esempio'),effectiveDate,field('tutor','Tutor','person'),noteField],
 steps:[step('Preparazione','Preboarding','Attiva preboarding',['hr']),step('Preboarding','Ingresso','Conferma verifica HR',['hr']),
 step('Ingresso','In corso','Avvia inserimento',['hr','tutor']),step('In corso','Completato','Conferma completamento',['hr'])]
});
defineFlow('uscite','14','Uscite e cambi di ruolo',{
 view:['hr','it'],create:['hr'],item:'piano',start:'Pianificato',display:['title','person','date'],
 fields:[choice('title','Tipo',['Uscita','Trasferimento']),personField,effectiveDate,field('handover','Attività di passaggio HR','textarea')],
 mask:(row,actor)=>actor==='it'?['handover']:[],
 steps:[step('Pianificato','Attivo','Attiva piano',['hr']),step('Attivo','In verifica','Registra riconsegna',['it']),step(['In verifica','Errore servizi'],'Esito servizi verificato','Registra esito simulato',['it'],{
 fields:[choice('result','Esito controllo',['Confermato in demo','Errore']),field('reference','Riferimento del caso demo')],
 apply(row,data){row.data.serviceResult=data.result;row.data.serviceReference=data.reference;return data.result==='Errore'?'Errore servizi':null;}
 }),step('Esito servizi verificato','Concluso','Finalizza piano',['hr'])]
});
defineFlow('recruiting','15','Pipeline candidati',{
 view:hrRoles,create:hrRoles,item:'candidatura',start:'Nuovo',layout:'pipeline',display:['title','vacancy','source'],
 fields:[field('title','Nome candidato fittizio'),field('vacancy','Posizione'),choice('source','Origine',['Pipeline demo','Referral interno','Posizione approvata']),
 choice('opening','Riferimento organico',()=>ownRecords('organico').filter(row=>row.status==='In ricerca').map(row=>[row.id,row.data.recruitingReference+' · '+row.data.title]),{optional:true})],
 beforeCreate(data,state){
  if(data.source==='Posizione approvata'&&!data.opening)throw Error('Seleziona una posizione approvata in ricerca.');
  if(data.opening&&!ownRecords('organico',state).some(row=>row.id===data.opening&&row.status==='In ricerca'))throw Error('Il riferimento di organico non è più disponibile.');
  if(ownRecords('recruiting',state).some(row=>row.data.title.toLocaleLowerCase()===data.title.toLocaleLowerCase()&&row.data.vacancy.toLocaleLowerCase()===data.vacancy.toLocaleLowerCase()))throw Error('Esiste una candidatura con stesso nome e posizione. Controlla i duplicati.');
 },
 steps:[step('Nuovo','Screening','Avvia screening',hrRoles),step('Screening','Colloqui','Passa a colloqui',hrRoles),
 step('Colloqui','Offerta','Prepara offerta',hrRoles,{fields:[field('deadline','Scadenza proposta','date')],apply(row,d){row.data.deadline=d.deadline;}}),
 step('Offerta','Assunto','Trasferisci al preboarding',['hr'],{
 fields:[effectiveDate,field('tutor','Tutor','person')],apply(row,d,state){
  if(row.data.journeyId)throw Error('Il percorso è già stato creato.');
  const record={id:suiteId(),data:{title:row.data.title,date:d.date,tutor:d.tutor,source:row.id},owner:role,status:'Preparazione',revision:0,history:[]};
  if(row.data.opening){
   const opening=ownRecords('organico',state).find(item=>item.id===row.data.opening);
   if(opening?.status!=='In ricerca')throw Error('Questa posizione è già stata coperta o non è più in ricerca.');
   opening.status='Assunta';
   opening.data.hireReference=row.id;
   recordEvent(opening,'Assunzione registrata da Recruiting');
  }
  recordEvent(record,'Creato dalla candidatura');appendRecord(state,'ingressi',record);row.data.journeyId=record.id;
 }}),step(['Screening','Colloqui','Offerta'],'Non selezionato','Chiudi candidatura',hrRoles,{fields:[decisionReason],apply:remember()})],
 extras:row=>row.data.journeyId?suiteLink('ingressi/'+row.data.journeyId,'Apri percorso d’ingresso'):''
});
defineFlow('firme','16','Richieste di firma',{
 view:['employee','hr'],create:['hr'],item:'richiesta',start:'Da inviare',display:['title','version','due','signer'],
 fields:[choice('title','Facsimile da verificare',portalDocuments.filter(d=>d.tab!=='cedolini').map(doc=>doc.title)),
 field('version','Versione'),field('due','Scadenza','date'),choice('signer','Firmatario di esempio',[['francesco','Francesco Urilli']])],
 steps:[step('Da inviare','In attesa','Assegna nel portale demo',['hr']),step('In attesa','Verificata in demo','Conferma lettura per prova',['employee']),step('In attesa','Rifiutata','Rifiuta proposta',['employee'],{fields:[decisionReason],apply:remember()})],
 description:'Percorso su facsimile. La conferma locale permette di provare gli stati. Il provider di firma richiede configurazione aziendale.'
});
defineFlow('evidenze','18','Evidenze di competenza',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'evidenza',start:'Proposta',display:['title','date'],
 fields:[choice('title','Competenza',['Processi ERP','Business Central']),effectiveDate,field('evidence','Evidenza dimostrativa','textarea')],
 steps:[step('Proposta','Verificata','Valida evidenza',teamActors),step('Proposta','Respinta','Respingi evidenza',teamActors,{fields:[decisionReason],apply:remember()})]
});
const trainingSeats=portalCourses.map(course=>course.title);
defineFlow('richieste-formazione','19','Richieste e iscrizioni formazione',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'richiesta',display:['title','date','fee'],
 fields:[choice('title','Corso',trainingSeats),effectiveDate,field('fee','Costo simulato','money',{min:0}),field('motivation','Motivazione','textarea')],
 steps:[step('Bozza','In approvazione','Invia richiesta',['employee']),step('In approvazione','Approvata','Approva richiesta',teamActors,{separate:true}),
 step('In approvazione','Respinta','Respingi richiesta',teamActors,{fields:[decisionReason],apply:remember()}),
 step('Approvata','Assegnata','Assegna ultimo posto demo',['hr'],{apply(row,data,state){
  if(ownRecords('richieste-formazione',state).some(other=>other.id!==row.id&&other.status==='Assegnata'&&other.data.title===row.data.title&&other.data.date===row.data.date))throw Error('Il gruppo ha già esaurito i posti demo.');
 }})],
 extras:row=>row.status==='Assegnata'?'<a class="text-link" href="#crescita/formazione">Apri la formazione →</a>':''
});
defineFlow('performance','20','Cicli di valutazione',{
 view:['employee','manager','hr'],create:['hr'],item:'ciclo',display:['title','from','due','reviewer'],
 canSee:(row,actor)=>actor==='hr'||row.status!=='Bozza',
 fields:[field('title','Ciclo demo'),field('from','Inizio','date'),field('due','Scadenza','date'),field('reviewer','Valutatore','person'),field('question','Domanda','textarea')],
 beforeCreate(data){if(data.from>data.due)throw Error('Controlla le date del ciclo.');},
 steps:[step('Bozza','Aperto','Avvia ciclo',['hr'],{apply(row){row.data.frozenReviewer=row.data.reviewer;}}),
 step('Aperto','Risposta raccolta','Invia autovalutazione',['employee'],{fields:[field('answer','Autovalutazione demo','textarea')],apply:remember('answer')}),
 step('Risposta raccolta','In calibrazione','Verifica risposta',['manager'],{fields:[field('score','Valutazione da 1 a 5','number',{min:1,max:5,integer:true})],apply:remember('score')}),
 step('In calibrazione','Risultati pubblicati','Pubblica risultato',['hr']),step('Risultati pubblicati','Archiviato','Archivia ciclo',['hr'])],
 mask(row,actor){return actor==='employee'&&!['Risultati pubblicati','Archiviato'].includes(row.status)?['score']:[];}
});
defineFlow('obiettivi-team','21','Obiettivi di team',{
 view:['manager','hr','director'],create:['manager'],item:'obiettivo',display:['title','target','date'],
 fields:[field('title','Obiettivo'),field('initial','Valore di partenza','number'),field('target','Target','number'),effectiveDate],
 steps:[step('Bozza','Attivo','Attiva obiettivo',['manager']),
 step('Attivo','Attivo','Registra misura',['manager'],{fields:[field('measure','Valore rilevato','number')],apply:remember('measure')}),
 step('Attivo','Concluso','Concludi',['manager'])],
 extras(row){if(row.data.measure===undefined)return '';return `<p>Progresso ${percentLabel(goalProgress({start:row.data.initial,target:row.data.target},row.data.measure))}</p>`;}
});
defineFlow('feedback','22','Feedback e colloqui',{
 view:['employee','manager'],create:['employee','manager'],own:['employee','manager'],item:'feedback',
 display:['title','person','visibility'],
 canSee:(row,actor)=>row.owner===actor||(row.status==='Inviato'&&actor==='employee'&&row.data.person==='francesco'),
 fields:[field('title','Tema'),personField,choice('visibility','Visibilità',['Solo destinatario']),field('feedback','Feedback dimostrativo','textarea')],
 steps:[step('Bozza','Inviato','Conferma e condividi',['employee','manager'])],
 description:'Il testo è visibile al mittente e al destinatario nel contesto demo. Gli appunti degli incontri 1:1 restano nella loro sezione.'
});
defineFlow('bacheca','24','Bacheca e comunicazioni',{
 view:staff,create:['hr','manager'],item:'comunicazione',display:['title','audience','date'],
 canSee:(row,actor)=>row.owner===actor||row.status==='Pubblicata'&&(row.data.audience==='Tutti'||['employee','manager','project'].includes(actor)),
 fields:[field('title','Titolo'),choice('audience','Destinatari',['Tutti','Business Central']),effectiveDate,field('text','Comunicazione di esempio','textarea')],
 steps:[step('Bozza','Pubblicata','Pubblica al gruppo scelto',['hr','manager']),step('Pubblicata','Archiviata','Archivia comunicazione',['hr','manager'],{allow:(row,actor)=>row.owner===actor})]
});
defineFlow('kudos','25','Kudos e riconoscimenti',{
 view:staff,create:staff,item:'ringraziamento',display:['title','person','visibility'],
 canSee:(row,actor)=>row.owner===actor||(row.status==='Pubblicato'&&(row.data.visibility==='Community'||(actor==='employee'&&row.data.person==='francesco'))),
 fields:[field('title','Motivo del ringraziamento'),personField,choice('visibility','Visibilità',['Community','Solo destinatario']),field('message','Messaggio dimostrativo','textarea')],
 beforeCreate(data){if(role==='employee'&&data.person==='francesco')throw Error('Seleziona un collega a cui inviare il kudos.');},
 steps:[step('Bozza','Pubblicato','Pubblica ringraziamento',staff,{allow:(row,actor)=>row.owner===actor}),
 step('Pubblicato','Rimosso','Ritira ringraziamento',staff,{allow:(row,actor)=>row.owner===actor})],
 description:'Scegli l’audience prima di pubblicare. I riconoscimenti non alimentano graduatorie o valutazioni.'
});

// suite/finance-flows
const eur=(key='amount',label='Importo EUR',min=.01)=>field(key,label,'money',{min,max:100000000});
const quantity=field('quantity','Quantità','number',{integer:true,min:1,max:100000});
const periodField=choice('period','Periodo di competenza',['2026-10','2026-11','2026-12','2027-01']);
const suppliers=['Dispositivi Nord · demo','Servizi Digitali · demo','Forniture Roma · demo'];
function expenseChoices(){
 return TimeVision.snapshot().expenses.filter(expense=>expense.status==='Registrata').map(expense=>[
  expense.id,expense.category+' · '+expense.date+' · '+cash(Math.round(expense.amount*100))
 ]);
}
function reviewExpense(id){
 return TimeVision.snapshot().expenses.find(item=>item.id===id&&item.status==='Registrata');
}
async function reviewSnapshot(expense){
 const payload=[expense.category,expense.date,expense.amount,expense.trace,expense.client,expense.project,expense.task,expense.note,expense.files||[]];
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)));
 return {title:expense.category,date:expense.date,amount:moneyCents(expense.amount),trace:expense.trace,files:expense.files?.length||0,receiptHash:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')};
}
function reviewReceipts(row){
 const expense=reviewExpense(row.data.expense);
 if(!expense)return portalEmpty('La spesa collegata non è più disponibile.');
 const attachments=(expense.files||[]).map(file=>{
  const safe=/^data:(application\/pdf|image\/(?:jpeg|png|webp|gif));base64,[A-Za-z0-9+/=\s]+$/i.test(file.data);
  return safe?`<a class="outline" href="${portalEscape(file.data)}" download="${portalEscape(file.name)}">${portalEscape(file.name)}</a>`:portalEscape(file.name);
 });
 return `<p>${cash(row.data.amount)} · ${portalDate(row.data.date)} · ${row.data.method==='Carta aziendale'?'Esclusa dal rimborso personale':'Pagamento personale'}</p>
 <h3>Giustificativi</h3>${attachments.length?suiteList(attachments):portalEmpty('Nessun giustificativo allegato alla spesa.')}
 ${expense.note?'<p>'+portalEscape(expense.note)+'</p>':''}`;
}
defineFlow('revisioni-spese','11','Revisione spese e rimborsi',{
 view:['employee','finance'],create:['employee'],own:['employee'],item:'revisione',start:'In verifica',display:['expense','method'],
 fields:[choice('expense','Spesa registrata',expenseChoices),choice('method','Modalità',['Personale','Carta aziendale']),noteField],
 describe:row=>row.data.title,
 async beforeCreate(data,state){
  const expense=reviewExpense(data.expense);
  if(!expense)throw Error('La spesa non è registrata o è stata modificata.');
  if(ownRecords('revisioni-spese',state).some(row=>row.data.expense===expense.id&&row.status!=='Respinta'))throw Error('Apri la revisione già presente per questa spesa.');
  if(ownRecords('transazioni',state).some(row=>row.data.expense===expense.id)&&data.method!=='Carta aziendale')throw Error('Questa spesa è collegata a una carta aziendale.');
  Object.assign(data,await reviewSnapshot(expense));
 },
 steps:[
  step('In verifica','Approvata','Approva giustificativo',['finance'],{async apply(row,d,state){
   const expense=reviewExpense(row.data.expense);
   if(!expense||row.data.receiptHash!==(await reviewSnapshot(expense)).receiptHash)throw Error('Richiedi una correzione per acquisire e verificare la versione corrente della spesa.');
   if(row.data.method==='Personale'&&ownRecords('transazioni',state).some(item=>item.data.expense===expense.id))throw Error('La spesa è collegata a una carta aziendale.');
  }}),
  step('In verifica','Da correggere','Chiedi correzione',['finance'],{fields:[decisionReason],apply:remember()}),
  step('Da correggere','In verifica','Ripresenta giustificativo',['employee'],{fields:[noteField],async apply(row,d){
   const expense=reviewExpense(row.data.expense);
   if(!expense)throw Error('La spesa registrata non è disponibile.');
   Object.assign(row.data,await reviewSnapshot(expense),d);
  }}),
  step('In verifica','Respinta','Respingi spesa',['finance'],{fields:[decisionReason],apply:remember()})
 ],extras:reviewReceipts
});
defineFlow('carte','12','Carte aziendali',{
 view:['employee','finance'],create:['employee','finance'],own:['employee'],item:'richiesta carta',start:'Richiesta',display:['title','limit','due'],
 canSee:(row,actor)=>actor==='finance'||row.owner==='employee'||row.data.person==='francesco',
 beforeCreate(data){if(role==='finance'&&!data.person)throw Error('Seleziona il titolare della carta.');if(role==='employee')data.person='francesco';},
 fields:[field('person','Titolare della carta','person',{optional:true}),choice('title','Tipo carta demo',['Virtuale di progetto','Fisica per trasferte']),eur('limit','Limite richiesto'),field('due','Validità fino al','date'),field('motivation','Motivo','textarea')],
 steps:[step('Richiesta','Approvata','Approva richiesta',['finance']),step('Richiesta','Respinta','Respingi',['finance'],{fields:[decisionReason],apply:remember()}),
 step('Approvata','Emissione simulata','Simula esito emissione',['finance'],{apply(row){row.data.providerRef='CARD-DEMO-'+row.id.slice(0,6).toUpperCase();}}),
 step('Emissione simulata','Sospensione richiesta','Registra richiesta blocco',['finance'],{fields:[decisionReason],apply:remember()})],
 extras:row=>row.data.providerRef?`<p>Riferimento demo ${portalEscape(row.data.providerRef)} · Limite ${cash(row.data.limit)}</p>`:''
});
defineFlow('transazioni','12','Transazioni e giustificativi',{
 view:['finance'],create:['finance'],item:'movimento',start:'Contabilizzata in demo',display:['title','amount','date','card'],
 description:'Il catalogo demo usa riferimenti mascherati. Il collegamento di una ricevuta preserva transazione e spesa come oggetti distinti.',
 fields:[field('title','Riferimento movimento fittizio'),choice('card','Carta di esempio',['•••• 0427','•••• 0911']),eur(),effectiveDate],
 beforeCreate(data,state){if(ownRecords('transazioni',state).some(row=>row.data.title===data.title))throw Error('Riferimento movimento già presente.');},
 steps:[step('Contabilizzata in demo','Riconciliata','Collega giustificativo',['finance'],{fields:[choice('expense','Spesa registrata',expenseChoices)],apply(row,data,state){
  const expense=TimeVision.snapshot().expenses.find(item=>item.id===data.expense&&item.status==='Registrata');
  if(!expense||moneyCents(expense.amount)!==row.data.amount)throw Error('L’importo della spesa deve coincidere con quello del movimento.');
  if(ownRecords('transazioni',state).some(item=>item.data.expense===expense.id))throw Error('Il giustificativo è già collegato a un altro movimento.');
  if(ownRecords('revisioni-spese',state).some(item=>item.status==='Approvata'&&item.data.expense===expense.id&&item.data.method==='Personale'))throw Error('Rettifica la revisione della spesa personale prima di riconciliare la carta.');
  row.data.expense=expense.id;
 }})]
});
defineFlow('variabili','31','Variabili per le paghe',{
 view:['hr','finance'],create:['hr'],item:'variabile',display:['title','person','period','amount'],
 description:'Prepara voci dimostrative per periodo e consulta gli esiti del passaggio simulato. Il cedolino resta una risorsa personale.',
 fields:[choice('title','Voce dimostrativa',['Premio variabile','Indennità trasferta']),personField,periodField,eur(),noteField],
 steps:[step('Bozza','Verificata','Verifica voce',['finance'],{separate:true}),
 step(['Verificata','Scartata'],'Pronta per export','Prepara export demo',['finance'],{apply(row){row.data.batchId||='PAY-DEMO-'+row.id.slice(0,8);}}),
 step('Pronta per export','Accettata in demo','Registra esito demo',['finance'],{fields:[choice('result','Esito',['Accettata in demo','Scartata'])],apply(row,d){return d.result;}})],
 extras:row=>row.data.batchId?`<p>Lotto ${portalEscape(row.data.batchId)} · ${cash(row.data.amount)} · ${row.data.period}</p>`:''
});
defineFlow('benefit','32','Benefit e adesioni',{
 view:['employee','hr'],create:['employee'],own:['employee'],item:'adesione',start:'Richiesto',display:['title','date'],
 description:'Catalogo dimostrativo per Italia. I servizi di esempio richiedono adesione e un esito di attivazione distinto.',
 fields:[choice('title','Servizio demo',['Supporto mobilità','Portale welfare','Buoni pasto']),effectiveDate,noteField],
 beforeCreate(data,state){
  if(ownRecords('benefit',state).some(row=>row.owner===role&&row.data.title===data.title&&row.status!=='Respinto'&&row.status!=='Cessato'))throw Error('Hai già una richiesta o un’adesione per questo servizio.');
 },
 steps:[step('Richiesto','Approvato','Approva adesione',['hr']),step('Richiesto','Respinto','Respingi adesione',['hr'],{fields:[decisionReason],apply:remember()}),
 step('Approvato','In attivazione','Prepara pratica provider',['hr']),
 step('In attivazione','Attivo in demo','Registra esito simulato',['hr']),step('Attivo in demo','Cessato','Registra cessazione',['hr'],{fields:[decisionReason],apply:remember()})]
});
defineFlow('organico','33','Pianificazione organico',{
 view:['hr','finance','director','manager','recruiter'],create:['hr','manager'],item:'posizione da coprire',display:['title','date','fte','cost'],
 summary(rows){
  const groups=new Map();
  for(const row of rows.filter(item=>['Posizione approvata','In ricerca','Assunta'].includes(item.status))){
   const value=groups.get(row.data.scenario)||{positions:0,fte:0,cents:0};
   value.positions++;value.fte+=row.data.fte;value.cents+=row.data.cost;groups.set(row.data.scenario,value);
  }
  return groups.size?specialPanel('Scenari approvati',suiteTable('Scenari',['Scenario','Posizioni','FTE contrattuale','Costo previsto annuo'],
   [...groups].map(([scenario,v])=>[portalEscape(scenario),v.positions,chargeNumber.format(v.fte),cash(v.cents)]))):'';
 },
 description:'Ogni posizione appartiene a uno scenario. L’avvio della ricerca crea un riferimento alla posizione approvata.',
 fields:[field('title','Posizione'),choice('scenario','Scenario',['Base 2027','Espansione 2027']),effectiveDate,field('fte','Quota contrattuale','number',{min:.01,max:1,unit:'FTE'}),eur('cost','Costo previsto annuo EUR')],
 steps:[step('Bozza','In revisione','Sottoponi il piano',['hr','manager']),step('In revisione','Posizione approvata','Approva posizione',['director']),step('In revisione','Respinta','Respingi posizione',['director'],{fields:[decisionReason],apply:remember()}),
 step('Posizione approvata','In ricerca','Apri riferimento recruiting',['recruiter','hr'],{apply(row){row.data.recruitingReference='HC-'+row.id.slice(0,8);}})],
 extras:row=>row.data.recruitingReference?`<p>Posizione ${portalEscape(row.data.recruitingReference)}</p>${suiteLink('recruiting','Apri pipeline')}`:''
});
defineFlow('acquisti','34','Richieste, ordini e ricezioni',{
 view:['employee','manager','procurement','finance'],create:['employee','manager'],own:['employee'],item:'richiesta acquisto',display:['title','supplier','quantity','price'],
 description:'Approva la richiesta, prepara un ordine demo e registra le consegne. Il residuo si aggiorna per ogni ricezione.',
 fields:[field('title','Articolo o servizio'),choice('supplier','Fornitore di esempio',suppliers),quantity,eur('price','Prezzo unitario EUR'),field('motivation','Esigenza','textarea')],
 steps:[step('Bozza','In approvazione','Invia richiesta',['employee','manager'],{allow:(row,actor)=>row.owner===actor}),
 step('In approvazione','Approvata','Approva richiesta',['finance'],{separate:true}),
 step('In approvazione','Respinta','Rifiuta richiesta',['finance'],{fields:[decisionReason],apply:remember()}),
 step('Approvata','Ordinata in demo','Registra ordine demo',['procurement'],{
 apply(row){row.data.order={id:'PO-DEMO-'+row.id.slice(0,6),ordered:row.data.quantity,unitPrice:row.data.price,receipts:[]};}
 }),step(['Ordinata in demo','Ricevuta parziale'],'Ricevuta completa','Registra ricezione',['procurement'],{
 fields:[field('received','Quantità ricevuta','number',{integer:true,min:1,max:100000}),field('deliveryRef','Riferimento consegna'),effectiveDate],
 apply(row,d){
  const {order}=row.data,total=order.receipts.reduce((sum,item)=>sum+item.quantity,0)+d.received;
  if(order.receipts.some(item=>item.reference===d.deliveryRef))throw Error('Consegna già registrata per questo ordine.');
  if(total>order.ordered)throw Error('La quantità supera il residuo dell’ordine.');
  order.receipts.push({quantity:d.received,reference:d.deliveryRef,date:d.date});
  return total<order.ordered?'Ricevuta parziale':'Ricevuta completa';
 }}),step('Ricevuta completa','Chiusa','Chiudi ordine',['procurement'])],
 extras(row){
  const order=row.data.order;
  if(!order)return `<p>Totale previsto ${cash(row.data.quantity*row.data.price)}</p>`;
  const received=order.receipts.reduce((sum,item)=>sum+item.quantity,0);
  return `<h3>${portalEscape(order.id)}</h3><p>${received} di ${order.ordered} unità ricevute · Residuo ${order.ordered-received}</p>
   <ul class="portal-history">${order.receipts.map(item=>`<li>${portalEscape(item.reference)} · ${item.quantity} unità · ${portalDate(item.date)}</li>`).join('')}</ul>`;
 }
});
defineFlow('vendite','35','Opportunità e preventivi',{
 view:['project','finance','director'],create:['project','finance'],item:'opportunità',start:'Nuova',layout:'pipeline',display:['title','client','value','date'],
 description:'Distingue opportunità commerciale, preventivo accettato e richiesta di bozza contabile.',
 fields:[field('title','Opportunità'),choice('client','Cliente',['Tanks International','Generative Bionics']),eur('value','Valore previsto EUR'),effectiveDate],
 steps:[step('Nuova','Qualificata','Qualifica opportunità',['project','finance']),step('Qualificata','Proposta','Prepara preventivo',['project','finance'],{
 fields:[eur('offer','Importo offerta EUR'),field('valid','Valido fino al','date')],
 apply(row,d){row.data.offerSnapshot={amount:d.offer,valid:d.valid,version:1};}
 }),step('Proposta','Vinta','Registra accettazione',['project','finance'],{apply(row){row.data.acceptedAt=demoNow();}}),
 step(['Qualificata','Proposta'],'Persa','Chiudi come persa',['project','finance'],{fields:[decisionReason],apply:remember()}),
 step('Vinta','Bozza contabile richiesta','Prepara richiesta a Finance',['finance'],{
 apply(row){row.data.draftReference='INV-DRAFT-'+row.id.slice(0,6);}
 })],
 extras(row){const offer=row.data.offerSnapshot;return offer?`<p>Preventivo v${offer.version} · ${cash(offer.amount)} · valido fino al ${portalDate(offer.valid)}</p>${row.data.draftReference?`<p>Riferimento ${portalEscape(row.data.draftReference)} · emissione preservata nel gestionale</p>`:''}`:'';}
});
defineFlow('tesoreria','43','Tesoreria e richieste pagamento',{
 view:['finance','director'],create:['finance'],item:'pagamento demo',start:'Preparata',display:['title','account','amount','document'],
 description:'I conti sono riferimenti fittizi. Autorizzazione ed esito del simulatore sono passaggi distinti.',
 fields:[field('title','Beneficiario fittizio'),choice('account','Conto demo',['Tesoreria EUR · Demo A','Tesoreria EUR · Demo B']),eur(),field('document','Riferimento documento demo')],
 beforeCreate(data,state){if(ownRecords('tesoreria',state).some(row=>row.data.document===data.document))throw Error('Esiste già una richiesta con questo documento.');},
 steps:[step('Preparata','Da autorizzare','Sottoponi autorizzazione',['finance']),
 step('Da autorizzare','Autorizzata','Autorizza simulazione',['director'],{separate:true}),
 step('Autorizzata','Simulazione in corso','Avvia simulazione',['finance'],{
 apply(row){row.data.simulationRef||='SIM-'+row.id.slice(0,8);}
 }),step(['Simulazione in corso','Errore simulazione'],'Confermata in demo','Registra risposta del simulatore',['finance'],{
 fields:[choice('result','Risposta simulatore',['Confermata in demo','Errore simulazione'])],
 apply(row,d){return d.result;}
 })],
 extras:row=>row.data.simulationRef?`<p>Correlazione simulatore ${portalEscape(row.data.simulationRef)}</p>`:''
});
function incentiveCents(data){
 return Math.round(data.base*(data.weightA*data.payoutA+data.weightB*data.payoutB)/10000);
}
defineFlow('incentivi','44','Incentivi e compensazione variabile',{
 view:['finance','hr'],create:['hr'],item:'piano incentivo',display:['title','period','base'],
 description:'Pondera i tassi di payout già trasformati dalla regola demo. Il consolidamento congela base, pesi, tassi e stima.',
 fields:[field('title','Piano di esempio'),periodField,eur('base','Base variabile EUR'),
 field('weightA','Peso obiettivo A (%)','number',{min:0,max:100,integer:true}),field('weightB','Peso obiettivo B (%)','number',{min:0,max:100,integer:true}),
 field('payoutA','Tasso payout A (%)','number',{min:0,max:100}),field('payoutB','Tasso payout B (%)','number',{min:0,max:100})],
 steps:[step('Bozza','Attivo','Verifica pesi e attiva',['hr'],{
 apply(row){if(row.data.weightA+row.data.weightB!==100)throw Error('La somma dei pesi deve essere 100%.');}
 }),step('Attivo','Consolidato','Consolida risultato demo',['finance'],{
 apply(row){const {title,period,base,weightA,weightB,payoutA,payoutB}=row.data;row.data.snapshot={title,period,base,weightA,weightB,payoutA,payoutB,result:incentiveCents(row.data),at:demoNow()};}
 }),step('Consolidato','Preparato per paghe','Prepara passaggio paghe',['finance'])],
 extras:row=>`<p>${row.data.snapshot?'Snapshot consolidato':'Stima dimostrativa'} · ${row.data.weightA+row.data.weightB===100?cash(row.data.snapshot?.result??incentiveCents(row.data)):'Completa la ponderazione al 100%'}</p>`
});
const salaryCycles=state=>ownRecords('cicli-retributivi',state);
const cyclePhase=row=>salaryCycles().find(cycle=>cycle.id===row.data.cycle)?.status;
defineFlow('cicli-retributivi','46','Cicli retributivi',{
 view:['hr','director'],create:['hr'],item:'ciclo',display:['title','period','deadline'],
 description:'Apertura, revisione e finalizzazione esplicita del ciclo. Il riepilogo mostra le proposte che bloccano la chiusura.',
 fields:[field('title','Nome ciclo demo'),periodField,field('deadline','Termine raccolta','date')],
 steps:[step('Bozza','Raccolta proposte','Apri raccolta',['hr']),
 step('Raccolta proposte','Revisione','Chiudi raccolta e avvia revisione',['hr']),
 step('Revisione','Da finalizzare','Verifica decisioni',['hr'],{apply(row,d,state){
  const proposals=ownRecords('revisioni',state).filter(item=>item.data.cycle===row.id);
  if(!proposals.length||proposals.some(item=>!['Approvata','Respinta','Ritirata'].includes(item.status)))throw Error('Servono proposte e tutti gli esiti prima di finalizzare.');
 }}),step('Da finalizzare','Chiuso','Finalizza ciclo demo',['hr'],{
 fields:[choice('confirm','Conferma importi e decorrenze',['Verificati'])],
 apply(row,d,state){
  const proposals=ownRecords('revisioni',state).filter(item=>item.data.cycle===row.id);
  if(proposals.some(item=>!['Approvata','Respinta','Ritirata'].includes(item.status)))throw Error('Esistono proposte ancora aperte.');
  const snapshot=[];
  for(const item of proposals.filter(item=>item.status==='Approvata')){
   const {person,amount,date,cycle}=item.data;
   item.data.finalSnapshot={person,amount,date,cycle,at:demoNow()};
   item.status='Finalizzata in demo';
   recordEvent(item,'Finalizzazione ciclo');
   snapshot.push({id:item.id,person,amount,date});
  }
  row.data.finalSnapshot=snapshot;
 }})],
 extras(row){
  const proposals=ownRecords('revisioni').filter(item=>item.data.cycle===row.id);
  return suiteTable('Proposte e decorrenze',['Proposta','Persona demo','Variazione','Decorrenza','Stato'],
   proposals.map(item=>[recordLink('revisioni',item,item.data.title),portalEscape(portalPerson(item.data.person).name),cash(item.data.amount),portalDate(item.data.date),portalEscape(item.status)]));
 }
});
defineFlow('revisioni','46','Revisioni salariali e promozioni',{
 view:['manager','hr','director'],create:['manager','hr'],own:['manager'],item:'proposta',display:['title','person','cycle','amount','date'],
 description:'Il proponente invia, il decisore valuta, il proprietario finalizza dal ciclo. Contratto e passaggio paghe hanno esiti separati.',
 fields:[choice('title','Motivazione',['Merito','Correzione di equità','Promozione']),personField,
 choice('cycle','Ciclo aperto',()=>salaryCycles().filter(row=>row.status==='Raccolta proposte').map(row=>[row.id,row.data.title+' · '+row.data.period])),
 eur('amount','Variazione annua simulata EUR'),effectiveDate,field('motivation','Motivazione dimostrativa','textarea')],
 beforeCreate(data,state){
  const cycle=salaryCycles(state).find(item=>item.id===data.cycle&&item.status==='Raccolta proposte');
  if(!cycle)throw Error('Il ciclo non accetta proposte.');
  if(ownRecords('revisioni',state).some(row=>row.data.cycle===data.cycle&&row.data.person===data.person&&row.status!=='Ritirata'))throw Error('Esiste già una proposta per la persona in questo ciclo.');
  data.cycleTitle=cycle.data.title;
 },
 editableStages:['Bozza'],
 steps:[step('Bozza','Presentata','Presenta proposta',['manager','hr'],{allow:(row,actor)=>row.owner===actor&&cyclePhase(row)==='Raccolta proposte'}),
 step('Bozza','Ritirata','Ritira bozza',['manager','hr'],{allow:(row,actor)=>row.owner===actor}),
 step('Presentata','Approvata','Approva proposta',['director'],{separate:true,allow:row=>cyclePhase(row)==='Revisione'}),
 step('Presentata','Respinta','Respingi proposta',['director'],{separate:true,allow:row=>cyclePhase(row)==='Revisione',fields:[decisionReason],apply:remember()})],
 extras:row=>`<p>Ciclo ${portalEscape(row.data.cycleTitle)}</p>${row.data.finalSnapshot?'<p>Proposta consolidata nella demo. Contratto e paghe in attesa dei rispettivi sistemi.</p>':''}`
});
defineFlow('costi','48','Pianificazione finanziaria e chiusure',{
 view:financeRoles,create:['finance'],item:'voce costo',display:['title','period','kind','amount','source'],
 summary(rows){
  const periods=[...new Set(rows.map(row=>row.data.period))].sort().reverse();
  if(!periods.length)return '';
  return specialPanel('Piano e consuntivo per competenza',suiteTable('Confronto costi',['Periodo','Piano','Consuntivo registrato','Scostamento'],
   periods.map(period=>{
    const group=rows.filter(row=>row.data.period===period);
    const total=kind=>{const found=group.filter(row=>row.data.kind===kind);return found.length?found.reduce((sum,row)=>sum+row.data.amount,0):null;};
    const plan=total('Scenario pianificato'),actual=total('Consuntivo');
    return [portalEscape(period),plan===null?'—':cash(plan),actual===null?'—':cash(actual),actual===null||plan===null?'—':cash(actual-plan)];
   })));
 },
 description:'Piano e consuntivo mantengono fonti, periodo di competenza e snapshot distinti.',
 fields:[field('title','Voce di costo'),periodField,choice('kind','Tipo',['Scenario pianificato','Consuntivo']),
 choice('source','Fonte di esempio',['Piano HR demo','Paghe demo','ERP demo']),eur(),field('reference','Riferimento fonte demo'),effectiveDate],
 beforeCreate(data,state){
  if(data.kind==='Consuntivo'&&data.source==='Piano HR demo')throw Error('Per un consuntivo serve una fonte paghe o ERP.');
  if(ownRecords('costi',state).some(row=>row.data.period===data.period&&row.data.kind===data.kind&&row.data.reference===data.reference))throw Error('Questo riferimento è già registrato nel periodo.');
 },
 steps:[step('Bozza','Riconciliato','Riconcilia fonte',['finance']),step('Riconciliato','Consolidato','Consolida snapshot',['director'],{separate:true,apply(row){row.data.closedSnapshot={...row.data,closedAt:demoNow()};}})],
 extras:row=>row.data.closedSnapshot?`<p>Snapshot consolidato · ${cash(row.data.closedSnapshot.amount)} · ${row.data.closedSnapshot.period}</p>`:''
});

// suite/admin-flows
const technical=['it'];
const platformRoles=['admin'];
const applicationCatalog=['Power BI · Lettura','Business Central · Sandbox','Microsoft 365 · Collaborazione'];
defineFlow('inventario','27','Inventario e assegnazioni IT',{
 view:technical,create:technical,item:'dotazione',start:'Disponibile',display:['title','serial','category'],
 fields:[field('title','Nome bene'),field('serial','Codice inventario demo'),choice('category','Categoria',['Notebook','Badge','Telefono','Monitor','Accessori'])],
 beforeCreate(data,state){if(ownRecords('inventario',state).some(row=>row.data.serial.toLocaleLowerCase()===data.serial.toLocaleLowerCase())||portalAssets.some(row=>row.serial.toLocaleLowerCase()===data.serial.toLocaleLowerCase()))throw Error('Codice inventario già presente.');},
 steps:[step('Disponibile','Assegnata','Registra consegna',['it'],{fields:[personField,effectiveDate],apply(row,d){row.data.assignment={person:d.person,from:d.date};}}),
 step('Assegnata','In restituzione','Avvia restituzione',['it']),
 step('In restituzione','Disponibile','Conferma rientro',['it'],{fields:[choice('condition','Esito rientro',['Disponibile','In manutenzione']),effectiveDate],apply(row,d){
  if(d.date<row.data.assignment.from)throw Error('La restituzione precede la consegna.');
  (row.data.pastAssignments||=[]).push({...row.data.assignment,to:d.date,condition:d.condition});
  delete row.data.assignment;return d.condition;
 }}),step('In manutenzione','Disponibile','Rendi disponibile',['it'])],
 extras(row){const assignment=row.data.assignment;return (assignment?`<p>Assegnato a ${portalEscape(portalPerson(assignment.person).name)} · ${portalDate(assignment.from)}</p>`:'')+
  (row.data.pastAssignments||[]).map(item=>`<p>${portalPerson(item.person).name} · ${portalDate(item.from)} → ${portalDate(item.to)} · ${item.condition}</p>`).join('');}
});
defineFlow('applicazioni','28','Applicazioni e richieste accesso',{
 view:['employee','manager','it'],create:['employee'],own:['employee'],item:'richiesta accesso',start:'Richiesta',display:['title','due'],
 fields:[choice('title','Applicazione e profilo',applicationCatalog),field('due','Valido fino al','date'),field('motivation','Motivazione','textarea')],
 beforeCreate(data,state){
  if(ownRecords('applicazioni',state).some(row=>row.owner===role&&row.data.title===data.title&&!['Respinta','Revocata','Fallita'].includes(row.status)))throw Error('Esiste già una richiesta per questo accesso.');
 },
 steps:[step('Richiesta','Approvata','Approva accesso',['manager'],{separate:true}),step('Richiesta','Respinta','Respingi accesso',['manager'],{fields:[decisionReason],apply:remember()}),
 step(['Approvata','Fallita'],'In esecuzione demo','Avvia verifica tecnica',['it']),
 step('In esecuzione demo','Attiva in demo','Registra esito tecnico',['it'],{fields:[choice('result','Esito simulato',['Attiva in demo','Fallita'])],apply(row,d){return d.result;}}),
 step('Attiva in demo','Revoca da verificare','Richiedi revoca',['it']),step('Revoca da verificare','Revocata','Registra esito revoca demo',['it'])]
});
defineFlow('redazione','30','Redazione e versioni procedure',{
 view:['hr','admin','it'],create:['hr','it'],item:'procedura',display:['title','version','date','audience'],
 fields:[field('title','Titolo'),field('version','Versione'),effectiveDate,choice('audience','Destinatari',['Tutti','Solo IT','Solo HR']),field('text','Testo procedura demo','textarea')],
 beforeCreate(data,state){if(ownRecords('redazione',state).some(row=>row.data.title===data.title&&row.data.version===data.version))throw Error('Questa versione esiste già.');},
 canSee:(row,actor)=>actor==='admin'||row.owner===actor,
 steps:[step('Bozza','In revisione','Sottoponi a revisione',['hr','it']),step('In revisione','Pubblicata','Pubblica versione',['admin']),
 step('Pubblicata','Ritirata','Ritira versione',['admin'],{fields:[decisionReason],apply:remember()})]
});
const workflowTaskField=field('tasks','Attività (codice | titolo | contesto | prerequisiti separati da virgola)','textarea',{rows:5,maxlength:2400});
function parseWorkflowTasks(raw){
 const tasks=raw.split(/\r?\n/).filter(line=>line.trim()).map(row=>{
  const columns=row.split('|').map(item=>item.trim());
  if(columns.length!==4)throw Error('Usa quattro colonne per ogni attività.');
  const [id,title,role,needs]=columns;
  if(!/^[a-z0-9-]{1,16}$/.test(id)||!title||!staff.includes(role))throw Error('Controlla codice, titolo e contesto operativo delle attività.');
  return {id,title,role,needs:needs.split(',').map(item=>item.trim()).filter(Boolean)};
 });
 if(!tasks.length||tasks.length>12)throw Error('Inserisci da 1 a 12 attività.');
 const byId=new Map(tasks.map(task=>[task.id,task]));
 if(byId.size!==tasks.length)throw Error('I codici attività devono essere univoci.');
 const verified=new Set();
 function visit(id,trail){
  if(trail.has(id)||!byId.has(id))throw Error('Esiste un ciclo o un prerequisito inesistente.');
  if(verified.has(id))return;
  for(const needed of byId.get(id).needs)visit(needed,new Set([...trail,id]));
  verified.add(id);
 }
 for(const task of tasks)visit(task.id,new Set());
 return tasks;
}
defineFlow('workflow','17','Workflow e versioni',{
 view:['admin','hr','it'],create:['admin','hr'],item:'modello',display:['title','version'],
 description:'Definisci un modello con dipendenze validate. Una nuova decorrenza richiede una nuova versione e un nuovo avvio.',
 fields:[field('title','Nome processo demo'),field('version','Versione'),workflowTaskField],
 beforeCreate(data,state){
  if(ownRecords('workflow',state).some(row=>row.data.title===data.title&&row.data.version===data.version))throw Error('Questa versione è già presente.');
  data.taskList=parseWorkflowTasks(data.tasks);
 },
 steps:[step('Bozza','Pubblicato','Pubblica modello',['admin','hr']),
 step('Pubblicato','Ritirato','Ritira per nuovi avvii',['admin','hr'])],
 extras:row=>row.status==='Pubblicato'?suiteLink('esecuzioni','Apri esecuzioni'):''
});
defineFlow('permessi','38','Permessi e simulazione',{
 view:platformRoles,create:platformRoles,item:'proposta di concessione',display:['title','role','resource','scope'],
 description:'Registra e simula una proposta. Il ruolo dimostrativo del portale conserva la matrice definita per i test.',
 fields:[field('title','Motivo della concessione'),choice('role','Contesto',Object.entries(suiteRoles).filter(([key])=>key!=='casekeeper')),
 choice('resource','Risorsa',()=>[...suiteWorkflows.values(),...suiteSpecial.values()].filter(module=>module.id!=='canale').map(module=>[module.id,module.title])),
 choice('scope','Ambito',['Proprio perimetro','Unità assegnata']),choice('action','Azione',['Lettura','Decisione']),field('end','Scadenza','date')],
 steps:[step('Bozza','Verificata','Simula accesso',['admin'],{apply(row){
  const module=suiteWorkflows.get(row.data.resource)||suiteSpecial.get(row.data.resource);
  row.data.preview=canViewModule(module,row.data.role)?'Vista già disponibile nel contesto scelto.':'Vista limitata nel contesto scelto.';
 }}),step('Verificata','Approvata per configurazione','Registra esito verifica',['admin']),step('Approvata per configurazione','Revocata','Revoca proposta',['admin'],{fields:[decisionReason],apply:remember()})],
 extras:row=>row.data.preview?`<p>${portalEscape(row.data.preview)} · verifica della matrice demo</p>${suiteLink('audit','Apri registro modifiche')}`:''
});
defineFlow('piattaforma','42','Piattaforma e servizi SaaS',{
 view:platformRoles,create:platformRoles,item:'configurazione',display:['title','service','locale'],
 fields:[field('title','Entità di esempio'),choice('service','Servizio',['Servizio documenti','Portale HR','Supporto fornitore']),choice('locale','Lingua interfaccia proposta',['it','en','de']),field('contact','Riferimento amministrativo demo')],
 steps:[step('Bozza','Configurazione demo','Salva configurazione',['admin']),step('Configurazione demo','Sospesa','Sospendi configurazione demo',['admin'])],
 description:'Consulta configurazioni e disponibilità dei servizi. Identità, paese del contratto e lingua dell’interfaccia sono proprietà distinte.'
});
defineFlow('escalation','42','Escalation al fornitore',{
 view:['admin'],create:['admin'],item:'bozza assistenza fornitore',display:['title','provider'],
 fields:[field('title','Oggetto demo'),choice('provider','Fornitore di esempio',['Provider firme','Provider paghe','Supporto SaaS']),field('scope','Riepilogo tecnico dimostrativo','textarea')],
 steps:[step('Bozza','Pronta per revisione','Prepara riepilogo',['admin']),step('Pronta per revisione','Archiviata','Archivia simulazione',['admin'])],
 description:'Prepara il contesto per l’assistenza al fornitore. Il ticket interno continua a seguire la propria coda.'
});
defineFlow('software','45','Software, licenze e rinnovi',{
 view:['it','finance'],create:['it'],item:'abbonamento',display:['title','notice','renewal','seats','cost'],
 fields:[field('title','Applicazione di esempio'),field('notice','Termine di preavviso','date'),field('renewal','Data di rinnovo','date'),
 field('seats','Posti inclusi','number',{min:1,max:500,integer:true}),eur('cost','Costo annuo EUR')],
 beforeCreate(data){if(data.notice>data.renewal)throw Error('Il termine di preavviso deve precedere o coincidere con il rinnovo.');},
 steps:[step('Bozza','Approvato','Approva abbonamento',['finance'],{separate:true}),
 step('Approvato','Attivo in demo','Registra attivazione simulata',['it']),
 step('Attivo in demo','Attivo in demo','Assegna licenza demo',['it'],{fields:[personField],apply(row,data){
  const assignments=(row.data.assigned||=[]);
  if(assignments.includes(data.person))throw Error('La persona ha già una licenza.');
  if(assignments.length>=row.data.seats)throw Error('I posti disponibili sono esauriti.');
  assignments.push(data.person);
 }}),step('Attivo in demo','Attivo in demo','Registra revoca utenza',['it'],{fields:[personField],apply(row,data){
  if(!row.data.assigned?.includes(data.person))throw Error('La persona non ha una licenza attiva.');
  row.data.assigned=row.data.assigned.filter(id=>id!==data.person);
 }}),step('Attivo in demo','Cessazione richiesta','Registra disdetta demo',['finance'],{fields:[decisionReason],apply:remember()})],
 extras:row=>`<p>${row.data.assigned?.length||0} di ${row.data.seats} licenze assegnate</p>${role==='it'&&row.data.assigned?.length?`<p>${row.data.assigned.map(id=>portalEscape(portalPerson(id).name)).join(', ')}</p>`:''}`
});
defineFlow('configurabili','47','Campi e configurazioni personalizzate',{
 view:['admin','hr'],create:['admin'],item:'schema',display:['title','key','type','version'],
 fields:[field('title','Etichetta campo'),field('key','Chiave stabile'),choice('type','Tipo',['Testo','Numero','Data']),field('version','Versione'),field('purpose','Finalità demo','textarea')],
 beforeCreate(data,state){
  if(!/^[a-z][a-z0-9_]{2,31}$/.test(data.key))throw Error('Usa una chiave in minuscolo con lettere, cifre o underscore.');
  if(['iban','password','salary','retribuzione','codice_fiscale','mfa','ssn','segreto'].includes(data.key))throw Error('Questo dato richiede un dominio dedicato.');
  if(ownRecords('configurabili',state).some(row=>row.data.key===data.key))throw Error('La chiave esiste. Preparare una migrazione prima di cambiare lo schema.');
 },
 steps:[step('Bozza','Pubblicato','Pubblica schema',['admin']),step('Pubblicato','Ritirato','Ritira schema',['admin'],{fields:[decisionReason],apply:remember()})],
 extras:row=>row.status!=='Bozza'?suiteLink('dati-personalizzati/'+row.id,'Apri righe e storico'):''
});

// suite/special
const suiteSpecialCommands=new Map();
const suiteCommand=(id,handler)=>suiteSpecialCommands.set(id,handler);
const specialButton=(label,command,id='',style='outline')=>suiteButton(label,`data-suite-command="${command}" data-suite-id="${portalEscape(id)}"`,style);
const suiteMetrics=items=>`<div class="suite-metrics">${items.map(([label,value])=>`<div><span>${portalEscape(label)}</span><strong>${portalEscape(value)}</strong></div>`).join('')}</div>`;
const specialPanel=(title,body,action='')=>`<section class="panel portal-detail"><div class="section-line"><h2>${title}</h2>${action}</div>${body}</section>`;
function suiteList(rows){
 return rows.length?`<ul class="suite-list">${rows.map(row=>`<li>${row}</li>`).join('')}</ul>`:portalEmpty('Nessuna voce disponibile.');
}
function suiteTable(caption,headers,rows){
 if(!rows.length)return portalEmpty('Nessuna voce disponibile.');
 return `<div class="table-wrap" tabindex="0" aria-label="${portalEscape(caption)}"><table><thead><tr>${headers.map(h=>`<th scope="col">${portalEscape(h)}</th>`).join('')}</tr></thead><tbody>
 ${rows.map(row=>`<tr>${row.map((cell,i)=>i===0?`<th scope="row">${cell}</th>`:`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function specialMutation(command,title,fields,action,apply){
 suiteCommand(command,id=>openSuiteDialog(title,fields.map(item=>inputMarkup(item)).join(''),action,form=>{
  const actor=role,d=parseSuiteFields(form,fields);
  return suiteCommit(state=>{
   if(actor!==role)throw Error('Il contesto è cambiato.');
   return apply(state,id,d);
  });
 }));
}
function recordLink(id,row,text){
 return `<a class="portal-inline-link" data-record-open href="#moduli/${id}/${portalEscape(row.id)}">${portalEscape(text)}</a>`;
}
const suiteDay='2026-11-18';

defineScreen('rapporto','02','Rapporto di lavoro',['employee'],()=>{
 const person=portalPerson('francesco');
 return specialPanel('Dati del rapporto',`<dl class="portal-fields"><div><dt>Ruolo</dt><dd>${person.job}</dd></div><div><dt>Sede</dt><dd>${person.location}</dd></div><div><dt>Decorrenza demo</dt><dd>1 settembre 2026</dd></div><div><dt>Fonte</dt><dd>Anagrafica sintetica</dd></div></dl>
 <p>Referente ${portalPerson(person.manager).name}. I dati del rapporto sono consultabili nel contesto personale.</p>
 <div class="portal-actions"><a class="outline" href="#documenti/personali/contract">Apri facsimile contratto</a>${suiteLink('rettifiche','Richiedi rettifica')}</div>`);
});
const decisionFilters=new Map();
function decisionDate(module,row){
 const value=[row.data.deadline,row.data.due,row.data.notice,row.data.renewal,row.data.end,row.data.valid,...(['organico','ingressi','uscite','turni','performance','obiettivi-team'].includes(module.id)?[row.data.date]:[])].find(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d));
 return value||'';
}
function decisionQueue(){
 const state=readSuite();
 return [...suiteWorkflows.values()].flatMap(module=>ownRecords(module.id,state).filter(row=>
  row.status!=='Bozza'&&canSeeRecord(module,row)).map(row=>{
   const actions=module.steps.filter(action=>canAct(module,row,action));
   const published=/pubblicat/i.test(row.status);
   const finished=/^(completat[oa]|conclus[oa]|chius[oa]|respint[oa]|rifiutat[oa]|annullat[oa]|revocat[oa]|ritirat[oa]|archiviat[oa]|rimosso|assunto|non selezionato|ricevuta completa|accettata in demo|vinta|persa)$/i.test(row.status);
   const hasNextStep=module.steps.some(action=>action.from.includes(row.status));
   const category=published||finished||!hasNextStep?'done':actions.length?'todo':'waiting';
   return {module,row,actions,category};
  }));
}
defineScreen('attivita','04','Da fare e decisioni',staff,()=>{
 const queue=decisionQueue(),saved=decisionFilters.get(role)||{query:'',sort:'date',hidden:[],view:'todo'};
 decisionFilters.set(role,saved);
 const esc=portalEscape;
 return `<section class="panel decision-register" aria-label="Registro attività disponibili"><header class="decision-heading"><div><h2>Attività disponibili</h2></div><div class="decision-heading-actions"><details class="decision-columns"><summary>Colonne</summary><div>${[['context','Persona / riferimento'],['date','Data operativa'],['amount','Importo']].map(([id,label])=>`<label><input type="checkbox" data-decision-column="${id}" ${saved.hidden.includes(id)?'':'checked'}>${label}</label>`).join('')}</div></details><label class="decision-search-only"><span class="decision-sr-only">Cerca nelle attività</span><input id="decision-search" type="search" placeholder="Cerca pratica, persona o riferimento…" value="${esc(saved.query)}"></label></div></header><nav class="decision-views" aria-label="Stato delle attività">${[['todo','Da fare'],['waiting','In attesa'],['done','Pubblicate e concluse']].map(([id,label])=>`<button type="button" data-decision-view="${id}" aria-pressed="${(saved.view||'todo')===id}">${label}</button>`).join('')}</nav>
 <div class="table-wrap decision-table-wrap" tabindex="0" aria-label="Attività disponibili"><table class="decision-table"><caption class="decision-sr-only">Attività disponibili per ${esc(suiteRoles[role])}</caption><thead><tr><th scope="col">Pratica</th><th scope="col">Ambito</th><th scope="col" data-decision-col="context">Persona / riferimento</th><th scope="col">Stato</th><th scope="col" data-decision-col="date" aria-sort="${saved.sort==='date'?'ascending':'none'}"><button type="button" data-decision-sort="date">Data operativa ${saved.sort==='date'?'↑':''}</button></th><th scope="col" data-decision-col="amount">Importo</th><th scope="col">Passaggio disponibile</th><th scope="col"><span class="decision-sr-only">Apri dettaglio</span></th></tr></thead><tbody>${queue.map(({module:m,row:r,actions,category})=>{
 const title=flowTitle(m,r),context=r.data.person?portalPerson(r.data.person)?.name||r.data.person:r.data.client||r.data.vacancy||r.data.document||r.data.reference||'—';
 const date=decisionDate(m,r),amount=m.id==='acquisti'?r.data.quantity*r.data.price:['organico','software'].includes(m.id)?r.data.cost:r.data.amount??r.data.value??r.data.limit;
 const main=actions.find(a=>! /resp|rifiut|chiudi candidatura|bloc|ritir|revoc/i.test(a.label))||actions[0];
 const href='#moduli/'+m.id+'/'+r.id;
 return `<tr data-decision-row data-category="${category}" data-area="${esc(m.id)}" data-status="${esc(r.status)}" data-date="${esc(date||'9999')}" data-search="${esc([title,m.title,context,r.status,...actions.map(a=>a.label)].join(' '))}"><th scope="row"><a class="decision-record" data-record-open href="${esc(href)}">${esc(title)}</a></th><td>${esc(m.title)}</td><td data-decision-col="context">${esc(context)}</td><td>${flowBadge(r.status)}</td><td data-decision-col="date">${date?portalDate(date):'—'}</td><td class="decision-money" data-decision-col="amount">${typeof amount==='number'?cash(amount):'—'}${m.id==='organico'&&typeof amount==='number'?'<small>annuo previsto</small>':''}</td><td>${category==='todo'?`${esc(main.label)}${actions.length>1?`<small>Altri ${actions.length-1} esiti nel dettaglio</small>`:''}`:category==='waiting'?'In attesa di un passaggio':'Nessuna azione richiesta'}</td><td><a class="outline decision-open" data-record-open href="${esc(href)}" aria-label="Apri ${esc(title)}">${icon('chevron')}</a></td></tr>`;
 }).join('')}</tbody></table></div><p class="portal-empty" id="decision-empty" role="status" hidden></p></section>`;
});
function updateDecisionTable(){
 const table=document.querySelector('.decision-table');if(!table)return;
 const saved=decisionFilters.get(role);if(!saved)return;
 const search=document.querySelector('#decision-search');if(search&&search.value!==saved.query)search.value=saved.query;
 const rows=[...table.querySelectorAll('[data-decision-row]')];
 const view=saved.view||'todo';
 const matches=rows.filter(r=>r.dataset.category===view&&terms(saved.query).every(word=>terms(r.dataset.search).join(' ').includes(word)));
 matches.sort((a,b)=>saved.sort==='date'?a.dataset.date.localeCompare(b.dataset.date):b.dataset.date.localeCompare(a.dataset.date));
 rows.forEach(r=>r.hidden=true);matches.forEach(r=>{table.tBodies[0].append(r);r.hidden=false;});
 table.querySelectorAll('[data-decision-col]').forEach(cell=>cell.hidden=saved.hidden.includes(cell.dataset.decisionCol));
 const empty=document.querySelector('#decision-empty');empty.hidden=matches.length>0;
 empty.textContent=saved.query?'Nessuna attività trovata. Prova con altre parole.':view==='todo'?'Nessuna attività da fare.':view==='waiting'?'Nessuna attività in attesa.':'Nessuna attività pubblicata o conclusa.';
 document.querySelectorAll('[data-decision-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.decisionView===view)));
 const sort=table.querySelector('[data-decision-sort]');sort.textContent='Data operativa '+(saved.sort==='date'?'↑':'↓');sort.parentElement.setAttribute('aria-sort',saved.sort==='date'?'ascending':'descending');
}
document.addEventListener('input',e=>{if(e.target.id==='decision-search'){decisionFilters.get(role).query=e.target.value;updateDecisionTable();}});
document.addEventListener('change',e=>{const state=decisionFilters.get(role);if(!state)return;if(e.target.matches('[data-decision-column]')){state.hidden=e.target.checked?state.hidden.filter(id=>id!==e.target.dataset.decisionColumn):[...new Set([...state.hidden,e.target.dataset.decisionColumn])];updateDecisionTable();}});
document.addEventListener('click',e=>{const state=decisionFilters.get(role);if(!state)return;const view=e.target.closest('[data-decision-view]');if(view){state.view=view.dataset.decisionView;updateDecisionTable();return;}if(e.target.closest('[data-decision-sort]')){state.sort=state.sort==='date'?'date-desc':'date';updateDecisionTable();}});
defineScreen('calendario-team','08','Disponibilità del team',['manager','hr','facilities'],()=>{
 const absences=TimeVision.snapshot().absences.filter(item=>item.status==='Approvata'&&(role!=='manager'||managerBusinessUnit==='Business Central'));
 return specialPanel('Intervalli approvati',suiteTable('Disponibilità',['Persona','Dal','Al','Disponibilità'],absences.map(item=>[
  'Francesco Urilli',portalDate(item.from),portalDate(item.to||item.from),'Assente'
 ])));
});
const balanceStatements=[
 {label:'Ferie',unit:'giorni',items:[['2026-09-01','Saldo iniziale',12],['2026-11-01','Maturazione',2],['2026-11-03','Fruizione',-1]]},
 {label:'Permessi',unit:'ore',items:[['2026-09-01','Maturazione',16],['2026-10-10','Fruizione',-4]]},
 {label:'Banca ore',unit:'ore',items:[]}
];
defineScreen('saldi','09','Saldi ferie, permessi e banca ore',peopleRoles,()=>{
 const pending=TimeVision.snapshot().absences.filter(item=>item.status==='In approvazione').length;
 const selected=detail || 'riepilogo';
 const controls=`<nav class="portal-tabs" aria-label="Contatori"><a href="#moduli/saldi" ${selected==='riepilogo'?'aria-current="page"':''}>Riepilogo</a>${balanceStatements.map(item=>`<a href="#moduli/saldi/${item.label==='Banca ore'?'banca':item.label.toLowerCase()}" ${selected===(item.label==='Banca ore'?'banca':item.label.toLowerCase())?'aria-current="page"':''}>${item.label}</a>`).join('')}</nav>`;
 if(role!=='employee')return specialPanel('Stato fonti',suiteMetrics([['Ferie','Prospetto demo'],['Permessi','Prospetto demo'],['Banca ore','Non disponibile']])+'<p>Il saldo individuale è separato dalla disponibilità del team.</p>');
 const parts=balanceStatements.filter(statement=>selected==='riepilogo'||selected===(statement.label==='Banca ore'?'banca':statement.label.toLowerCase()));
 return controls+specialPanel('Prospetto dimostrativo',suiteMetrics(parts.map(item=>[
  item.label,item.items.length?item.items.reduce((sum,row)=>sum+row[2],0)+' '+item.unit:'Dato non disponibile'
 ]))+`<p>Fonte sintetica · aggiornamento ${portalDate(suiteDay)} · ${pending} richieste pendenti nel Timesheet, conteggiate a parte</p>`+
 (selected==='riepilogo'?'':suiteTable('Movimenti',['Data','Causale','Variazione'],parts.flatMap(item=>item.items.map(([date,label,change])=>[portalDate(date),label,(change>0?'+':'')+change+' '+item.unit])))));
});

const demoPrehireTasks=['Leggi le informazioni sul primo giorno','Controlla l’orario del colloquio di benvenuto','Consulta il regolamento facsimile'];
defineScreen('preboarding','13','Il tuo preboarding',['prehire'],()=>{
 const progress=readSuite().preferences.prehire||[];
 return specialPanel('Ingresso demo · 1 dicembre 2026',`<p>Referente People Operations. Le attività del preboarding riguardano il primo giorno di lavoro.</p>
 ${portalProgress(progress.length,demoPrehireTasks.length,'Avanzamento preboarding')}${suiteList(demoPrehireTasks.map((task,index)=>`<strong>${task}</strong>
 ${index===2?'<a class="portal-inline-link" href="people/documenti/regolamento-esempio.pdf" target="_blank" rel="noopener">Apri facsimile</a>':''}
 ${progress.includes(index)?portalBadge('Completata','green'):specialButton('Completa','prehire-task',String(index),'primary')}`))}`);
});
suiteCommand('prehire-task',id=>{
 const index=Number(id);
 if(role!=='prehire'||!Number.isInteger(index)||!demoPrehireTasks[index])return;
 suiteCommit(state=>{
  if(role!=='prehire')throw Error('Il contesto è cambiato.');
  const done=state.preferences.prehire||=[];
  if(!done.includes(index))done.push(index);
 }).then(()=>render()).catch(error=>peopleAnnounce(error.message));
});

function openRuns(id){
 const state=readSuite(),rows=ownRecords('esecuzioni',state);
 const visible=rows.filter(row=>['admin','hr'].includes(role)||row.data.tasks.some(t=>t.role===role));
 if(id){
  const row=visible.find(r=>r.id===id);
  if(!row)return suiteNoAccess();
  const visibleTasks=row.data.tasks.filter(task=>['admin','hr'].includes(role)||task.role===role);
  return specialPanel(portalEscape(row.data.title),`<p>Modello v${portalEscape(row.data.version)} · ${portalEscape(row.status)}</p>
   ${suiteList(visibleTasks.map(task=>{
    const done=row.data.done.includes(task.id),ready=task.needs.every(need=>row.data.done.includes(need));
    return `<strong>${portalEscape(task.title)}</strong> ${portalBadge(done?'Completata':ready?'Da fare':'In attesa prerequisiti',done?'green':'')}
    ${!done&&ready&&task.role===role?specialButton('Completa attività','run-task',row.id+'|'+task.id,'primary'):''}`;
   }))}`);
 }
 return specialPanel('Istanze del workflow',suiteList(visible.map(row=>recordLink('esecuzioni',row,row.data.title+' · '+row.status))),
  ['admin','hr'].includes(role)?specialButton('Avvia processo','run-new','','primary'):'');
}
defineScreen('esecuzioni','17','Esecuzioni workflow',staff,openRuns);
specialMutation('run-new','Avvia processo',[
 choice('template','Modello pubblicato',()=>ownRecords('workflow').filter(row=>row.status==='Pubblicato').map(row=>[row.id,row.data.title+' · v'+row.data.version])),
 field('reference','Riferimento univoco di esecuzione')
],'Avvia',(state,id,data)=>{
 if(!['admin','hr'].includes(role))throw Error('Contesto non autorizzato.');
 const template=ownRecords('workflow',state).find(row=>row.id===data.template&&row.status==='Pubblicato');
 if(!template)throw Error('La versione non è più pubblicata.');
 const duplicate=ownRecords('esecuzioni',state).find(row=>row.data.template===data.template&&row.data.reference===data.reference);
 if(duplicate)return {href:'#moduli/esecuzioni/'+duplicate.id,message:'Esecuzione esistente recuperata.'};
 const row={id:suiteId(),owner:role,status:'In corso',revision:0,history:[],data:{
  title:template.data.title,version:template.data.version,template:template.id,reference:data.reference,tasks:structuredClone(template.data.taskList),done:[]
 }};
 appendRecord(state,'esecuzioni',row);addSuiteEvent(state,'esecuzioni',row.id,'Avvio manuale');
 return {href:'#moduli/esecuzioni/'+row.id,message:'Esecuzione avviata.'};
});
specialMutation('run-task','Conferma attività',[],'Completa',(state,id)=>{
 const [record,taskId]=id.split('|'),row=ownRecords('esecuzioni',state).find(item=>item.id===record);
 const task=row?.data.tasks.find(item=>item.id===taskId&&item.role===role);
 if(!task||!task.needs.every(need=>row.data.done.includes(need)))throw Error('Attività non disponibile.');
 if(!row.data.done.includes(taskId)){
  row.data.done.push(taskId);
  if(row.data.done.length===row.data.tasks.length)row.status='Completata';
  addSuiteEvent(state,'esecuzioni',record,'Attività completata');
 }
 return {message:'Attività completata.'};
});

const demoPollAudience=['employee','manager','project','tutor','it'];
function pollMetrics(row){
 const scores=row.data.scores||[];
 if(scores.length<row.data.threshold)return null;
 const positive=scores.filter(value=>value>=9).length,negative=scores.filter(value=>value<=6).length;
 return {answers:scores.length,enps:Math.round((positive-negative)/scores.length*100),average:Math.round(scores.reduce((sum,n)=>sum+n,0)/scores.length*10)/10};
}
defineScreen('sondaggi','23','Sondaggi ed eNPS',['hr',...demoPollAudience],id=>{
 const state=readSuite(),rows=ownRecords('sondaggi',state).filter(row=>role==='hr'||row.status==='Pubblicato');
 if(!id)return specialPanel(role==='hr'?'Designer e partecipazione':'Sondaggi assegnati',
  suiteList(rows.map(row=>recordLink('sondaggi',row,row.data.title+' · '+row.status))),
  role==='hr'?specialButton('Crea sondaggio','poll-new','','primary'):'');
 const row=rows.find(item=>item.id===id);
 if(!row)return suiteNoAccess();
 const data=row.data,metrics=pollMetrics(row),isHR=role==='hr';
 const actions=isHR?(row.status==='Bozza'?specialButton('Pubblica sondaggio','poll-publish',id,'primary'):
  row.status==='Pubblicato'?specialButton('Chiudi raccolta','poll-close',id):''):
  data.answered?.includes(role)?portalBadge('Risposta registrata','green'):specialButton('Rispondi','poll-vote',id,'primary');
 return specialPanel(portalEscape(data.title),`<p>${portalEscape(data.question)}</p><p>Scadenza ${portalDate(data.due)} · ${portalEscape(row.status)} · Aggregazione demo</p>
  ${isHR?(metrics?suiteMetrics([['Risposte',metrics.answers],[data.kind==='rating'?'Valutazione media':'eNPS',data.kind==='rating'?chargeNumber.format(metrics.average)+' / 10':metrics.enps]]):'<p>Risultati non disponibili sotto la soglia configurata.</p>'):''}<div class="portal-actions">${actions}</div>`);
});
specialMutation('poll-new','Crea sondaggio eNPS',[
 field('title','Titolo'),field('question','Domanda 0–10','textarea'),field('due','Scadenza','date'),field('threshold','Soglia minima','number',{min:3,max:5,integer:true})
],'Salva bozza',(state,id,data)=>{
 if(role!=='hr')throw Error('Contesto non autorizzato.');
 const row=appendRecord(state,'sondaggi',{id:suiteId(),status:'Bozza',owner:role,data});
 return {href:'#moduli/sondaggi/'+row.id,message:'Bozza salvata.'};
});
function pollStatus(state,id,from,to){
 const row=ownRecords('sondaggi',state).find(item=>item.id===id);
 if(role!=='hr'||row?.status!==from)throw Error('Lo stato è cambiato.');
 row.status=to;addSuiteEvent(state,'sondaggi',id,to);return {message:'Stato aggiornato.'};
}
specialMutation('poll-publish','Pubblica sondaggio',[],'Pubblica',(state,id)=>pollStatus(state,id,'Bozza','Pubblicato'));
specialMutation('poll-close','Chiudi raccolta',[],'Chiudi',(state,id)=>pollStatus(state,id,'Pubblicato','Chiuso'));
specialMutation('poll-vote','Rispondi al sondaggio',[field('score','Valutazione da 0 a 10','number',{min:0,max:10,integer:true})],
 'Registra risposta demo',(state,id,d)=>{
  const row=ownRecords('sondaggi',state).find(item=>item.id===id);
  if(row?.status!=='Pubblicato'||row.data.due<localPortalDay(new Date())||!demoPollAudience.includes(role))throw Error('Il sondaggio non è disponibile.');
  const answered=row.data.answered||=[];
  if(answered.includes(role))throw Error('Hai già risposto.');
  answered.push(role);
  // Keep votes as an unordered distribution. Participant flags enforce the demo's single submission.
  (row.data.scores||=[]).push(d.score);row.data.scores.sort((a,b)=>a-b);
  return {message:'Risposta registrata nella simulazione.'};
 });
const reportKinds={
 charge:'Chargeability personale',team:'Organico del team',people:'Percorsi d’ingresso',finance:'Consuntivo economico'
};
const reportAccess={
 charge:['employee'],team:['manager'],people:['hr'],finance:['finance','director']
};
function reportAllowed(row,actor=role){
 if(actor==='manager'&&row.data.dataset==='team'&&(row.data.businessUnit||'Business Central')!==managerBusinessUnit)return false;
 return (row.owner===actor||row.data.recipient===actor)&&reportAccess[row.data.dataset]?.includes(actor);
}
function reportData(row,state){
 if(!reportAllowed(row))return null;
 const {dataset,period}=row.data;
 if(dataset==='charge'){
  const month=TimeVision.chargeability(Number(period.slice(0,4))).months[Number(period.slice(5))-1];
  return {metric:'Ore classificate',result:hoursLabel(month.classified),extra:month.percent===null?'Nessuna percentuale disponibile':percentLabel(month.percent),source:'Timesheet locale'};
 }
 if(dataset==='team'){
  const team=managedPeople();
  return {metric:'Riporti diretti',result:team.length,extra:managerBusinessUnit+' · '+[...new Set(team.map(person=>person.location))].join(', '),source:'Organigramma AGIC demo'};
 }
 if(dataset==='people'){
  const journeys=ownRecords('ingressi',state).filter(item=>item.data.date?.startsWith(period));
  return {metric:'Percorsi registrati',result:journeys.length,extra:journeys.filter(item=>item.status==='Completato').length+' completati',source:'Ingressi demo'};
 }
 const costs=ownRecords('costi',state).filter(item=>item.data.kind==='Consuntivo'&&item.data.period===period);
 return {metric:'Costi in consuntivo',result:costs.length?cash(costs.reduce((sum,item)=>sum+item.data.amount,0)):'Dato non disponibile',extra:costs.length+' voci',source:'Pianificazione finanziaria demo'};
}
defineScreen('report','36','Report e condivisione',['employee','manager','hr','finance','director'],id=>{
 const state=readSuite(),rows=ownRecords('report',state).filter(row=>reportAllowed(row)),row=rows.find(item=>item.id===id);
 if(id&&!row)return suiteNoAccess();
 if(row){
  const results=reportData(row,state);
  return specialPanel(portalEscape(row.data.title),suiteMetrics([[results.metric,results.result],['Periodo',row.data.period]])+
   `<p>${portalEscape(results.source)} · ${portalEscape(results.extra)}</p><div class="portal-actions">
   ${specialButton('Esporta riepilogo CSV','report-export',id)}
   ${row.owner===role?specialButton(row.data.recipient?'Cambia destinatario':'Condividi report','report-share',id):''}
   ${row.owner===role&&row.data.recipient?specialButton('Revoca condivisione','report-revoke',id):''}</div>`);
 }
 if(role==='employee'){
  const saved=rows.slice().sort((a,b)=>(b.data.period||'').localeCompare(a.data.period||''));
  return `<section class="panel portal-table-panel personal-reports"><div class="section-line"><div><h2>I miei report</h2><p class="portal-muted">Riepiloghi salvati per periodo. Apri un report per esportarlo o gestirne la condivisione.</p></div>${specialButton('Crea report','report-new','','primary')}</div>
  <label class="personal-reports-search"><span class="portal-sr-only">Cerca nei report personali</span><input id="personal-report-search" type="search" placeholder="Cerca per titolo, tipo o periodo…" autocomplete="off"></label>
  ${saved.length?`<div class="table-wrap" tabindex="0" aria-label="Report personali salvati"><table><thead><tr><th scope="col">Report</th><th scope="col">Periodo</th><th scope="col">Tipo</th><th scope="col">Condivisione</th><th scope="col"><span class="portal-sr-only">Apri dettaglio</span></th></tr></thead><tbody>${saved.map(item=>{
   const href='#moduli/report/'+encodeURIComponent(item.id),title=portalEscape(item.data.title),kind=portalEscape(reportKinds[item.data.dataset]||item.data.dataset),period=portalEscape(item.data.period||'—'),shared=item.data.recipient?'Condiviso':'Privato';
   return `<tr data-personal-report-row data-search="${portalEscape([item.data.title,reportKinds[item.data.dataset],item.data.period,shared].join(' '))}"><th scope="row"><a data-record-open href="${href}">${title}</a></th><td>${period}</td><td>${kind}</td><td><span class="badge">${shared}</span></td><td><a class="personal-report-open" data-record-open href="${href}" aria-label="Apri ${title}">${icon('chevron')}</a></td></tr>`;
  }).join('')}</tbody></table></div><p class="portal-empty" id="personal-report-empty" hidden>Nessun report trovato. Prova con altre parole.</p>`:'<p class="portal-empty">Non hai ancora salvato report. Crea il primo per ritrovare ed esportare un riepilogo per periodo.</p>'}</section>`;
 }
 return specialPanel('Libreria report',suiteList(rows.map(item=>recordLink('report',item,item.data.title+' · '+item.data.period))),
  Object.values(reportAccess).some(list=>list.includes(role))?specialButton('Crea report','report-new','','primary'):'');
});
document.addEventListener('input',event=>{
 if(event.target.id!=='personal-report-search')return;
 const query=event.target.value.trim().toLocaleLowerCase('it');
 const rows=[...document.querySelectorAll('[data-personal-report-row]')];
 rows.forEach(row=>{row.hidden=!row.dataset.search.toLocaleLowerCase('it').includes(query)});
 const empty=document.querySelector('#personal-report-empty');
 if(empty)empty.hidden=rows.some(row=>!row.hidden);
});
specialMutation('report-new','Definisci report',[
 field('title','Titolo'),periodField,choice('dataset','Fonte',()=>Object.entries(reportKinds).filter(([key])=>reportAccess[key].includes(role)))
],'Salva report',(state,id,data)=>{
 if(!reportAccess[data.dataset]?.includes(role))throw Error('Fonte non disponibile nel contesto corrente.');
 const row=appendRecord(state,'report',{id:suiteId(),status:'Disponibile',owner:role,data});
 addSuiteEvent(state,'report',row.id,'Creazione report');
 return {href:'#moduli/report/'+row.id,message:'Report salvato.'};
});
suiteCommand('report-share',id=>{
 const row=ownRecords('report').find(item=>item.id===id&&item.owner===role);
 if(!row)return;
 const fields=[choice('recipient','Destinatario demo',Object.entries(suiteRoles).filter(([key])=>key!==role&&key!=='casekeeper'&&key!=='prehire'))];
 openSuiteDialog('Condividi report',fields.map(item=>inputMarkup(item)).join('')+'<p class="portal-muted">Il destinatario usa i suoi permessi sulle fonti del report.</p>','Concedi accesso',form=>{
  const {recipient}=parseSuiteFields(form,fields);
  return suiteCommit(state=>{
   const current=ownRecords('report',state).find(item=>item.id===id&&item.owner===role);
   if(!current||!reportAccess[current.data.dataset]?.includes(recipient))throw Error('Il destinatario non ha accesso alla fonte.');
   current.data.recipient=recipient;addSuiteEvent(state,'report',id,'Condivisione autorizzata');
   return {message:'Report condiviso nel contesto demo.'};
  });
 });
});
specialMutation('report-revoke','Revoca report condiviso',[],'Revoca',(state,id)=>{
 const row=ownRecords('report',state).find(item=>item.id===id&&item.owner===role&&item.data.recipient);
 if(!row)throw Error('Condivisione non disponibile.');
 delete row.data.recipient;addSuiteEvent(state,'report',id,'Condivisione revocata');return {message:'Accesso revocato.'};
});
function csvQuoted(value){
 const text=String(value);
 return '"'+(/^[\s]*[=+@-]/.test(text)?"'":'')+text.replaceAll('"','""')+'"';
}
suiteCommand('report-export',id=>{
 const state=readSuite(),row=ownRecords('report',state).find(item=>item.id===id),data=row?reportData(row,state):null;
 if(!data)return peopleAnnounce('La fonte non è disponibile nel contesto.');
 const csv=[['Periodo','Metrica','Valore','Fonte'],[row.data.period,data.metric,data.result,data.source]].map(line=>line.map(csvQuoted).join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download='timevision-report.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),500);
});

let suiteKnowledgeAnswer=null;
const terms=value=>value.toLocaleLowerCase('it').normalize('NFD').replace(/\p{Diacritic}/gu,'').match(/[a-z0-9]{3,}/g)||[];
function procedureSources(actor){
 const local=portalArticles.map(article=>({title:article.title,body:article.body,href:'#servizi/procedure/'+article.id,version:'1'}));
 const published=ownRecords('redazione').filter(row=>row.status==='Pubblicata'&&(
  row.data.audience==='Tutti'||row.data.audience==='Solo IT'&&actor==='it'||row.data.audience==='Solo HR'&&actor==='hr'
 ));
 const newest=new Map();
 for(const row of published.sort((a,b)=>b.data.date.localeCompare(a.data.date)))if(!newest.has(row.data.title))newest.set(row.data.title,row);
 return [...local,...[...newest.values()].map(row=>({title:row.data.title,body:row.data.text,href:'#moduli/articoli/'+row.id,version:row.data.version}))];
}
defineScreen('articoli','30','Procedure pubblicate',staff,id=>{
 const articles=procedureSources(role),article=id?articles.find(item=>item.href==='#moduli/articoli/'+id):null;
 if(id&&!article)return suiteNoAccess();
 return article?specialPanel(portalEscape(article.title),`<p>Versione ${portalEscape(article.version)}</p><p class="portal-preserve">${portalEscape(article.body)}</p>`):
  specialPanel('Procedure consultabili',suiteList(articles.map(item=>`<a class="portal-inline-link" href="${item.href}">${portalEscape(item.title)}</a>`)));
});
defineScreen('assistente','37','Assistente e ricerca nelle procedure',staff,()=>{
 const answer=suiteKnowledgeAnswer?.actor===role?suiteKnowledgeAnswer:null;
 return specialPanel('Cerca nelle procedure autorizzate',`<form id="suite-knowledge"><label>Domanda <input name="question" required maxlength="250" placeholder="Come invio la quindicina?"></label><button class="primary" type="submit">Cerca nelle fonti</button></form>
 <p>Ricerca locale su fonti autorizzate. L’anteprima restituisce estratti e collegamenti.</p>
 ${answer?`<h3>${portalEscape(answer.question)}</h3>${answer.sources.length?suiteList(answer.sources.map(item=>`<a class="portal-inline-link" href="${item.href}">${portalEscape(item.title)}</a><p>${portalEscape(item.body.slice(0,500))}</p><small>Versione ${portalEscape(item.version)}</small>`)):'<p>Fonti insufficienti per rispondere. Puoi aprire il supporto interno.</p>'}`:''}
 <div class="portal-actions"><a class="outline" href="#servizi/ticket">Apri assistenza interna</a></div>`);
});
document.addEventListener('submit',event=>{
 if(event.target.id!=='suite-knowledge'||!staff.includes(role))return;
 event.preventDefault();
 const question=String(new FormData(event.target).get('question')).trim();
 const ignored=new Set(['come','quale','quali','cosa','posso','dove','fare','della','dello','per','nel','sono','che','con']);
 const keywords=terms(question).filter(term=>!ignored.has(term));
 const sources=procedureSources(role).map(item=>[item,terms(item.title+' '+item.body)])
  .map(([item,words])=>[item,keywords.filter(keyword=>words.some(word=>word===keyword||keyword.length>=5&&word.slice(0,4)===keyword.slice(0,4))).length])
  .filter(([,score])=>score>=Math.min(2,Math.max(1,keywords.length))).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([item])=>item);
 suiteKnowledgeAnswer={actor:role,question,sources};render();
});

defineScreen('audit','38','Registro modifiche',['admin'],()=>{
 const rows=readSuite().events.filter(event=>event.module!=='canale').slice(-100).reverse();
 return specialPanel('Eventi del portale demo',suiteTable('Registro',['Evento','Area','Contesto','Ora'],rows.map(item=>[
  portalEscape(item.action),portalEscape(item.module),portalEscape(suiteRoles[item.actor]),portalLabelDate(item.at)
 ]))+'<p>Il registro conserva eventi e riferimenti tecnici. I contenuti riservati rimangono nel canale dedicato.</p>');
});

function localNotifications(state=readSuite()){
 const settings=state.preferences[role]||{};
 const list=state.events.flatMap(event=>{
  const module=suiteWorkflows.get(event.module),row=module&&ownRecords(module.id,state).find(r=>r.id===event.record);
  if(!row||row.owner!==role||event.actor===role||!canSeeRecord(module,row)||settings.hidden?.includes(module.area))return [];
  return [{id:event.id,href:'#moduli/'+module.id+'/'+row.id,title:module.title,at:event.at,read:settings.read?.includes(event.id)}];
 });
 if(role==='employee'&&!settings.hidden?.includes('07'))for(const reminder of settings.reminders||[]){
  list.push({id:reminder.id,href:'#timesheet/'+reminder.period,title:'Chiusura quindicina',at:reminder.at,read:settings.read?.includes(reminder.id)});
 }
 return list.sort((a,b)=>b.at.localeCompare(a.at)).slice(0,25);
}
defineScreen('notifiche','39','Notifiche, preferenze e scadenze',staff,()=>{
 const state=readSuite(),rows=localNotifications(state),settings=state.preferences[role]||{};
 const period=TimeVision.period(TimeVision.today);
 return specialPanel('Centro notifiche',suiteList(rows.map(row=>`<a class="portal-inline-link" href="${row.href}">${portalEscape(row.title)}</a> <span>${portalLabelDate(row.at)}</span>
  ${row.read?portalBadge('Letta'):specialButton('Segna letta','notification-read',row.id)}`)))+
  specialPanel('Preferenze in-app',`<p>Promemoria della quindicina ${settings.reminder?('alle '+portalEscape(settings.reminder)):'non impostato'}. ${period.sent?'La quindicina è già stata inviata.':'La quindicina è aperta.'}</p>
  <div class="portal-actions">${specialButton('Configura preferenze','notification-settings')}
  ${role==='employee'?specialButton('Prova controllo di chiusura','notification-preview')+'<a class="text-link" href="#impostazioni">Preferenze TimeVision →</a>':''}</div>`);
});
suiteCommand('notification-read',id=>{
 suiteCommit(state=>{
  if(!localNotifications(state).some(row=>row.id===id))throw Error('Notifica non disponibile.');
  const settings=state.preferences[role]||={};
  const read=settings.read||=[];
  if(!read.includes(id))read.push(id);
 }).then(()=>render()).catch(error=>peopleAnnounce(error.message));
});
suiteCommand('notification-settings',()=>{
 const settings=readSuite().preferences[role]||{};
 const fields=[choice('area','Area da modificare',suiteAreas.map(area=>[area.id,area.title]),{optional:true}),
  choice('enabled','Aggiornamenti area selezionata',['Mostra','Nascondi'],{optional:true}),
  field('reminder','Ora promemoria locale','time',{optional:true,initial:settings.reminder||''})];
 openSuiteDialog('Preferenze in-app',fields.map(item=>inputMarkup(item)).join(''),'Salva preferenze',form=>{
  const data=parseSuiteFields(form,fields);
  return suiteCommit(state=>{
   if(!staff.includes(role))throw Error('Contesto non autorizzato.');
   if(Boolean(data.area)!==Boolean(data.enabled))throw Error('Se scegli un’area, indica anche se mostrare o nascondere gli aggiornamenti.');
   const settings=state.preferences[role]||={};
   const hidden=new Set(settings.hidden||[]);
   if(data.area&&data.enabled==='Nascondi')hidden.add(data.area);
   if(data.area&&data.enabled==='Mostra')hidden.delete(data.area);
   settings.hidden=[...hidden];settings.reminder=data.reminder;
   return {message:'Preferenze in-app salvate.'};
  });
 });
});
specialMutation('notification-preview','Prova controllo di chiusura',[],'Esegui simulazione',(state,id)=>{
 if(role!=='employee')throw Error('Contesto non autorizzato.');
 const settings=state.preferences.employee||={};
 const period=TimeVision.period(TimeVision.today);
 if(!settings.reminder||settings.hidden?.includes('07'))return {message:'Promemoria non configurato per il Timesheet.'};
 if(period.sent)return {message:'Promemoria omesso: la quindicina è già stata inviata.'};
 const reminders=settings.reminders||=[];
 if(reminders.some(item=>item.period===period.start))return {message:'Il promemoria locale esiste già per questa quindicina.'};
 reminders.push({id:'reminder-'+period.start,period:period.start,at:demoNow()});
 return {message:'Promemoria registrato nel centro notifiche demo.'};
});

function parseDemoImport(csv){
 const lines=csv.replace(/^\ufeff/,'').split(/\r?\n/).filter(line=>line.trim().length);
 if(lines.shift()?.trim()!=='id;tipo;etichetta')throw Error('L’intestazione richiesta è id;tipo;etichetta.');
 if(!lines.length||lines.length>100)throw Error('Inserisci da 1 a 100 righe dimostrative.');
 const seen=new Set(),rows=[];
 const errors=[];
 lines.forEach((line,index)=>{
  const columns=line.split(';').map(value=>value.trim()),[id,type,label]=columns;
  if(columns.length!==3||!(/^[a-zA-Z0-9_-]{1,35}$/).test(id)||!['team','sede'].includes(type)||!label||label.length>100||seen.has(id)){
   errors.push('Riga '+(index+2)+': controlla identificativo, tipo team/sede e unicità.');
  }else{
   seen.add(id);rows.push({id,type,label});
  }
 });
 return {rows,errors};
}
defineScreen('import','40','Connessioni e import guidato',['admin','it'],id=>{
 const state=readSuite(),runs=ownRecords('import',state),row=runs.find(item=>item.id===id);
 if(id&&!row)return suiteNoAccess();
 if(row)return specialPanel('Anteprima import demo',
  `<p>${portalEscape(row.status)} · ${row.data.rows.length} righe valide</p>${row.data.errors.length?suiteList(row.data.errors.map(portalEscape)):''}
  ${suiteTable('Valori da importare',['ID','Tipo','Etichetta'],row.data.rows.map(item=>[portalEscape(item.id),portalEscape(item.type),portalEscape(item.label)]))}
  ${row.status==='Anteprima'&&!row.data.errors.length?specialButton('Conferma import locale','import-apply',id,'primary'):''}`);
 return specialPanel('Connessioni aziendali',suiteMetrics([['Entra','Da configurare'],['Business Central','Da configurare'],['TimeVision','Motore locale']])+
  '<p>La gestione delle credenziali, i mapping aziendali e gli esiti provider richiedono un servizio autorizzato.</p>')+
  specialPanel('Import di anagrafiche demo',suiteList(runs.map(item=>recordLink('import',item,item.status+' · '+portalLabelDate(item.data.at)))),
   specialButton('Prepara import','import-new','','primary'));
});
specialMutation('import-new','Anteprima import CSV',[
 field('csv','Dati demo con intestazione id;tipo;etichetta','textarea',{maxlength:22000,rows:7})
],'Verifica righe',(state,id,data)=>{
 if(!['admin','it'].includes(role))throw Error('Contesto non autorizzato.');
 const parsed=parseDemoImport(data.csv);
 const row=appendRecord(state,'import',{id:suiteId(),status:'Anteprima',data:{...parsed,at:demoNow()},owner:role});
 return {href:'#moduli/import/'+row.id,message:'Anteprima preparata. Il catalogo è disponibile dopo conferma.'};
});
specialMutation('import-apply','Conferma import locale',[],'Importa',(state,id)=>{
 const row=ownRecords('import',state).find(item=>item.id===id);
 if(!['admin','it'].includes(role)||row?.status!=='Anteprima'||row.data.errors.length)throw Error('Anteprima non applicabile.');
 const existing=ownRecords('catalogo-import',state),pending=[];
 for(const item of row.data.rows){
  const current=existing.find(entry=>entry.id===item.id);
  if(!current)pending.push(item);
  else if(current.type!==item.type||current.label!==item.label)throw Error('Conflitto per '+item.id+'. Versione presente: '+current.label+'. Versione in import: '+item.label+'.');
 }
 for(const item of pending)appendRecord(state,'catalogo-import',item);
 row.status=pending.length?'Importata in demo':'Già acquisita';
 addSuiteEvent(state,'import',id,row.status);
 return {message:`${pending.length} nuove righe importate nella demo.`};
});

defineScreen('canale','41','Canale riservato dedicato',['employee','casekeeper'],id=>{
 if(role==='employee')return specialPanel('Accesso al canale aziendale','<p>Il provider aziendale è da configurare. Puoi provare il percorso con una pratica precompilata di esempio.</p>'+
  '<div class="portal-actions"><a class="outline" href="#moduli/canale/demo">Apri scenario di prova</a></div>'+
  (id==='demo'?'<div class="suite-callout"><strong>Scenario sintetico</strong><p>Riferimento DEMO-R001 · verifica di un processo interno. Nel portale locale non vengono raccolti testo, identità o allegati.</p></div>':''));
 const status=readSuite().preferences.protectedScenario||'Da esaminare';
 return specialPanel('Coda riservata sintetica',`<p>Riferimento DEMO-R001 · ${portalEscape(status)}</p>
 ${status==='Da esaminare'?specialButton('Esamina scenario','protected-review'):''}<p>La simulazione è isolata dalla ricerca, dalle notifiche e dal registro generale.</p>`);
});
specialMutation('protected-review','Esamina scenario di prova',[],'Registra verifica',(state,id)=>{
 if(role!=='casekeeper'||state.preferences.protectedScenario)throw Error('Scenario non disponibile.');
 state.preferences.protectedScenario='Esaminato in demo';
 return {message:'Scenario sintetico esaminato.'};
});

defineScreen('dati-personalizzati','47','Righe personalizzate',['admin','hr'],id=>{
 const state=readSuite(),schema=ownRecords('configurabili',state).find(row=>row.id===id&&row.status!=='Bozza');
 if(!schema)return suiteNoAccess();
 return specialPanel(portalEscape(schema.data.title)+' · '+portalEscape(schema.data.version),
 suiteTable('Righe',['Persona demo','Valore','Aggiornamento'],ownRecords('dati-personalizzati',state).filter(row=>row.data.schema===id).map(row=>[
  portalEscape(portalPerson(row.data.person).name),portalEscape(row.data.value),portalLabelDate(row.data.at)
 ])),schema.status==='Pubblicato'&&role==='hr'?specialButton('Registra valore','custom-value',id,'primary'):'');
});
suiteCommand('custom-value',id=>{
 const schema=ownRecords('configurabili').find(row=>row.id===id&&row.status==='Pubblicato');
 if(!schema||role!=='hr')return;
 const fields=[personField,field('value','Valore di esempio',{Testo:'text',Numero:'number',Data:'date'}[schema.data.type])];
 openSuiteDialog('Registra valore demo',fields.map(item=>inputMarkup(item)).join(''),'Salva valore',form=>{
  const data=parseSuiteFields(form,fields);
  return suiteCommit(state=>{
   const current=ownRecords('configurabili',state).find(row=>row.id===id&&row.status==='Pubblicato');
   if(!current||role!=='hr')throw Error('Lo schema non è più pubblicato per il contesto.');
   appendRecord(state,'dati-personalizzati',{id:suiteId(),data:{...data,schema:id,version:current.data.version,at:demoNow()}});
   addSuiteEvent(state,'dati-personalizzati',id,'Salvataggio valore demo');return {message:'Versione del valore salvata.'};
  });
 });
});

defineFlow('migrazione-campi','47','Migrazione di campi personalizzati',{
 view:['admin'],create:['admin'],item:'migrazione',display:['schema','newType','version'],
 describe:row=>row.data.title,
 fields:[
  choice('schema','Schema pubblicato',()=>ownRecords('configurabili').filter(row=>row.status==='Pubblicato').map(row=>[row.id,row.data.title+' · '+row.data.version])),
  choice('newType','Nuovo tipo',['Testo','Numero','Data']),field('version','Nuova versione')
 ],
 beforeCreate(data,state){
  const current=ownRecords('configurabili',state).find(item=>item.id===data.schema&&item.status==='Pubblicato');
  if(!current||current.data.version===data.version||current.data.type===data.newType)throw Error('Scegli un nuovo tipo e una nuova versione.');
  if(ownRecords('configurabili',state).some(row=>row.data.key===current.data.key&&row.data.version===data.version))throw Error('Quella versione esiste già.');
  data.title=current.data.title;
 },
 steps:[step('Bozza','Validata','Calcola anteprima',['admin'],{apply(row,d,state){
  const previous=ownRecords('dati-personalizzati',state).filter(item=>item.data.schema===row.data.schema);
  const newest=new Map();
  for(const item of previous)if(!newest.has(item.data.person))newest.set(item.data.person,item);
  const rows=[...newest.values()].map(item=>{
   const value=String(item.data.value);
   if(row.data.newType==='Testo')return {person:item.data.person,value};
   if(row.data.newType==='Numero'&&/^-?\d+(\.\d+)?$/.test(value)&&Number.isFinite(Number(value)))return {person:item.data.person,value:Number(value)};
   if(row.data.newType==='Data'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value)return {person:item.data.person,value};
   return {person:item.data.person,error:'Conversione non valida'};
  });
  row.data.preview=rows;
  row.data.rowRefs=previous.map(item=>item.id).join(',');
  return rows.some(item=>item.error)?'Da correggere':null;
 }}),step('Validata','Applicata','Applica nuova versione',['admin'],{apply(row,d,state){
  const original=ownRecords('configurabili',state).find(item=>item.id===row.data.schema&&item.status==='Pubblicato');
  const source=ownRecords('dati-personalizzati',state).filter(item=>item.data.schema===row.data.schema).map(item=>item.id).join(',');
  if(!original||source!==row.data.rowRefs||ownRecords('configurabili',state).some(item=>item.data.key===original.data.key&&item.data.version===row.data.version))throw Error('Schema o valori modificati dopo l’anteprima. Prepara una nuova migrazione.');
  const next={id:suiteId(),data:{...original.data,version:row.data.version,type:row.data.newType},owner:role,status:'Pubblicato',revision:0,history:[]};
  recordEvent(next,'Nuova versione da migrazione');appendRecord(state,'configurabili',next);
  original.status='Ritirato';recordEvent(original,'Sostituito da nuova versione');
  for(const value of row.data.preview)appendRecord(state,'dati-personalizzati',{id:suiteId(),data:{...value,schema:next.id,version:next.data.version,at:demoNow()}});
  row.data.newSchema=next.id;
 }})],
 extras(row){return row.data.preview?suiteTable('Anteprima migrazione',['Persona demo','Valore / esito'],
  row.data.preview.map(item=>[portalEscape(portalPerson(item.person).name),portalEscape(item.error??item.value)])):'';
 }
});

// suite/fixtures
function suiteInitialTables(){
 const at='2026-11-18T09:00:00.000Z';
 const sample=(id,owner,status,data)=>({id,owner,status,data,revision:1,history:[{text:'Dati dimostrativi iniziali',actor:owner,at}]});
 return {
  posizioni:[sample('demo-posizione-bc','hr','Attiva',{title:'Consulente Business Central',family:'Delivery ERP',level:'Specialist',date:'2026-09-01',expectation:'Configura, testa e documenta i flussi funzionali.'})],
  turni:[
   sample('demo-turno-roma','manager','Pubblicato',{title:'Supporto rilascio',person:'francesco',date:'2026-11-30',from:'09:00',to:'13:00',site:'Roma'}),
   sample('demo-turno-bozza','manager','Bozza',{title:'Copertura pomeridiana',person:'marco',date:'2026-11-30',from:'14:00',to:'18:00',site:'Milano'})
  ],
  ingressi:[sample('demo-ingresso-riva','hr','Preboarding',{title:'Adele Costa · scenario demo',date:'2026-12-01',tutor:'elena',note:'Colloquio di benvenuto e verifica prima dell’ingresso.'})],
  recruiting:[sample('demo-candidatura-test','recruiter','Screening',{title:'Daria Neri · scenario demo',vacancy:'Analista applicativo',source:'Pipeline demo'})],
  performance:[sample('demo-review','hr','Aperto',{title:'Confronto di fine semestre',from:'2026-11-18',due:'2026-12-18',reviewer:'giulia',question:'Quale risultato di progetto vuoi discutere nel prossimo colloquio?',frozenReviewer:'giulia'})],
  bacheca:[sample('demo-bacheca-bc','hr','Pubblicata',{title:'Incontro community Business Central',audience:'Business Central',date:'2026-11-20',text:'Il team condivide i casi di test riutilizzabili e le novità del progetto.'})],
  inventario:[sample('demo-asset-monitor','it','Disponibile',{title:'Monitor per nuova postazione',serial:'DEMO-MON-041',category:'Monitor'})],
  applicazioni:[sample('demo-accesso','employee','Richiesta',{title:'Power BI · Lettura',due:'2026-12-18',motivation:'Consultazione dei report di progetto di esempio.'})],
  acquisti:[sample('demo-ordine-acquisto','employee','Approvata',{title:'Accessori per postazione demo',supplier:'Forniture Roma · demo',quantity:4,price:1250,motivation:'Sostituzione materiale di test.'})],
  vendite:[sample('demo-opportunita','project','Qualificata',{title:'Supporto al rilascio ERP',client:'Tanks International',value:250000,date:'2026-11-18'})],
  costi:[
   sample('demo-piano-costi','finance','Riconciliato',{title:'Costi ERP previsti',period:'2026-11',kind:'Scenario pianificato',source:'Piano HR demo',amount:150000,reference:'PIANO-ERP-DEMO',date:'2026-11-18'}),
   sample('demo-consuntivo','finance','Riconciliato',{title:'Costi ERP a consuntivo',period:'2026-11',kind:'Consuntivo',source:'ERP demo',amount:132000,reference:'ERP-GEN-DEMO',date:'2026-11-18'})
  ],
  report:[sample('demo-report-costi','finance','Disponibile',{title:'Consuntivo economico · Novembre',dataset:'finance',period:'2026-11'})],
  redazione:[sample('demo-procedura-it','it','Pubblicata',{title:'Verifica tecnica dispositivo demo',version:'1.0',date:'2026-11-18',audience:'Solo IT',text:'Verifica tecnica AGIC per il catalogo dispositivi di prova.'})],
  sondaggi:[sample('demo-enps','hr','Pubblicato',{
   title:'Clima e modalità di lavoro',question:'Quanto consiglieresti AGIC come luogo in cui lavorare?',due:'2026-12-31',threshold:3,scores:[7,8],answered:['tutor','it']
  })]
 };
}

// suite/organizzazione
// Read employment as of an effective date. Approvals and assignments stay immutable in their own records.
const orgCorrectionFields = {'Contatto aziendale':'contact','Sede di lavoro':'location','Qualifica':'job'};
const orgWorkFields = {contact:'Contatto aziendale',location:'Sede di lavoro',job:'Qualifica',manager:'Responsabile',team:'Team',entity:'Entità legale',level:'Livello',positionId:'Posizione'};
const orgStart = '2026-09-01';
const orgAsOf = () => TimeVision.today;
function orgValidDate(value) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < orgStart || value > '9999-12-31')return false;
 const date=new Date(value+'T12:00:00Z');
 return Number.isFinite(date.valueOf()) && date.toISOString().slice(0,10)===value;
}
function orgBaseline(id) {
 const seed=portalPeople.find(person=>person.id===id);
 if(!seed)return null;
 const alias=seed.name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll(' ','.');
 return {...seed,entity:'AGIC Technology',contact:alias+'@agic.example',workHours:40,level:seed.level||'Consultant',positionId:seed.positionId||(id==='francesco'?'demo-posizione-bc':null)};
}
function orgVersions(state) {
 const changes=[];
 for(const row of ownRecords('rettifiche',state)) {
  const d=row.data, key=orgCorrectionFields[d.title];
  if(row.status==='Accolta' && key && orgValidDate(d.date))changes.push({id:row.id,person:d.person||'francesco',date:d.date,from:'rettifiche',patch:{[key]:d.value}});
 }
 for(const row of ownRecords('struttura',state)) {
  const d=row.data;
  if(row.status==='Confermata'&&d.assignment)changes.push({id:row.id,person:d.person,date:d.date,from:'struttura',patch:d.assignment});
 }
 return changes.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
}
function orgPersonAt(id,date=orgAsOf(),versions=orgVersions(readSuite())) {
 const person=orgBaseline(id);
 if(!person||date<orgStart)return null;
 for(const v of versions)if(v.person===id&&v.date<=date)Object.assign(person,v.patch);
 return person;
}
function orgRoster(date,versions) {
 return portalPeople.map(person=>orgPersonAt(person.id,date,versions)).filter(Boolean);
}
function orgCheckVersion(state,person,date,patch,original) {
 if(!orgValidDate(date))throw Error('Scegli una decorrenza dal 1 settembre 2026.');
 const versions=orgVersions(state),snapshot=orgPersonAt(person,date,versions);
 if(!snapshot)throw Error('Il rapporto di lavoro non è disponibile.');
 for(const key of Object.keys(patch)) {
  if(versions.some(v=>v.person===person&&v.date===date&&Object.hasOwn(v.patch,key)))throw Error('Esiste già una variazione di '+orgWorkFields[key]+' con questa decorrenza.');
  if(original && original[key]!==snapshot[key])throw Error('Il dato originale è cambiato. Valore alla decorrenza: '+(snapshot[key]||'nessuno')+'. Rivedi la proposta.');
 }
 return snapshot;
}
function orgValidateCorrection(data) {
 if(!Object.hasOwn(orgCorrectionFields,data.title))throw Error('Il campo non è rettificabile.');
 if(data.title==='Contatto aziendale' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$|^\+?[\d ()-]{6,30}$/.test(data.value))throw Error('Inserisci una e-mail di lavoro o un numero di telefono aziendale valido.');
 if(!data.value||data.value.length>140)throw Error('Il valore proposto deve contenere da 1 a 140 caratteri.');
 return orgCorrectionFields[data.title];
}
const orgCorrections=suiteWorkflows.get('rettifiche');
orgCorrections.view=['employee','hr'];
orgCorrections.beforeCreate=(data,state)=>{
 const key=orgValidateCorrection(data);
 const current=orgCheckVersion(state,'francesco',data.date,{[key]:data.value});
 if(data.value===current[key])throw Error('Il valore proposto coincide con il dato alla decorrenza.');
 Object.assign(data,{person:'francesco',original:{[key]:current[key]}});
};
orgCorrections.steps.find(item=>item.to==='Accolta').apply=(row,_values,state)=>{
 const d=row.data,key=orgValidateCorrection(d);
 orgCheckVersion(state,d.person||'francesco',d.date,{[key]:d.value},d.original);
};
const orgRefusal=orgCorrections.steps.find(item=>item.to==='Rifiutata');
orgRefusal.fields=[field('decisionNote','Motivo del rifiuto','textarea')];
orgRefusal.apply=(row,data)=>{row.data.decisionNote=data.decisionNote;};
orgCorrections.extras=row=>{
 const d=row.data,key=orgCorrectionFields[d.title],before=d.original?.[key];
 return (before!==undefined?`<p>Valore alla richiesta · ${portalEscape(before||'—')}</p>`:'')+(row.status==='Accolta'?`<p>${d.date>orgAsOf()?'Aggiornamento programmato per il':'Aggiornamento valido dal'} ${portalDate(d.date)}.</p>`:'');
};
const orgManagerOptions=()=>[['nessuno','Nessun responsabile'],...portalPeople.map(p=>[p.id,p.name])];
const orgPositions=()=>ownRecords('posizioni').filter(row=>row.status==='Attiva').map(row=>[row.id,row.data.title+' · '+row.data.level]);
function orgAssignmentPatch(data,state) {
 const pos=data.position?ownRecords('posizioni',state).find(row=>row.id===data.position&&row.status==='Attiva'&&row.data.date<=data.date):null;
 if(data.position&&!pos)throw Error('La posizione deve essere attiva alla decorrenza.');
 return {...(data.team?{team:data.team}:{}),...(data.manager?{manager:data.manager==='nessuno'?null:data.manager}:{}),...(data.site?{location:data.site}:{}),...(pos?{positionId:pos.id,job:pos.data.title,level:pos.data.level}:{})};
}
function orgCheckHierarchy(state,person,date,patch) {
 const versions=orgVersions(state);
 const dates=new Set([date,...versions.filter(v=>v.date>date&&Object.hasOwn(v.patch,'manager')).map(v=>v.date)]);
 if(!Object.hasOwn(patch,'manager'))return;
 const all=[...versions,{person,date,patch,id:'',from:'struttura'}].sort((a,b)=>a.date.localeCompare(b.date));
 for(const day of dates){
  const byId=new Map(orgRoster(day,all).map(p=>[p.id,p]));
  for(const p of byId.values()){
   const seen=new Set();let current=p;
   while(current){
    if(seen.has(current.id))throw Error('La relazione crea un ciclo nell’organigramma al '+portalDate(day)+'.');
    seen.add(current.id);current=byId.get(current.manager);
   }
  }
 }
}
defineFlow('struttura','03','Assegnazioni organizzative',{
 view:['hr'],create:['hr'],item:'assegnazione',display:['person','date','team'],
 description:'Aggiorna team, sede, responsabile o posizione con una decorrenza. La conferma aggiorna rapporto e organigramma.',
 fields:[personField,effectiveDate,choice('team','Nuovo team',[...new Set(portalPeople.map(person=>person.team))],{optional:true}),choice('manager','Nuovo responsabile',orgManagerOptions,{optional:true}),choice('site','Nuova sede',['Roma','Milano','Bologna'],{optional:true}),choice('position','Nuova posizione',orgPositions,{optional:true}),decisionReason],
 describe:row=>portalPerson(row.data.person)?.name||'Assegnazione',
 beforeCreate(data,state){
  const patch=orgAssignmentPatch(data,state),current=orgCheckVersion(state,data.person,data.date,patch);
  if(!Object.keys(patch).some(k=>patch[k]!==current[k]))throw Error('Indica almeno una variazione rispetto alla situazione alla decorrenza.');
  orgCheckHierarchy(state,data.person,data.date,patch);
  data.original=Object.fromEntries(Object.keys(patch).map(k=>[k,current[k]]));
 },
 steps:[step('Bozza','Confermata','Conferma assegnazione',['hr'],{apply(row,_,state){
  const d=row.data,patch=orgAssignmentPatch(d,state);
  orgCheckVersion(state,d.person,d.date,patch,d.original);orgCheckHierarchy(state,d.person,d.date,patch);
  d.assignment=patch;
 }}),step('Bozza','Annullata','Annulla proposta',['hr'])]
});
const orgArchivePosition=suiteWorkflows.get('posizioni').steps.find(t=>t.to==='Archiviata');
orgArchivePosition.apply=(row,_,state)=>{
 const versions=orgVersions(state),today=orgAsOf();
 const relevant=[today,...versions.filter(v=>v.date>today).map(v=>v.date)];
 if(relevant.some(day=>orgRoster(day,versions).some(p=>p.positionId===row.id)))throw Error('La posizione ha assegnazioni attuali o future. Riassegna le persone prima di archiviarla.');
};

const orgLinks=(items)=>`<div class="portal-actions">${items.map(([href,label])=>`<a class="outline" href="${href}">${portalEscape(label)}</a>`).join('')}</div>`;
const orgFields=items=>`<dl class="portal-fields">${items.map(([k,v])=>`<div><dt>${portalEscape(k)}</dt><dd>${portalEscape(v??'—')}</dd></div>`).join('')}</dl>`;
const orgPersonLink=(p)=>`<a class="portal-inline-link" href="#persone/directory/${portalEscape(p.id)}">${portalEscape(p.name)}</a>`;
const orgDateMemory=new Map();
function orgAsOfInput(id,date){
 return `<label class="portal-search">Situazione al<input type="date" data-org-as-of="${portalEscape(id)}" min="${orgStart}" value="${portalEscape(date)}"></label>`;
}
document.addEventListener('change',event=>{
 const control=event.target.closest('[data-org-as-of]');
 if(!control)return;
 if(!orgValidDate(control.value)){control.setCustomValidity('Scegli una data dal 1 settembre 2026.');control.reportValidity();control.setCustomValidity('');return;}
 orgDateMemory.set(control.dataset.orgAsOf,control.value);render();
 document.querySelector('[data-org-as-of]')?.focus({preventScroll:true});
});
const orgPrivateFields=[field('personalEmail','E-mail personale','email',{optional:true}),field('phone','Telefono personale','tel',{optional:true}),field('emergencyName','Referente di emergenza','text',{optional:true}),field('emergencyPhone','Telefono di emergenza','tel',{optional:true})];
function orgSaveContacts(state,values,revision){
 if(role!=='employee')throw Error('I recapiti personali si modificano dal proprio profilo.');
 const current=state.preferences.personalContacts?.francesco||{};
 if((current.revision||0)!==revision)throw Error('I recapiti sono stati aggiornati. Riapri il modulo per confrontarli.');
 if(values.personalEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.personalEmail))throw Error('Inserisci un indirizzo e-mail valido.');
 for(const number of [values.phone,values.emergencyPhone])if(number&&!/^\+?[\d ()-]{6,30}$/.test(number))throw Error('Controlla il numero di telefono.');
 if(Boolean(values.emergencyName)!==Boolean(values.emergencyPhone))throw Error('Compila insieme nome e telefono del contatto di emergenza.');
 (state.preferences.personalContacts||={}).francesco={...values,revision:revision+1,at:demoNow()};
 addSuiteEvent(state,'dati-personali','francesco','Aggiornamento recapiti personali');
 return {message:'Recapiti personali salvati.'};
}
suiteCommand('org-contacts',()=>{
 if(role!=='employee')return;
 const previous=readSuite().preferences.personalContacts?.francesco||{};
 openSuiteDialog('Modifica recapiti personali',orgPrivateFields.map(f=>inputMarkup(f,previous[f.id])).join(''),'Salva recapiti',form=>{
  const values=parseSuiteFields(form,orgPrivateFields);
  return suiteCommit(state=>orgSaveContacts(state,values,previous.revision||0));
 });
});
defineScreen('dati-personali','02','Dati personali',['employee'],()=>{
 const contact=readSuite().preferences.personalContacts?.francesco||{};
 const shared=orgPersonAt('francesco');
 return specialPanel('Recapiti personali',orgFields(orgPrivateFields.map(f=>[f.label,contact[f.id]]))+
  (contact.at?`<p class="portal-muted">Ultimo aggiornamento · ${portalLabelDate(contact.at)}</p>`:'<p class="portal-muted">Puoi aggiungere un recapito personale e un referente di emergenza.</p>'),specialButton('Modifica recapiti','org-contacts','','primary'))+
  specialPanel('Dati di lavoro',orgFields([['Contatto aziendale',shared.contact],['Sede',shared.location],['Qualifica',shared.job]])+orgLinks([['#moduli/rettifiche','Rettifiche dei dati'],['#moduli/rapporto','Rapporto e storico']]));
});
function orgEmployment(personId){
 if(role==='employee'&&personId&&personId!=='francesco')return suiteNoAccess();
 if(!['employee','hr'].includes(role))return suiteNoAccess();
 const id=personId||'francesco',state=readSuite(),versions=orgVersions(state);
 const date=orgDateMemory.get(id)||orgAsOf(),p=orgPersonAt(id,date,versions);
 if(!p)return portalEmpty('Il rapporto richiesto non è disponibile.');
 const manager=p.manager?portalPerson(p.manager):null;
 const events=versions.filter(v=>v.person===id);
 const entries=[{date:orgStart,action:'Apertura rapporto',fields:'Fonte anagrafica iniziale'},...events.map(v=>({date:v.date,action:v.from==='rettifiche'?'Rettifica accolta':'Assegnazione confermata',fields:Object.entries(v.patch).filter(([k])=>k!=='positionId').map(([k,val])=>orgWorkFields[k]+' · '+(k==='manager'?(portalPerson(val)?.name||'Nessuno'):(val||'—'))).join(' / ')}))];
 const updated=events.filter(v=>v.date<=date).at(-1)?.date||orgStart;
 const links=role==='employee'? [['#moduli/dati-personali','I miei recapiti'],['#moduli/rettifiche','Richiedi una rettifica'],['#documenti/personali/contract','Contratto di lavoro']]:[['#moduli/struttura','Assegnazioni organizzative'],['#moduli/rettifiche','Rettifiche da verificare']];
 return specialPanel(p.name,orgAsOfInput(id,date)+orgFields([['Entità legale',p.entity],['Team',p.team],['Qualifica',p.job],['Livello',p.level],['Responsabile',manager?.name],['Sede',p.location],['Orario',p.workHours+' ore settimanali'],['Contatto aziendale',p.contact],['Fonte','Anagrafica del portale'],['Decorrenza dell’ultimo aggiornamento',portalDate(updated)]])+orgLinks(links))+
  specialPanel('Storico del rapporto',suiteTable('Storico del rapporto',['Decorrenza','Variazione','Dettaglio'],entries.toReversed().map(e=>[portalDate(e.date)+(e.date>orgAsOf()?' · programmata':''),portalEscape(e.action),portalEscape(e.fields)])));
}
Object.assign(suiteSpecial.get('rapporto'),{view:['employee','hr'],draw:orgEmployment});

function orgPublicDirectory(){
 if(!staff.includes(role))return suiteNoAccess();
 const roster=orgRoster(orgAsOf(),orgVersions(readSuite())).sort((a,b)=>a.name.localeCompare(b.name,'it'));
 const options=(key,any)=>`<option value="">${any}</option>`+[...new Set(roster.map(p=>p[key]))].sort().map(v=>`<option>${portalEscape(v)}</option>`).join('');
 const destinations=role==='employee'?[['#moduli/dati-personali','I miei recapiti'],['#moduli/rapporto','Il mio rapporto']]:role==='hr'?[['#moduli/struttura','Assegnazioni organizzative'],['#moduli/posizioni','Posizioni e livelli'],['#moduli/rettifiche','Rettifiche dei dati']]:[];
 return `<section class="panel"><div class="section-line"><h2>Directory</h2>${portalBadge(roster.length+' persone')}</div>
 <div class="portal-filters">${portalSearch('Cerca colleghi','Nome, ruolo o competenza')}
 <label>Team<select data-people-filter="team">${options('team','Tutti')}</select></label><label>Sede<select data-people-filter="location">${options('location','Tutte')}</select></label></div>
 <div class="desktop-table-scroll"><table class="desktop-record-table tv-directory-table" aria-label="Directory">
 <thead><tr><th>Persona</th><th>Team</th><th>Sede</th><th><span class="sr-only">Dettaglio</span></th></tr></thead>
 <tbody>${roster.map(p=>{
  const href='#persone/directory/'+encodeURIComponent(p.id);
  return `<tr data-people-result data-team="${portalEscape(p.team)}" data-location="${portalEscape(p.location)}" data-match="${portalEscape([p.name,p.job,p.team,p.location,...p.skills].join(' '))}">
  <td><a class="desktop-record-name" href="${href}">${portalAvatar(p)}<span><strong>${portalEscape(p.name)}</strong><small>${portalEscape(p.job)}</small></span></a></td>
  <td>${portalEscape(p.team)}</td><td>${portalEscape(p.location)}</td><td>${icon('chevron')}</td></tr>`;
 }).join('')}</tbody></table></div>
 <p class="portal-empty" data-people-no-results hidden>Nessun collega corrisponde ai filtri.</p></section>`+(destinations.length?orgLinks(destinations):'');
}
function orgPublicPerson(raw){
 if(!staff.includes(role))return suiteNoAccess();
 const versions=orgVersions(readSuite()),p=raw&&orgPersonAt(raw.id,orgAsOf(),versions);
 if(!p)return portalEmpty('Scheda collega non disponibile.');
 const reports=orgRoster(orgAsOf(),versions).filter(r=>r.manager===p.id),manager=p.manager&&portalPerson(p.manager);
 const links=[];
 if(role==='hr'||role==='employee'&&p.id==='francesco')links.push(['#moduli/rapporto/'+p.id,'Rapporto e storico']);
 return portalBack('persone/directory','Torna alla directory')+specialPanel(p.name,orgFields([['Qualifica',p.job],['Team',p.team],['Sede',p.location],['Entità legale',p.entity],['Contatto aziendale',p.contact]])+
  (manager?`<p>Responsabile · ${orgPersonLink(manager)}</p>`:'')+`<h3>Competenze</h3><div class="portal-badges">${p.skills.map(s=>portalBadge(s)).join('')}</div>`+
  (reports.length?'<h3>Riporti diretti</h3>'+suiteList(reports.map(orgPersonLink)):'')+(links.length?orgLinks(links):''));
}
function orgChartNode(person,current,reports){
 const selected=person.id===current.id;
 return `<a class="tv-org-node ${unitClass(person.team)}" href="#persone/organigramma/${portalEscape(person.id)}" ${selected?'aria-current="true"':''}>
  ${portalAvatar(person)}<span class="tv-org-node-name"><strong>${portalEscape(person.name)}</strong><small>${portalEscape(person.job)}</small><small class="tv-org-unit">${portalEscape(person.team)} · ${portalEscape(person.level||'Consultant')}</small></span>
  ${reports?'<span class="tv-org-count" aria-label="'+reports+' riporti diretti">'+reports+'</span>':''}</a>`;
}
function orgPublicChart(id){
 if(!staff.includes(role))return suiteNoAccess();
 const date=orgDateMemory.get('chart')||orgAsOf();
 const roster=orgRoster(date,orgVersions(readSuite()));
 const people=new Map(roster.map(person=>[person.id,person]));
 if(!id){
  const executives=roster.filter(p=>['ceo','cto','cfo'].includes(p.id));
  const top='<div class="tv-company-top tv-bu-corporate"><h3>Direzione aziendale</h3><div class="tv-company-root">'+executives.filter(p=>p.id==='ceo').map(p=>orgChartNode(p,{id:''},roster.filter(r=>r.manager===p.id).length)).join('')+'</div><div class="tv-company-executives">'+executives.filter(p=>p.id!=='ceo').map(p=>orgChartNode(p,{id:''},roster.filter(r=>r.manager===p.id).length)).join('')+'</div></div>';
  const shared=roster.filter(p=>!businessUnits.some(([unit])=>unit===p.team)&&!executives.includes(p));
  const support=shared.length?'<section class="tv-company-support"><h3>Funzioni aziendali condivise</h3><div class="tv-company-executives">'+shared.map(p=>orgChartNode(p,{id:''},roster.filter(r=>r.manager===p.id).length)).join('')+'</div></section>':'';
  const tools='<div class="tv-org-toolbar">'+orgAsOfInput('chart',date)+'<label>Vai a una persona<select data-org-person><option value="">Seleziona un collega</option>'+roster.map(p=>'<option value="'+portalEscape(p.id)+'">'+portalEscape(p.name)+'</option>').join('')+'</select></label></div>';
  return specialPanel('Organigramma per business unit',tools+'<p class="portal-muted">Livelli dall’alto verso il basso. Apri una persona per esplorare responsabile e riporti diretti.</p><div class="tv-company-chart">'+top+companyUnitLanes(roster)+support+'</div>',role==='hr'?suiteLink('struttura','Gestisci assegnazioni'):'');
 }
 const current=people.get(id)||people.get(people.get('francesco')?.manager)||people.get('francesco')||roster[0];
 if(!current)return specialPanel('Organigramma',portalEmpty('Nessuna persona alla data selezionata.'));
 const reports=person=>roster.filter(item=>item.manager===person.id);
 const node=person=>orgChartNode(person,current,reports(person).length);
 const ancestors=[];
 const seen=new Set([current.id]);
 for(let parent=people.get(current.manager);parent&&!seen.has(parent.id);parent=people.get(parent.manager)){
  ancestors.unshift(parent);
  seen.add(parent.id);
 }
 const children=reports(current);
 const tools=`<div class="tv-org-toolbar"><label>Vai a una persona<select data-org-person>
  ${[...roster].sort((a,b)=>a.name.localeCompare(b.name,'it')).map(person=>`<option value="${portalEscape(person.id)}" ${person.id===current.id?'selected':''}>${portalEscape(person.name)}</option>`).join('')}
 </select></label>${orgAsOfInput('chart',date)}<a class="outline" href="#persone/directory/${portalEscape(current.id)}">Apri scheda persona</a></div>`;
 const tree=`<div class="tv-org-tree" aria-label="Gerarchia di ${portalEscape(current.name)}">
  ${ancestors.length?`<h3>Linea gerarchica</h3><div class="tv-org-ancestors">${ancestors.map(node).join('')}</div>`:''}
  <div class="tv-org-current">${node(current)}</div>
  ${children.length?`<div class="tv-org-branch"><h3>Riporti diretti <span>${children.length}</span></h3><div class="tv-org-children">${children.map(node).join('')}</div></div>`:
   '<p class="tv-org-leaf">Nessun riporto diretto</p>'}
 </div>`;
 return specialPanel('Organigramma',portalBack('persone/organigramma','Torna alla struttura aziendale')+tools+tree,role==='hr'?suiteLink('struttura','Gestisci assegnazioni'):'');
}
document.addEventListener('change',event=>{
 if(event.target.matches('[data-org-person]'))location.hash='persone/organigramma/'+encodeURIComponent(event.target.value);
});
// These three presenters are called by the original Persone tabs and keep their existing routes.
directory=orgPublicDirectory;
showPerson=orgPublicPerson;
orgChart=orgPublicChart;

// suite/catalogo-posizioni
// Family → function → position → level. Published rules apply from their own effective dates.
const professionPath=position=>[position.family,position.function||position.family,position.title,position.level];
const professionDepth=['Famiglia','Funzione','Ruolo','Livello'];
const professionTopics=['Competenze','Responsabilità','Condizioni di lavoro'];
const professionPositions=suiteWorkflows.get('posizioni');
professionPositions.fields.splice(2,0,field('function','Funzione professionale','text',{optional:true}));
const professionPriorCheck=professionPositions.beforeCreate;
const professionArchiveCheck=orgArchivePosition.apply;
orgArchivePosition.apply=(row,values,state)=>{
 professionArchiveCheck(row,values,state);
 row.data.archivedDate=orgAsOf();
};
professionPositions.beforeCreate=(data,state)=>{
 // A position can have several levels with the same date.
 const same=ownRecords('posizioni',state).filter(row=>row.data.family===data.family&&(row.data.function||row.data.family)===(data.function||data.family)&&row.data.level===data.level);
 professionPriorCheck(data,{...state,tables:{...state.tables,posizioni:same}});
};
function professionRulePath(data){return data.path.slice(0,professionDepth.indexOf(data.depth)+1);}
function professionMatch(left,right){return left.length<=right.length&&left.every((v,i)=>v===right[i]);}
function professionRulesAt(pos,date,state=readSuite()){
 const path=professionPath(pos),candidates=ownRecords('regole-professionali',state).filter(row=>row.status==='Pubblicata'&&row.data.date<=date&&professionMatch(professionRulePath(row.data),path));
 const out=new Map();
 for(const topic of professionTopics){
  const available=candidates.filter(r=>r.data.topic===topic).sort((a,b)=>professionRulePath(a.data).length-professionRulePath(b.data).length||a.data.date.localeCompare(b.data.date));
  if(available.length)out.set(topic,available);
 }
 return out;
}
defineFlow('regole-professionali','03','Regole e aspettative professionali',{
 view:['hr','manager','recruiter','director'],create:['hr'],item:'regola',display:['title','topic','depth','date'],
 description:'Pubblica una regola per famiglia, funzione, ruolo o livello. Una regola più specifica prevale per lo stesso ambito.',
 fields:[field('title','Nome regola'),choice('position','Posizione di riferimento',orgPositions),choice('depth','Applica a',professionDepth),choice('topic','Ambito',professionTopics),field('value','Aspettativa','textarea'),effectiveDate],
 beforeCreate(data,state){
  const pos=ownRecords('posizioni',state).find(r=>r.id===data.position&&r.status==='Attiva');
  if(!pos||!orgValidDate(data.date)||data.date<pos.data.date)throw Error('Seleziona una posizione attiva alla decorrenza della regola.');
  data.path=professionPath(pos.data);
 },
 steps:[step('Bozza','Pubblicata','Pubblica regola',['hr'],{apply(row,_,state){
  const d=row.data,path=professionRulePath(d),position=ownRecords('posizioni',state).find(r=>r.id===d.position);
  if(!position||position.status!=='Attiva')throw Error('La posizione di riferimento è stata archiviata.');
  if(ownRecords('regole-professionali',state).some(r=>r.status==='Pubblicata'&&r.data.date===d.date&&r.data.topic===d.topic&&r.data.depth===d.depth&&professionMatch(path,professionRulePath(r.data))))throw Error('Esiste già una regola pubblicata per questo nodo, ambito e decorrenza.');
 }}),step('Bozza','Annullata','Annulla bozza',['hr'])],
 extras:row=>`<p>Nodo selezionato · ${portalEscape(professionRulePath(row.data).join(' / '))}</p>`
});
function professionRulesTable(pos,date,state){
 const sets=professionRulesAt(pos,date,state);
 const rows=[];
 for(const [topic,ordered] of sets)for(const row of ordered.toReversed()){
  const d=row.data,active=row===ordered.at(-1),path=professionRulePath(d);
  rows.push([portalEscape(topic),portalEscape(d.value),portalEscape(professionDepth[path.length-1]+' · '+path.at(-1)),portalDate(d.date),active?(path.length===4?'Regola del livello':'Ereditata'):'Superata nel nodo']);
 }
 return rows.length?suiteTable('Confronto delle aspettative',['Ambito','Aspettativa','Origine','Decorrenza','Applicazione'],rows):portalEmpty('Nessuna regola pubblicata per questo percorso alla data selezionata.');
}
let professionSelection=[];
function professionTree(id){
 const day=orgDateMemory.get('professioni')||orgAsOf(),state=readSuite();
 const published=ownRecords('posizioni',state).filter(row=>row.data.date<=day&&(row.status==='Attiva'||row.status==='Archiviata'&&row.data.archivedDate>day));
 const nodes=new Map();
 for(const row of published){
  const id=JSON.stringify(professionPath(row.data)),current=nodes.get(id);
  if(!current||row.data.date>current.data.date)nodes.set(id,row);
 }
 const entries=[...nodes.values()].sort((a,b)=>professionPath(a.data).join(' / ').localeCompare(professionPath(b.data).join(' / '),'it'));
 if(id){
  const chosen=entries.find(row=>row.id===id);
  if(!chosen)return portalBack('moduli/albero-professionale','Torna all’albero')+portalEmpty('Il livello non è attivo alla data selezionata.');
  const p=chosen.data;
  return portalBack('moduli/albero-professionale','Torna all’albero')+specialPanel(portalEscape(p.title+' · '+p.level),orgFields([['Famiglia',p.family],['Funzione',p.function||p.family],['Ruolo',p.title],['Livello',p.level],['Versione dal',portalDate(p.date)],['Competenze del profilo',p.expectation]]))+
   specialPanel('Aspettative e provenienza',professionRulesTable(p,day,state)+orgLinks([['#moduli/regole-professionali','Apri registro regole']]));
 }
 const corporate=entries.filter(row=>row.data.family==='Direzione');
 const top=corporate.length?'<div class="tv-company-top tv-bu-corporate"><h3>Direzione aziendale</h3><div class="tv-company-root">'+corporate.filter(row=>row.data.title==='CEO').map(row=>'<a class="tv-org-node" href="#moduli/albero-professionale/'+portalEscape(row.id)+'"><span class="tv-org-node-name"><strong>CEO</strong><small>Senior Partner</small></span></a>').join('')+'</div><div class="tv-company-executives">'+corporate.filter(row=>row.data.title!=='CEO').map(row=>'<a class="tv-org-node" href="#moduli/albero-professionale/'+portalEscape(row.id)+'"><span class="tv-org-node-name"><strong>'+portalEscape(row.data.title)+'</strong><small>'+portalEscape(row.data.level)+'</small></span></a>').join('')+'</div></div>':'';
 return specialPanel('Struttura professionale per business unit','<div class="tv-org-toolbar">'+orgAsOfInput('professioni',day)+'</div><p class="portal-muted">Dall’alto verso il basso: responsabilità aziendali e livelli professionali. Apri un ruolo per consultarne competenze e aspettative.</p><div class="tv-company-chart">'+top+companyUnitLanes(entries,true)+'</div>');

}
defineScreen('albero-professionale','03','Albero professionale',['hr','manager','recruiter','director'],professionTree);
professionPositions.summary=()=>'';

document.addEventListener('click',event=>{
 const button=event.target.closest('[data-profession-path]');
 if(!button)return;
 professionSelection=JSON.parse(button.dataset.professionPath);
 render();
 document.querySelector('.tv-profession-tree [aria-current="true"]')?.focus({preventScroll:true});
});

// suite/journeys-documents
// I dati di ogni percorso sono una copia del modello al momento dell'assegnazione.
const hireTasks = [
 ['welcome','Indicazioni sul primo giorno','prehire',null,-14,[]],
 ['contact','Conferma del recapito','prehire','hr',-12,['welcome']],
 ['meeting','Appuntamento di benvenuto','tutor',null,-10,[]],
 ['site','Sede e postazione','hr',null,-7,[]],
 ['policy','Lettura del regolamento','prehire','hr',-3,['welcome']],
 ['device','Consegna del notebook','it',null,0,['site']],
 ['orientation','Incontro con il tutor','tutor',null,1,['meeting']]
];
const hireDemoId='demo-ingresso-riva';
function hireSubject(row){
 return row.data.subject || (row.id===hireDemoId?'adele':'');
}
function hireDue(date,offset){
 const d=new Date(date+'T12:00:00Z');
 d.setUTCDate(d.getUTCDate()+offset);
 return d.toISOString().slice(0,10);
}
function buildHireSnapshot(row,state,version='Base 1'){
 const isSeed=row.id===hireDemoId;
 const tasks=hireTasks.map(([id,title,owner,verifier,offset,needs],index)=>{
  const assigned=owner==='prehire'&&hireSubject(row)==='francesco'?'employee':owner;
  const item={id,title,owner:assigned,verifier,needs:[...needs],due:hireDue(row.data.date,offset),status:'Da fare'};
  if(isSeed&&index<4)item.status='Completata';
  if(isSeed&&id==='policy'&&state.preferences.prehire?.includes(2))item.status='In verifica';
  return item;
 });
 if(version==='Inserimento tecnico 2')tasks.push({id:'account',title:'Verifica accesso agli strumenti',owner:'it',
  verifier:null,needs:['device'],due:hireDue(row.data.date,1),status:'Da fare'});
 return {version,tasks,access:'Preboarding',regularFrom:row.data.date};
}
function hireSnapshot(row,state){
 return row.data.journey || buildHireSnapshot(row,state);
}
function assignedHire(row,actor){
 return actor==='prehire'?hireSubject(row)==='adele':actor==='employee'&&hireSubject(row)==='francesco';
}
function viewHire(row,actor){
 if(actor==='hr')return true;
 if(row.status==='Preparazione')return false;
 return assignedHire(row,actor)||['tutor','it'].includes(actor);
}
function taskVisible(row,task,actor){
 if(actor==='hr')return true;
 return (actor==='it'||actor==='tutor'||assignedHire(row,actor))&&(task.owner===actor||task.verifier===actor);
}
function taskReady(snapshot,task){
 return task.needs.every(id=>snapshot.tasks.some(item=>item.id===id&&item.status==='Completata'));
}
function taskCommand(row,snapshot,task,actor){
 if(!viewHire(row,actor)||!taskVisible(row,task,actor)||!taskReady(snapshot,task)||['Completato','Interrotto'].includes(row.status))return '';
 if(task.status==='Da fare'&&task.owner===actor)return 'Completa passo';
 if(task.status==='In verifica'&&task.verifier===actor)return 'Verifica passo';
 return '';
}
function hireChecklist(row,state=readSuite()){
 if(!viewHire(row,role))return suiteNoAccess();
 if(row.status==='Preparazione')return '<p>Assegna il modello per generare attività, responsabili e scadenze.</p>';
 const snapshot=hireSnapshot(row,state);
 const list=snapshot.tasks.filter(task=>taskVisible(row,task,role));
 const showOverall=role==='hr'||assignedHire(row,role);
 const count=showOverall?snapshot.tasks:list;
 const done=count.filter(t=>t.status==='Completata').length;
 return '<h3>'+ (showOverall?'Percorso di ingresso':'Attività assegnate')+'</h3>'+
  '<p>Modello '+portalEscape(snapshot.version)+' · Ingresso '+portalDate(row.data.date)+
  ' · Tutor '+portalEscape(portalPerson(row.data.tutor)?.name||'Da assegnare')+'</p>'+
  portalProgress(done,count.length,showOverall?'Avanzamento del percorso':'Avanzamento delle tue attività')+
  '<p>'+done+' di '+count.length+' completate'+(showOverall?' · Accesso '+portalEscape(snapshot.access):'')+'</p>'+
  suiteList(list.map(task=>{
   const action=taskCommand(row,snapshot,task,role);
   return '<strong>'+portalEscape(task.title)+'</strong>'+portalBadge(task.status,task.status==='Completata'?'green':'')+
    '<p>'+suiteRoles[task.owner]+' · Entro il '+portalDate(task.due)+(task.verifier?' · Verifica '+suiteRoles[task.verifier]:'')+
    (!taskReady(snapshot,task)?' · In attesa dei prerequisiti':'')+'</p>'+
    (task.id==='policy'?'<a class="outline" href="people/documenti/regolamento-esempio.pdf" target="_blank" rel="noopener">Apri regolamento</a>':'')+
    (task.evidence?'<p>'+portalEscape(task.evidence)+'</p>':'')+
    (action?specialButton(action,'hire-task',row.id+'|'+task.id+'|'+row.revision,'primary'):'');
  }));
}
const hireModule=suiteWorkflows.get('ingressi');
Object.assign(hireModule,{
 view:['hr','tutor','it','employee','prehire'],canSee:viewHire,mask:(row,actor)=>actor==='hr'?[]:['note','subject','template'],
 extras:row=>hireChecklist(row),
 steps:[
  step('Preparazione','Preboarding','Assegna percorso',['hr'],{fields:[
   choice('template','Modello',['Base 1','Inserimento tecnico 2']),
   choice('subject','Destinatario nel portale',[['adele','Adele Costa · preassunta'],['francesco','Francesco Urilli · dipendente'],['external','Solo gestione interna']])],
   apply(row,data,state){row.data.subject=data.subject;row.data.journey=buildHireSnapshot(row,state,data.template);}
  }),
  step('Preboarding','Ingresso','Conferma ingresso',['hr']),
  step('Ingresso','In corso','Avvia inserimento',['hr']),
  step('In corso','Completato','Concludi percorso',['hr'],{
   allow:row=>hireSnapshot(row,readSuite()).tasks.every(item=>item.status==='Completata')
  }),
  ...['Preboarding','Ingresso','In corso','Completato'].map(status=>
   step(status,status,'Autorizza accesso regolare',['hr'],{allow:row=>{
    const snapshot=hireSnapshot(row,readSuite());return snapshot.access==='Preboarding'&&TimeVision.today>=snapshot.regularFrom;
   },apply(row,fields,state){
    const snapshot=row.data.journey||=buildHireSnapshot(row,state);
    if(TimeVision.today<snapshot.regularFrom)throw Error('La decorrenza dell’accesso è futura.');
    snapshot.access='Regolare';snapshot.grantedAt=demoNow();
   }})
  )
 ]
});
suiteSpecial.get('preboarding').draw=function(id){
 const state=readSuite();
 const rows=ownRecords('ingressi',state).filter(row=>assignedHire(row,role)&&viewHire(row,role));
 const row=id?rows.find(item=>item.id===id):rows.length===1?rows[0]:null;
 if(row)return specialPanel(portalEscape(row.data.title),hireChecklist(row,state));
 if(id)return suiteNoAccess();
 return specialPanel('I tuoi percorsi',suiteList(rows.map(item=>recordLink('preboarding',item,item.data.title))));
};
suiteSpecialCommands.delete('prehire-task');
suiteCommand('hire-task',key=>{
 const [rowId,taskId,revision]=key.split('|'),state=readSuite();
 const row=ownRecords('ingressi',state).find(item=>item.id===rowId);
 if(!row||!viewHire(row,role))return;
 const snapshot=hireSnapshot(row,state),task=snapshot.tasks.find(item=>item.id===taskId);
 if(!task)return;
 const action=taskCommand(row,snapshot,task,role),actor=role;
 if(!action)return;
 const fields=action==='Verifica passo'?[]:task.id==='device'?[field('evidence','Codice inventario')]:
  task.id==='contact'?[field('evidence','Recapito per il primo giorno')]:[];
 openSuiteDialog(task.title,fields.length?fields.map(item=>inputMarkup(item)).join(''):'<p>Conferma il completamento del passaggio selezionato.</p>',
  action,form=>suiteCommit(latest=>{
   const record=ownRecords('ingressi',latest).find(item=>item.id===rowId);
   if(actor!==role||!record||record.revision!==Number(revision))throw Error('Il percorso è cambiato. Riapri il passo.');
   const current=record.data.journey||=buildHireSnapshot(record,latest),item=current.tasks.find(t=>t.id===taskId);
   if(!item||taskCommand(record,current,item,role)!==action)throw Error('Questo passo non è disponibile.');
   const data=parseSuiteFields(form,fields);
   if(data.evidence)item.evidence=data.evidence;
   item.status=action==='Verifica passo'||!item.verifier?'Completata':'In verifica';
   (item.history||=[]).push({action,actor,at:demoNow()});
   record.revision++;addSuiteEvent(latest,'ingressi',record.id,action);
   return {message:item.status==='In verifica'?'Passo inviato in verifica.':'Passo completato.'};
  }));
});

const documentSigner={employee:'francesco',manager:'giulia',hr:'elena'};
const signatureRoles=Object.keys(documentSigner);
const signerOptions=signatureRoles.map(actor=>[documentSigner[actor],portalPerson(documentSigner[actor]).name]);
const documentInfo=id=>portalDocuments.find(item=>item.id===id);
const publishedVersions=(doc,state=readSuite())=>[{version:doc.version,date:doc.date,base:true},...(state.preferences.documentVersions?.[doc.id]||[])];
const activeVersion=(doc,state=readSuite())=>publishedVersions(doc,state).at(-1);
function receiptAt(doc,store=peopleStore,version=activeVersion(doc).version){
 const known=store.documentReceipts?.[doc.id]?.find(item=>item.version===version&&item.person==='francesco');
 return known?.at || (version===doc.version ? store.documents[doc.id] : null) || null;
}
function documentFile(doc,version,download=false){
 const label=download?'Scarica PDF':'Apri PDF';
 if(version.base)return '<a class="outline" href="people/documenti/'+portalEscape(doc.file)+'" '+
  (download?'download':'target="_blank" rel="noopener"')+'>'+label+'</a>';
 return '<button type="button" class="outline" data-version-file="'+portalEscape(doc.id)+'" data-version="'+portalEscape(version.version)+
  '" data-download="'+(download?'true':'false')+'">'+label+'</button>';
}
function signerQueue(row){
 if(Array.isArray(row.data.signatures))return row.data.signatures;
 return [row.data.signer||'francesco',row.data.second].filter(Boolean).map(person=>({person,status:'In attesa'}));
}
function envelopeVisible(row,actor){
 return actor==='hr'||(row.status!=='Da inviare'&&signerQueue(row).some(item=>item.person===documentSigner[actor]));
}
function currentSigner(row,actor){
 return row.status==='In attesa'&&row.data.due>=TimeVision.today&&signerQueue(row).find(item=>item.status!=='Confermata')?.person===documentSigner[actor];
}
const envelopes=suiteWorkflows.get('firme');
const envelopeDoc=row=>documentInfo(row.data.documentId)||portalDocuments.find(doc=>doc.title===row.data.title);
const signatureDocChoices=()=>portalDocuments.filter(doc=>doc.tab!=='cedolini').map(doc=>[doc.title,doc.title+' · v'+activeVersion(doc).version]);
Object.assign(envelopes,{
 title:'Documenti e richieste di firma',item:'richiesta di firma',view:signatureRoles,canSee:envelopeVisible,
 description:'Pubblicazioni, firmatari e ordine delle conferme sui documenti di prova.',
 fields:[choice('title','Documento',signatureDocChoices),field('due','Scadenza','date'),choice('signer','Primo firmatario',signerOptions),
  choice('second','Secondo firmatario',signerOptions,{optional:true})],
 display:['title','due','signer'],
 beforeCreate(data,state){
  if(data.second&&data.second===data.signer)throw Error('Scegli due firmatari diversi.');
  if(data.due<TimeVision.today)throw Error('La scadenza deve essere odierna o futura.');
  const doc=portalDocuments.find(item=>item.title===data.title);
  if(!doc||doc.tab==='cedolini')throw Error('Documento non disponibile.');
  data.documentId=doc.id;data.version=activeVersion(doc,state).version;
 },
 editableStages:['Da inviare'],
 steps:[
  step('Da inviare','In attesa','Avvia sequenza',['hr'],{apply(row,values,state){
   const doc=envelopeDoc(row);
   if(!doc||row.data.version!==activeVersion(doc,state).version)throw Error('Il documento è cambiato. Aggiorna la bozza con la versione pubblicata.');
   if(row.data.due<TimeVision.today)throw Error('La scadenza è trascorsa.');
   row.data.signatures=signerQueue(row);row.data.sentAt=demoNow();
  }}),
  step('In attesa','In attesa','Conferma firma simulata',signatureRoles,{allow:currentSigner,apply(row){
   const seq=row.data.signatures||=signerQueue(row),item=seq.find(s=>s.status!=='Confermata');
   item.status='Confermata';item.at=demoNow();
   return seq.every(s=>s.status==='Confermata')?'Sequenza confermata in simulazione':'In attesa';
  }}),
  step('In attesa','Rifiutata','Rifiuta richiesta',signatureRoles,{allow:currentSigner,fields:[decisionReason],apply(row,data){
   const seq=row.data.signatures||=signerQueue(row),item=seq.find(s=>s.status!=='Confermata');
   item.status='Rifiutata';item.at=demoNow();row.data.reason=data.reason;
  }}),
  step('In attesa','In attesa','Registra errore di verifica',['hr'],{fields:[decisionReason],apply(row,data){
   (row.data.failures||=[]).push({at:demoNow(),reason:data.reason});
  }}),
  step('In attesa','Scaduta','Chiudi richiesta scaduta',['hr'],{allow:row=>row.data.due<TimeVision.today})
 ],
 extras(row){
  const doc=envelopeDoc(row),version=doc&&publishedVersions(doc).find(v=>v.version===row.data.version);
  return '<h3>Ordine dei firmatari</h3>'+suiteList(signerQueue(row).map((item,index)=>
   '<strong>'+(index+1)+'. '+portalEscape(portalPerson(item.person)?.name||item.person)+'</strong>'+portalBadge(item.status)+
   (item.at?'<small>'+portalLabelDate(item.at)+'</small>':'')))+
   '<p>Versione '+portalEscape(row.data.version||'non indicata')+' · Conferme simulate nel portale</p>'+
   (version?documentFile(doc,version):'')+
   (row.data.reason?'<p>Motivo del rifiuto · '+portalEscape(row.data.reason)+'</p>':'')+
   (row.data.failures?.length?'<p>Ultimo errore · '+portalEscape(row.data.failures.at(-1).reason)+'</p>':'');
 },
 summary:()=>role==='hr'?specialPanel('Versioni pubblicate',suiteList(portalDocuments.map(doc=>{
  const version=activeVersion(doc);
  return '<strong>'+portalEscape(doc.title)+'</strong><span>v'+portalEscape(version.version)+'</span>'+
   specialButton('Pubblica versione','publish-version',doc.id);
 }))):''
});
suiteCommand('publish-version',id=>{
 const doc=documentInfo(id);
 if(!doc||role!=='hr')return;
 const previous=activeVersion(doc).version;
 openSuiteDialog('Nuova versione · '+doc.title,
  '<p>Versione attuale '+portalEscape(previous)+'</p>'+inputMarkup(field('version','Numero o codice versione'))+
  '<label>Documento PDF fino a 1 MB<input type="file" name="file" accept="application/pdf,.pdf" required></label>',
  'Pubblica versione',async form=>{
   const file=form.get('file'),version=String(form.get('version')||'').trim();
   if(!version||version.length>60)throw Error('Indica un codice versione da 1 a 60 caratteri.');
   if(!file||!file.size||file.size>1024*1024||await file.slice(0,5).text()!=='%PDF-')throw Error('Seleziona un PDF valido entro 1 MB.');
   const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(Error('Impossibile leggere il file.'));reader.readAsDataURL(file);});
   return suiteCommit(state=>{
    if(role!=='hr'||activeVersion(doc,state).version!==previous)throw Error('La versione pubblicata o il contesto è cambiato.');
    if(publishedVersions(doc,state).some(v=>v.version===version))throw Error('Il codice versione è già presente.');
    const versions=state.preferences.documentVersions||={};
    (versions[doc.id]||=[]).push({version,date:TimeVision.today,publishedAt:demoNow(),name:file.name,data});
    addSuiteEvent(state,'firme',doc.id,'Pubblicazione versione '+version);
    return {message:'Versione pubblicata per i destinatari del documento.'};
   });
  });
});
document.addEventListener('click',event=>{
 const control=event.target.closest('[data-version-file]');
 if(!control)return;
 const doc=documentInfo(control.dataset.versionFile);
 if(!doc)return;
 const state=readSuite(),version=publishedVersions(doc,state).find(v=>v.version===control.dataset.version);
 const authorized=role==='hr'||role==='employee'||ownRecords('firme',state).some(row=>
  envelopeDoc(row)?.id===doc.id&&row.data.version===version?.version&&envelopeVisible(row,role));
 if(!authorized||!version?.data)return;
 const binary=atob(version.data.slice(version.data.indexOf(',')+1));
 const bytes=Uint8Array.from(binary,character=>character.charCodeAt(0));
 const object=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
 const link=document.createElement('a');link.href=object;
 if(control.dataset.download==='true')link.download=version.name||'documento.pdf';
 else{link.target='_blank';link.rel='noopener';}
 link.click();setTimeout(()=>URL.revokeObjectURL(object),60000);
});
function documentEnvelopes(doc){
 const rows=ownRecords('firme').filter(row=>envelopeDoc(row)?.id===doc.id&&envelopeVisible(row,role));
 return rows.length?specialPanel('Richieste di firma',suiteList(rows.map(row=>
  recordLink('firme',row,'Versione '+row.data.version+' · '+row.status)))):'';
}
function employeeHireLinks(){
 const rows=ownRecords('ingressi').filter(row=>assignedHire(row,'employee')&&viewHire(row,'employee'));
 return rows.length?specialPanel('Percorsi assegnati da HR',suiteList(rows.map(row=>recordLink('ingressi',row,row.data.title+' · '+row.status)))):'';
}

// suite/crescita
// I progressi della prima edizione riutilizzano le lezioni salvate dalla versione precedente.
const growthQuizzes = {
 'bc-foundations': {
  question:'Quali elementi servono per verificare un caso di test funzionale?',
  answers:['Dati, prerequisiti ed esito atteso','Solo il nome del progetto','Solo il giorno del rilascio'], correct:0
 },
 security:{
  question:'Come condividi un documento aziendale con un collega?',
  answers:['Con un link pubblico','Attraverso un canale autorizzato','Inviandolo a un account personale'],correct:1
 }
};
function learningEditions(state,course,person='francesco'){
 return state.preferences.learning?.[person]?.[course.id] || [{
  id:'prima',version:'1',lessons:course.lessons.map(([id])=>id).filter(id=>person==='francesco'&&peopleStore.lessons?.[course.id]?.includes(id)),
  due:course.due,attempts:[],certificate:null
 }];
}
function editableEditions(state,course){
 const personal=(state.preferences.learning||={}).francesco||={};
 return personal[course.id]||=structuredClone(learningEditions(state,course));
}
function learningState(edition){
 if(!edition.certificate)return 'In corso';
 return edition.certificate.expires<TimeVision.today?'Scaduto':'Valido';
}
function completeLearningLesson(edition,course,id){
 if(edition.certificate||!course.lessons.some(([key])=>key===id))throw Error('Questa lezione non può essere aggiornata.');
 if(!edition.lessons.includes(id))edition.lessons.push(id);
}
function gradeLearningQuiz(edition,course,answer){
 const quiz=growthQuizzes[course.id];
 if(edition.certificate)throw Error('Questa edizione è già certificata.');
 if(!course.lessons.every(([id])=>edition.lessons.includes(id)))throw Error('Completa prima tutte le lezioni.');
 if(!Number.isInteger(answer)||answer<0||answer>=quiz.answers.length)throw Error('Seleziona una risposta.');
 const passed=answer===quiz.correct,day=TimeVision.today;
 edition.attempts.push({date:day,answer,passed});
 if(passed){
  const expiry=new Date(day+'T12:00:00Z');
  expiry.setUTCDate(expiry.getUTCDate()+365);
  edition.certificate={id:suiteId(),title:'Attestato interno · '+course.title,person:portalPerson('francesco').name,version:edition.version,issued:day,expires:expiry.toISOString().slice(0,10)};
 }
 return passed;
}
function learningControl(action,label,course,edition,lesson=''){
 return '<button type="button" class="outline" data-learning="'+action+'" data-course="'+portalEscape(course.id)+'" data-edition="'+portalEscape(edition.id)+'" data-lesson="'+portalEscape(lesson)+'">'+portalEscape(label)+'</button>';
}
function courseCertificate(course,edition){
 const cert=edition.certificate;
 return specialPanel(portalEscape(cert.title),'<dl class="portal-fields"><div><dt>Persona</dt><dd>'+portalEscape(cert.person)+'</dd></div><div><dt>Rilasciato</dt><dd>'+portalDate(cert.issued)+'</dd></div><div><dt>Validità fino al</dt><dd>'+portalDate(cert.expires)+'</dd></div><div><dt>Edizione</dt><dd>'+portalEscape(cert.version)+'</dd></div><div><dt>Riferimento attestato</dt><dd>'+portalEscape(cert.id)+'</dd></div></dl>',portalBadge(learningState(edition),learningState(edition)==='Valido'?'green':'amber'));
}
function personalCertificates(){
 const state=readSuite(),certificates=portalCourses.flatMap(course=>learningEditions(state,course).filter(edition=>edition.certificate).map(edition=>courseCertificate(course,edition)));
 return certificates.join('')||specialPanel('Certificazioni',portalEmpty('Gli attestati vengono registrati al superamento del quiz finale.'));
}
function learningCourses(id){
 const state=readSuite(),course=portalCourses.find(item=>item.id===id);
 if(id&&!course)return portalEmpty('Corso non disponibile.');
 if(!course)return specialPanel('La mia formazione',portalRows(portalCourses.map(item=>{
  const edition=learningEditions(state,item).at(-1);
  return actionRow('book','',item.title,edition.lessons.length+' di '+item.lessons.length+' lezioni · Scadenza '+portalDate(edition.due),
   portalBadge(edition.certificate?learningState(edition):'Assegnato'),'crescita/formazione/'+item.id);
 })),suiteLink('richieste-formazione','Richiedi formazione'));
 const editions=learningEditions(state,course),edition=editions.at(-1),allDone=course.lessons.every(([id])=>edition.lessons.includes(id));
 const lessons=course.lessons.map(([key,title,text])=>{
  const done=edition.lessons.includes(key);
  return '<details><summary>'+portalEscape(title)+' '+portalBadge(done?'Completata':'Da completare',done?'green':'')+'</summary><div class="portal-lesson"><p>'+portalEscape(text)+'</p>'+
   (done?'':learningControl('lesson','Completa modulo',course,edition,key))+'</div></details>';
 }).join('');
 let quizBody='';
 if(edition.certificate)quizBody=courseCertificate(course,edition);
 else quizBody=specialPanel('Quiz finale','<p>Verifica interna AGIC: il quiz rilascia un attestato dimostrativo di completamento, valido 365 giorni. Per la certificazione Microsoft occorre sostenere l’esame ufficiale.</p>'+
  (edition.attempts.length?'<p>Ultimo tentativo del '+portalDate(edition.attempts.at(-1).date)+' · Da ripetere</p>':'')+
  (allDone?learningControl('quiz',edition.attempts.length?'Riprova quiz':'Inizia quiz',course,edition):'<p>Completa le lezioni per accedere al quiz.</p>'));
 const renewal=learningState(edition)==='Scaduto'?specialPanel('Rinnovo',learningControl('renew','Richiedi rinnovo',course,edition)):'';
 return portalBack('crescita/formazione','Torna alla formazione')+specialPanel(course.title,'<p>Scadenza '+portalDate(edition.due)+'</p>'+
  portalProgress(edition.lessons.length,course.lessons.length,'Moduli completati')+'<div class="portal-org">'+lessons+'</div>',portalBadge(edition.lessons.length+' di '+course.lessons.length+' moduli'))+quizBody+renewal+
  (editions.length>1?specialPanel('Edizioni precedenti',suiteList(editions.slice(0,-1).filter(item=>item.certificate).map(item=>'Attestato del '+portalDate(item.certificate.issued)+' · '+learningState(item)))):'');
}
function withLearningEdition(course,editionId,mutation){
 return suiteCommit(state=>{
  if(role!=='employee')throw Error('Operazione disponibile nella tua area personale.');
  const editions=editableEditions(state,course),edition=editions.at(-1);
  if(!edition||edition.id!==editionId)throw Error('L’iscrizione è cambiata. Riapri il corso.');
  return mutation(edition,editions,state);
 });
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-learning]');
 if(!button||role!=='employee'||page!=='crescita'||section!=='formazione')return;
 const {course:id,edition,lesson,learning:action}=button.dataset;
 const course=portalCourses.find(item=>item.id===id);
 if(!course||id!==detail)return;
 if(action==='quiz'){
  const quiz=growthQuizzes[id];
  const fields='<fieldset><legend>'+portalEscape(quiz.question)+'</legend>'+quiz.answers.map((answer,i)=>'<label><input type="radio" name="answer" required value="'+i+'"> '+portalEscape(answer)+'</label>').join('')+'</fieldset>';
  openSuiteDialog('Quiz finale',fields,'Verifica risposta',form=>withLearningEdition(course,edition,current=>{
   if(!form.has('answer'))throw Error('Seleziona una risposta.');
   const passed=gradeLearningQuiz(current,course,Number(form.get('answer')));
   return {message:passed?'Quiz superato. Attestato disponibile.':'Risposta errata. Rivedi le lezioni e riprova.'};
  }));
 }else if(action==='lesson'){
  withLearningEdition(course,edition,current=>completeLearningLesson(current,course,lesson))
   .then(()=>{render();peopleAnnounce('Modulo completato.');}).catch(error=>peopleAnnounce(error.message));
 }else if(action==='renew'){
  openSuiteDialog('Richiedi rinnovo','<p>Il rinnovo sarà sottoposto al responsabile e a HR per l’assegnazione del posto.</p>','Invia richiesta',()=>withLearningEdition(course,edition,(current,editions,state)=>{
   if(learningState(current)!=='Scaduto')throw Error('Questo attestato non è scaduto.');
   if(ownRecords('richieste-formazione',state).some(row=>row.data.renewal===current.certificate.id&&row.status!=='Respinta'))throw Error('Esiste già una richiesta di rinnovo per questo attestato.');
   const row={id:suiteId(),owner:'employee',status:'In approvazione',revision:0,history:[],
    data:{title:course.title,date:TimeVision.today,fee:0,motivation:'Rinnovo certificazione',renewal:current.certificate.id}};
   recordEvent(row,'Rinnovo richiesto');appendRecord(state,'richieste-formazione',row);
   return {href:'#moduli/richieste-formazione/'+row.id,message:'Rinnovo inviato.'};
  }));
 }
});
const growthRequests=suiteWorkflows.get('richieste-formazione');
const assignTraining=growthRequests.steps.find(item=>item.to==='Assegnata');
const checkTrainingSeat=assignTraining.apply;
assignTraining.apply=function(row,data,state){
 checkTrainingSeat(row,data,state);
 const course=portalCourses.find(item=>item.title===row.data.title);
 if(!course)throw Error('Il corso non appartiene al catalogo.');
 const editions=editableEditions(state,course),prior=editions.at(-1);
 if(row.data.renewal&&row.data.renewal!==prior.certificate?.id)throw Error('Questa richiesta riguarda un’edizione precedente.');
 if(learningState(prior)==='Scaduto'){
  editions.push({id:row.id,version:'1',lessons:[],due:row.data.date,attempts:[],certificate:null});
 }
 row.data.edition=editions.at(-1).id;
};
growthRequests.extras=row=>{
 const course=portalCourses.find(item=>item.title===row.data.title);
 return role==='employee'&&course&&row.status==='Assegnata'?'<a class="text-link" href="#crescita/formazione/'+course.id+'">Apri il corso assegnato</a>':'';
};
function courseHasCertificate(course){
 return learningEditions(readSuite(),course).some(item=>Boolean(item.certificate));
}
const firstExpectations=[
 {job:'Consulente Business Central',skill:'Processi ERP',level:3,description:'Descrivere i cicli acquisti e vendite, comprese le eccezioni.'},
 {job:'Consulente Business Central',skill:'Business Central',level:3,description:'Configurare e verificare i flussi concordati.'}
];
function expectationsAt(person,day,state){
 const records=ownRecords('catalogo-competenze',state).filter(row=>row.status==='Pubblicata'&&row.data.job===person.job&&row.data.date<=day)
  .sort((a,b)=>a.data.date.localeCompare(b.data.date));
 const active=new Map(firstExpectations.filter(item=>item.job===person.job).map(item=>[item.skill,{...item,date:'2026-09-01'}]).filter(([,item])=>item.date<=day));
 for(const row of records)active.set(row.data.title,{job:row.data.job,skill:row.data.title,level:row.data.level,date:row.data.date,description:row.data.description});
 return [...active.values()];
}
defineFlow('catalogo-competenze','18','Catalogo delle competenze',{
 view:['hr','manager'],create:['hr'],item:'aspettativa',display:['title','job','level','date'],
 description:'Definisci il livello atteso per ruolo e decorrenza sulla scala da 1 a 5.',
 fields:[field('title','Competenza'),choice('job','Ruolo professionale',()=>[...new Set(portalPeople.map(item=>item.job))]),field('level','Livello atteso','number',{min:1,max:5,integer:true}),effectiveDate,field('description','Comportamento atteso','textarea')],
 beforeCreate(data,state){if(ownRecords('catalogo-competenze',state).some(row=>row.data.job===data.job&&row.data.title===data.title&&row.data.date===data.date))throw Error('Esiste già una versione per ruolo e decorrenza.');},
 steps:[step('Bozza','Pubblicata','Pubblica aspettativa',['hr'])]
});
const growthEvidence=suiteWorkflows.get('evidenze');
growthEvidence.fields[0]=choice('title','Competenza',()=>[...new Set([...portalPerson('francesco').skills,...expectationsAt(portalPerson('francesco'),TimeVision.today,readSuite()).map(item=>item.skill)])]);
const verifyEvidence=growthEvidence.steps.find(item=>item.to==='Verificata');
verifyEvidence.fields=[field('score','Livello osservato (scala 1–5)','number',{min:1,max:5,integer:true}),field('assessment','Valutazione','textarea')];
verifyEvidence.apply=(row,values,state)=>{
 const person=portalPerson(row.data.person||'francesco');
 const expectation=expectationsAt(person,TimeVision.today,state).find(item=>item.skill===row.data.title);
 row.data.assessmentSnapshot={job:person.job,scale:'1–5',expected:expectation?.level??null,effective:expectation?.date??null,reviewed:TimeVision.today,reviewer:role};
 Object.assign(row.data,values);
};
function skillOverview(person,state){
 const available=expectationsAt(person,TimeVision.today,state);
 const rows=ownRecords('evidenze',state).filter(row=>(row.data.person||'francesco')===person.id);
 const rowsFor=skill=>rows.filter(row=>row.data.title===skill);
 const active=available.length?suiteTable('Livelli di competenza',['Competenza','Atteso','Ultima valutazione','Comportamento atteso'],available.map(item=>{
  const recent=rowsFor(item.skill).filter(row=>row.status==='Verificata'&&row.data.score!=null).sort((a,b)=>b.data.assessmentSnapshot.reviewed.localeCompare(a.data.assessmentSnapshot.reviewed))[0];
  return [portalEscape(item.skill),item.level+' / 5',recent?recent.data.score+' / 5':'Da valutare',portalEscape(item.description)];
 })):portalEmpty('Aspettative di ruolo non configurate per '+person.job+'.');
 const history=suiteList(rows.map(row=>{
  const data=row.data,snapshot=data.assessmentSnapshot;
  const measure=snapshot?' · '+snapshot.job+' · Scala '+snapshot.scale+' · Osservato '+data.score+' · Atteso '+(snapshot.expected??'non configurato'):'';
  return recordLink('evidenze',row,data.title)+'<span>'+portalEscape(portalDate(data.date)+' · '+row.status+measure)+'</span><p>'+portalEscape(data.assessment||data.evidence||'')+'</p>';
 }));
 return specialPanel('Competenze di '+portalEscape(person.name),active)+specialPanel('Evidenze e valutazioni',history,role==='employee'?suiteLink('evidenze','Proponi evidenza'):'');
}
defineScreen('matrice-competenze','18','Matrice competenze',['manager','hr'],id=>{
 const state=readSuite(),allowed=role==='hr'?portalPeople:managedPeople();
 if(id){
  const person=allowed.find(item=>item.id===id);
  return person?portalBack('moduli/matrice-competenze','Torna alla matrice')+skillOverview(person,state):suiteNoAccess();
 }
 return specialPanel('Persone e livelli attesi',suiteTable('Matrice competenze',['Persona','Ruolo','Competenze attese','Evidenze verificate'],allowed.map(person=>{
  const expectations=expectationsAt(person,TimeVision.today,state),verified=ownRecords('evidenze',state).filter(row=>(row.data.person||'francesco')===person.id&&row.status==='Verificata');
  return ['<a class="portal-inline-link" data-record-open href="#moduli/matrice-competenze/'+person.id+'">'+portalEscape(person.name)+'</a>',portalEscape(person.job),expectations.length||'Da configurare',verified.length];
 })),suiteLink('catalogo-competenze','Catalogo competenze'));
});
defineScreen('attestati','19','Registro delle certificazioni',peopleRoles,()=>{
 const state=readSuite(),person=portalPerson('francesco');
 if(role==='employee')return personalCertificates();
 const records=portalCourses.flatMap(course=>learningEditions(state,course).filter(item=>item.certificate).map(item=>[
  portalEscape(person.name),portalEscape(item.certificate.title),portalDate(item.certificate.issued),portalDate(item.certificate.expires),learningState(item)
 ]));
 return specialPanel('Attestati rilasciati',suiteTable('Registro attestati',['Persona','Corso','Rilascio','Scadenza','Stato'],records),suiteLink('richieste-formazione','Iscrizioni e rinnovi'));
});
peoplePages.crescita=(section,id)=>{
 const tabs=[['formazione','Formazione'],['certificazioni','Certificazioni'],['obiettivi','Obiettivi'],['competenze','Competenze'],['incontri','Incontri 1:1']];
 const views={formazione:learningCourses,certificazioni:personalCertificates,obiettivi:goals,competenze:()=>skillOverview(portalPerson('francesco'),readSuite()),incontri:meetings};
 const active=Object.hasOwn(views,section)?section:'formazione';
 return peopleWorkspace('Crescita e obiettivi','Formazione, competenze e sviluppo professionale.',portalTabs('crescita',tabs,active),views[active](id));
};

// suite/ui
const areaAlternatives={
 '02':[['dati-personali','Dati personali'],['rapporto','Rapporto di lavoro'],['rettifiche','Rettifiche']],
 '03':[['struttura','Assegnazioni organizzative'],['posizioni','Catalogo posizioni']],
 '04':[['deleghe','Deleghe operative']],
 '05':[['rettifiche-presenza','Rettifiche presenza']],
 '06':[['cambi-turno','Cambi turno']],
 '08':[['calendario-team','Disponibilità team'],['variazioni-assenze','Variazioni assenze'],['saldi','Saldi e movimenti']],
 '10':[['assegnazioni','Assegnazioni commessa']],
 '11':[['revisioni-spese','Revisione e rimborsi']],
 '12':[['transazioni','Transazioni']],
 '13':[['preboarding','Preboarding']],
 '16':[['firme','Richieste di firma']],
 '17':[['esecuzioni','Esecuzioni workflow']],
 '18':[['matrice-competenze','Matrice competenze'],['catalogo-competenze','Catalogo competenze'],['evidenze','Evidenze competenze']],
 '19':[['attestati','Registro certificazioni'],['richieste-formazione','Richieste formazione']],
 '21':[['obiettivi-team','Obiettivi di team']],
 '22':[['feedback','Feedback']],
 '24':[['bacheca','Bacheca aziendale']],
 '27':[['inventario','Inventario IT']],
 '30':[['articoli','Procedure pubblicate'],['redazione','Redazione']],
 '38':[['audit','Registro modifiche']],
 '42':[['escalation','Escalation fornitore']],
 '46':[['cicli-retributivi','Cicli retributivi']],
 '47':[['migrazione-campi','Migrazione dei campi']]
};
function canOpenBase(target,sub='',actor=role){
 if(target==='home'||target==='moduli')return true;
 if(actor==='prehire'||actor==='casekeeper')return false;
 if(target==='documenti'||target==='statistiche'||target==='profilo'||target==='impostazioni')return actor==='employee';
 if(target==='approvazioni')return actor==='manager';
 if(target==='servizi'){
  if(sub==='ticket'||!sub)return ['employee','manager','it'].includes(actor);
  if(sub==='spazi')return ['employee','facilities'].includes(actor);
  if(sub==='dotazioni')return actor==='employee';
  return staff.includes(actor);
 }
 if(target==='persone'){
  if(sub==='onboarding'||sub==='community')return actor==='employee';
  return staff.includes(actor);
 }
 if(target==='supporto')return staff.includes(actor);
 return actor==='employee';
}
const findSuiteModule=id=>suiteWorkflows.get(id)||suiteSpecial.get(id);
function canOpenSuiteHref(href){
 const [base,slug='']=href.slice(1).split('/');
 return base==='moduli'&&slug?canViewModule(findSuiteModule(slug)):canOpenBase(base,slug);
}
function activeAreaLinks(areaId){
 return (areaAlternatives[areaId]||[]).filter(([id])=>canViewModule(findSuiteModule(id)));
}
function resolveSuiteArea(area){
 if(area.slug==='community'&&role!=='employee'&&canViewModule(suiteWorkflows.get('bacheca')))return {...area,href:'#moduli/bacheca'};
 if(area.slug==='assistenza'&&role==='it')return {...area,href:'#servizi/ticket'};
 if(area.slug==='ingressi'&&role==='employee')return {...area,href:'#persone/onboarding'};
 if(area.slug==='paghe'&&role==='employee')return {...area,href:'#documenti/cedolini'};
 if(area.slug==='procedure')return {...area,href:'#moduli/articoli'};
 if(canOpenSuiteHref(area.href))return area;
 const alternative=activeAreaLinks(area.id)[0];
 return alternative?{...area,href:'#moduli/'+alternative[0]}:null;
}
function suiteCatalog(){
 const results=availableWorkspaces().flatMap(item=>item.paths.map(route=>{
  const label=routeLabel(route),name=item.paths.length===1?item.label:label;
  const section=item.paths.length===1?'':item.label;
  const match=[name,label,section].join(' ');
  return `<a class="suite-area" hidden href="#${route}" data-suite-match="${portalEscape(match)}"><strong>${portalEscape(name)}</strong>${section?'<span>'+portalEscape(section)+'</span>':''}${icon('chevron')}</a>`;
 }));
 return `${heading('Cerca funzioni')}
 <div class="suite-searchbar"><label>Cerca una funzione<input id="suite-area-search" type="search" placeholder="Per esempio onboarding"></label></div>
 <div class="suite-catalog suite-areas">${results.join('')}</div>
 <p class="portal-empty" id="suite-catalog-empty" hidden>Nessuna funzione corrisponde alla ricerca.</p>`;
}
document.addEventListener('input',event=>{
 if(event.target.id==='suite-area-search'){
  const words=terms(event.target.value);
  const links=[...document.querySelectorAll('.suite-area[data-suite-match]')];
  for(const link of links){
   const value=terms(link.dataset.suiteMatch).join(' ');
   link.hidden=!words.length||!words.every(word=>value.includes(word));
  }
  document.querySelector('#suite-catalog-empty').hidden=!words.length||links.some(link=>!link.hidden);
 }
 if(event.target.id==='suite-list-search')filterWorkflowList();
});
document.addEventListener('change',event=>{if(event.target.id==='suite-list-status')filterWorkflowList();});
const moduleFilters=new Map();
function filterWorkflowList(){
 const saved={text:document.querySelector('#suite-list-search').value,status:document.querySelector('#suite-list-status').value};
 moduleFilters.set(role+'/'+section,saved);
 const query=terms(document.querySelector('#suite-list-search').value);
 const status=document.querySelector('#suite-list-status').value;
 let n=0;
 for(const row of document.querySelectorAll('[data-suite-row]')){
  const match=terms(row.dataset.suiteRow).join(' ');
  row.hidden=!(query.every(word=>match.includes(word))&&(!status||row.dataset.suiteStatus===status));
  if(!row.hidden)n++;
 }
 document.querySelector('#suite-list-empty').hidden=n>0;
 document.querySelectorAll('[data-pipeline-stage]').forEach(column=>{const count=column.querySelectorAll('[data-pipeline-card]:not([hidden])').length;column.querySelector('.pipeline-empty').hidden=count>0;});
}
function flowTitle(module,row){
 return module.describe?.(row)||row.data.title||row.data.name||module.item;
}
const flowStatusClass=status=>/chiusa|approvat|completat|pubblicat|consolidat|attiv|confermat|riconciliat/i.test(status)?'green':/in attesa|verifica|richiest|errore|respint|rifiutat/i.test(status)?'amber':'';
const flowBadge=status=>portalBadge(status,flowStatusClass(status));
function flowFields(module){
 const source=[...module.fields,...module.steps.flatMap(step=>step.fields||[])];
 const unique=new Map();
 for(const item of source)if(!unique.has(item.id))unique.set(item.id,item);
 return [...unique.values()];
}
function flowDetail(module,row){
 if(!row)return suiteNoAccess();
 const concealed=new Set(module.mask?.(row,role)||[]);
 const values=flowFields(module).filter(item=>row.data[item.id]!==undefined&&!concealed.has(item.id));
 const edit=canEditFlow(module,row)?suiteButton('Modifica bozza',`data-suite-edit data-suite-id="${portalEscape(row.id)}"`):'';
 const actions=edit+module.steps.map((transition,index)=>canAct(module,row,transition)?
  suiteButton(transition.label,`data-suite-transition="${index}" data-suite-id="${portalEscape(row.id)}"`,index===0?'primary':'outline'):'').join('');
 return `<div class="suite-detail-grid">${specialPanel(portalEscape(flowTitle(module,row)),`
 <dl class="suite-record-fields">${values.map(item=>`<div><dt>${portalEscape(item.label)}</dt><dd>${portalEscape(formatValue(row.data[item.id],item))}</dd></div>`).join('')}</dl>
 ${module.extras?.(row)||''}${actions?`<div class="portal-actions suite-row-actions">${actions}</div>`:''}`,flowBadge(row.status))}
 ${specialPanel('Cronologia',suiteList(row.history.map(event=>`<strong>${portalEscape(event.text)}</strong><small>${portalEscape(suiteRoles[event.actor]||event.actor)} · ${portalLabelDate(event.at)}</small>`)))}</div>`;
}
function flowList(module,records){
 const saved=moduleFilters.get(role+'/'+module.id)||{text:'',status:''};
 const searchable=row=>[flowTitle(module,row),...(module.display||[]).map(id=>{
  const field=flowFields(module).find(item=>item.id===id);
  return field?formatValue(row.data[id],field):'';
 })].join(' ');
 const visible=row=>(!saved.status||saved.status===row.status)&&terms(saved.text).every(term=>terms(searchable(row)).join(' ').includes(term));
 const status=[...new Set(records.map(row=>row.status))];
 const create=module.create.includes(role)?suiteButton('Crea '+module.item,`data-suite-create="${module.id}"`,'primary'):'';
 const showCard=row=>{
  const moves=module.steps.map((action,index)=>({action,index})).filter(({action})=>canAct(module,row,action)&&action.to!==row.status);
  return `<article class="pipeline-card" draggable="${moves.length?'true':'false'}" data-pipeline-card="${portalEscape(row.id)}" data-pipeline-module="${module.id}" ${visible(row)?'':'hidden'} data-suite-row="${portalEscape(searchable(row))}" data-suite-status="${portalEscape(row.status)}"><div class="pipeline-card-top"><span class="pipeline-card-kind">${portalEscape(row.data.client||row.data.vacancy||module.item)}</span>${moves.length?`<span class="pipeline-grip" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="5" r="1.5"/><circle cx="16" cy="5" r="1.5"/><circle cx="8" cy="12" r="1.5"/><circle cx="16" cy="12" r="1.5"/><circle cx="8" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/></svg></span>`:''}</div>${recordLink(module.id,row,flowTitle(module,row))}<div class="pipeline-card-meta">${module.id==='vendite'?`<strong>${cash(row.data.value||0)}</strong>`:portalBadge(row.status)}${row.data.deadline||row.data.date?`<small>${portalDate(row.data.deadline||row.data.date)}</small>`:''}</div>${moves.length?`<details class="pipeline-moves"><summary>Sposta ${icon('chevron')}</summary><div>${moves.map(({action,index})=>`<button type="button" data-pipeline-move="${index}" data-pipeline-id="${portalEscape(row.id)}" data-pipeline-module="${module.id}">${portalEscape(action.to)}</button>`).join('')}</div></details>`:''}</article>`;
 };

 const headers=(module.display||[]).filter(name=>name!=='title');
 const fieldList=headers.map(name=>flowFields(module).find(item=>item.id===name)||{id:name,label:name});
 const tools=records.length?`<div class="portal-filters suite-list-filters"><label><span class="portal-sr-only">Cerca nelle pratiche</span><input id="suite-list-search" type="search" placeholder="Cerca nei risultati" value="${portalEscape(saved.text)}"></label><label><span class="portal-sr-only">Stato</span><select id="suite-list-status"><option value="">Tutti</option>${status.map(item=>`<option ${saved.status===item?'selected':''}>${portalEscape(item)}</option>`).join('')}</select></label></div>`:'';
 let contents='';
 if(module.layout==='pipeline'&&records.length){
  const stages=[...new Set([module.start,...module.steps.map(item=>item.to),...status])];
  contents=`<p class="pipeline-help">Trascina una card nella fase successiva oppure usa “Sposta”. Le fasi disponibili si evidenziano durante il trascinamento.</p><div class="suite-pipeline" tabindex="0" aria-label="Pipeline ${portalEscape(module.title)}">${stages.map(stage=>`<section data-pipeline-stage="${portalEscape(stage)}" data-pipeline-module="${module.id}" aria-label="${portalEscape(stage)}"><h3>${portalEscape(stage)}</h3>${records.filter(row=>row.status===stage).map(showCard).join('')}<p class="pipeline-empty" ${records.some(row=>row.status===stage&&visible(row))?'hidden':''}>Nessuna pratica</p></section>`).join('')}</div>`;
 }else{
  contents=records.length?`<div class="table-wrap" tabindex="0" aria-label="${portalEscape(module.title)}"><table><thead><tr><th scope="col">${portalEscape(module.item.charAt(0).toLocaleUpperCase('it')+module.item.slice(1))}</th>
  ${fieldList.map(item=>`<th scope="col">${portalEscape(item.label)}</th>`).join('')}<th scope="col">Stato</th></tr></thead><tbody>
  ${records.map(row=>`<tr ${visible(row)?'':'hidden'} data-suite-row="${portalEscape(searchable(row))}" data-suite-status="${portalEscape(row.status)}"><th scope="row">${recordLink(module.id,row,flowTitle(module,row))}</th>
  ${fieldList.map(item=>`<td>${portalEscape(formatValue(row.data[item.id],item))}</td>`).join('')}<td>${flowBadge(row.status)}</td></tr>`).join('')}</tbody></table></div>`:portalEmpty('Nessuna pratica registrata.');
 }
 return (module.summary?.(records)||'')+specialPanel(module.layout==='pipeline'?'Pipeline':module.title,contents+`<p class="portal-empty" id="suite-list-empty" ${records.length&&!records.some(visible)?'':'hidden'}>Nessuna pratica corrisponde ai filtri.</p>`,`<div class="tv-register-controls">${tools}${create}</div>`);
}
const procurementViews=[
 ['richieste','Richieste',row=>!row.data.order],
 ['ordini','Ordini',row=>!!row.data.order],
 ['ricezioni','Ricezioni',row=>row.data.order&&['Ordinata in demo','Ricevuta parziale','Ricevuta completa'].includes(row.status)]
];
let procurementView='richieste';
function procurementRegister(records,current){
 const view=procurementViews.find(([id])=>id===procurementView);
 const tabs=`<div class="filterbar" aria-label="Viste acquisti">${procurementViews.map(([id,label])=>
  `<button type="button" aria-pressed="${id===procurementView}" data-procurement-view="${id}">${label}</button>`).join('')}</div>`;
 return tabs+flowList(suiteWorkflows.get('acquisti'),records.filter(row=>row===current||view[2](row)));
}
document.addEventListener('click',event=>{
 const tab=event.target.closest('[data-procurement-view]');
 if(!tab||role!=='procurement'||page!=='moduli'||section!=='acquisti')return;
 procurementView=tab.dataset.procurementView;
 moduleFilters.delete(role+'/acquisti');
 if(detail)location.hash='moduli/acquisti';
 else{
  render();
  document.querySelector('[data-procurement-view="'+procurementView+'"]')?.focus();
 }
});
function suitePage(id,rowId){
 if(!id)return suiteCatalog();
 const module=findSuiteModule(id);
 if(!canViewModule(module))return suiteNoAccess();
 const listPath='moduli/'+id;
 let body;
 if(suiteWorkflows.has(id)){
  const records=ownRecords(id).filter(row=>canSeeRecord(module,row));
  const current=records.find(row=>row.id===rowId);
  const list=role==='procurement'&&id==='acquisti'?procurementRegister(records,current):flowList(module,records);
  body=rowId?(current?detailWorkspace(list,flowDetail(module,current),listPath):suiteNoAccess()):list;
 }else{
  const result=module.draw(rowId);
  const detailScreens=['matrice-competenze','esecuzioni','sondaggi','report','articoli','import','canale','dati-personalizzati','rapporto','struttura','regole-professionali'];
  body=rowId&&detailScreens.includes(id)?detailWorkspace(module.draw(''),result,listPath):result;
 }
 const myPurchases=id==='acquisti'&&role==='employee';
 const fromDecisions=operationalOrigin?.actor===role&&operationalOrigin.target==='#'+[page,section,detail].filter(Boolean).join('/');
 const title=fromDecisions?'Da fare e decisioni':myPurchases?'Le mie richieste di acquisto':module.title;
 const description=fromDecisions?'':myPurchases?'Invia una richiesta e segui lo stato.':module.description||'';
 return heading(title,description)+`<div class="suite-content">${body}</div>`;
}
document.addEventListener('click',event=>{
 const control=event.target.closest('[data-suite-create],[data-suite-edit],[data-suite-transition],[data-suite-command]');
 if(!control)return;
 const {suiteCreate,suiteEdit,suiteTransition,suiteId:id,suiteCommand:command}=control.dataset;
 const module=page==='moduli'?findSuiteModule(section):
  role==='project'&&page==='area'&&section==='crescita'&&detail==='sondaggi'&&command==='poll-vote'?suiteSpecial.get('sondaggi'):
  page==='home'&&role==='prehire'?suiteSpecial.get('preboarding'):
  page==='home'&&role==='casekeeper'?suiteSpecial.get('canale'):null;
 if(!canViewModule(module))return;
 if(command){suiteSpecialCommands.get(command)?.(id);return;}
 if(suiteCreate&&module.create?.includes(role)){
  openSuiteDialog('Crea '+module.item,module.fields.filter(item=>module.id!=='carte'||role!=='employee'||item.id!=='person').map(item=>inputMarkup(module.id==='carte'&&role==='finance'&&item.id==='person'?{...item,optional:false}:item)).join(''),'Salva pratica',form=>createFlowRecord(module,form));
  return;
 }
 if(suiteEdit!==undefined){
  const row=ownRecords(module.id).find(item=>item.id===id);
  if(!row||!canEditFlow(module,row))return;
  openSuiteDialog('Modifica bozza',module.fields.map(item=>inputMarkup(item,row.data[item.id])).join(''),'Salva modifiche',
   form=>editFlowRecord(module,row.id,row.revision,form));
  return;
 }
 if(suiteTransition!==undefined){
  const row=ownRecords(module.id).find(record=>record.id===id);
  const transition=module.steps[Number(suiteTransition)];
  if(!row||!transition||!canAct(module,row,transition))return;
  const fields=(transition.fields||[]).map(item=>inputMarkup(item)).join('');
  openSuiteDialog(transition.label,fields||'<p class="portal-muted">Conferma dopo aver verificato i dati della pratica.</p>',
   'Conferma',form=>transitionFlowRecord(module,row.id,row.revision,transition,form));
 }
});
function workspaceHome(){
 if(role==='prehire')return `${heading('Benvenuto in AGIC','Contesto preassunto · dati dimostrativi')}${suiteSpecial.get('preboarding').draw()}`;
 if(role==='casekeeper')return `${heading('Canale dedicato','Contesto gestore · simulazione')}${suiteSpecial.get('canale').draw()}`;
 const state=readSuite(),modules=availableWorkspaces().flatMap(item=>item.paths)
  .filter(path=>path.startsWith('moduli/')).map(path=>findSuiteModule(path.split('/')[1])).filter(module=>module?.steps&&canViewModule(module));
 const titles={hr:'Gestione persone',finance:'Gestione economica',it:'Servizi IT',admin:'Amministrazione della piattaforma',
  recruiter:'Selezione e posizioni',procurement:'Acquisti',director:'Controllo e decisioni',project:'Commesse e opportunità',facilities:'Sedi e copertura',tutor:'Percorsi assegnati'};
 const queues=modules.flatMap(module=>module.steps?ownRecords(module.id,state)
  .filter(row=>module.steps.some(action=>canAct(module,row,action))).map(row=>[module,row]):[]);
 if(role==='project')return projectWorkspaceHome(modules,state,queues);
 if(role==='finance')return financeDashboard(state,queues);
 if(role==='facilities')return facilitiesDashboard();
 return operationalDashboard(state,modules,queues);
}
function projectWorkspaceHome(modules,state,queues){
 const assignments=ownRecords('assegnazioni',state).filter(row=>canSeeRecord(findSuiteModule('assegnazioni'),row));
 const activeAssignments=assignments.filter(row=>row.status==='Attiva');
 const actionable=queues.filter(([module,row])=>module.id!=='assegnazioni'||row.status!=='Attiva');
 const opportunities=ownRecords('vendite',state),openOpportunities=opportunities.filter(row=>!['Vinta','Persa','Bozza contabile richiesta'].includes(row.status));
 const today=TimeVision.today,limit=new Date(today+'T12:00:00');limit.setDate(limit.getDate()+30);const cutoff=limit.toISOString().slice(0,10);
 const deadlines=[...activeAssignments.map(row=>({module:findSuiteModule('assegnazioni'),row,date:row.data.to})),
  ...openOpportunities.map(row=>({module:findSuiteModule('vendite'),row,date:row.data.offerSnapshot?.valid||row.data.due}))]
  .filter(item=>item.date&&item.date>=today&&item.date<=cutoff).sort((a,b)=>a.date.localeCompare(b.date));
 const priority=[...actionable.map(([module,row])=>({module,row})),...deadlines.map(({module,row})=>({module,row}))]
  .filter((item,index,all)=>all.findIndex(candidate=>candidate.row.id===item.row.id)===index).slice(0,5);
 const priorityRows=priority.map(({module,row})=>{
  const date=row.data.to||row.data.offerSnapshot?.valid||row.data.due;
  const context=date?'Scadenza '+portalDate(date):row.data.client||'Passaggio disponibile nel flusso';
  const tint=module.id==='assegnazioni'?'pink':'orange';
  return actionRow(module.id==='assegnazioni'?'briefcase':'growth',tint,portalEscape(module.title+' · '+flowTitle(module,row)),portalEscape(context),flowBadge(row.status),'moduli/'+module.id+'/'+row.id);
 }).join('');
 const opportunityLinks=openOpportunities.slice(0,3).map(row=>`<a class="project-opportunity" href="#moduli/vendite/${portalEscape(row.id)}"><span><strong>${portalEscape(flowTitle(findSuiteModule('vendite'),row))}</strong><small>${portalEscape(row.data.client||'Cliente demo')} · ${portalEscape(row.status)}</small></span><b>${cash(row.data.value||0)}</b>${icon('chevron')}</a>`).join('');
 const monthly=new Map();for(const row of openOpportunities){const month=String(row.data.date||'').slice(0,7);if(/^\d{4}-\d{2}$/.test(month))monthly.set(month,(monthly.get(month)||0)+Number(row.data.value||0));}
 const monthRows=[...monthly].sort(([a],[b])=>a.localeCompare(b));const maxMonth=Math.max(1,...monthRows.map(([,amount])=>amount));
 const stages=['Nuova','Qualificata','Proposta','Vinta','Persa','Bozza contabile richiesta'];const stageColors=['#d1006c','#8654b7','#d59c37','#328661','#777582','#4276ac'];const stageRows=stages.map((status,index)=>({status,color:stageColors[index],rows:opportunities.filter(row=>row.status===status)}));
 const slices=[];let offset=0;for(const stage of stageRows){const width=opportunities.length?100*stage.rows.length/opportunities.length:0;if(width)slices.push(`${stage.color} ${offset}% ${offset+width}%`);offset+=width;}
 const salesOverview=`<div class="project-sales-grid"><section class="panel project-sales-overview"><div class="section-line"><div><span class="eyebrow">VENDITE · DATI DEMO</span><h2>Valore previsto per mese</h2></div></div><div><p class="portal-muted">Mese di registrazione delle opportunità ancora aperte.</p>${monthRows.length?`<div class="sales-bars">${monthRows.map(([month,amount])=>`<a class="sales-bar-row" href="#moduli/vendite"><span>${portalEscape(new Intl.DateTimeFormat('it-IT',{month:'short',year:'numeric'}).format(new Date(month+'-01T12:00:00')))}</span><span class="sales-bar-track"><span style="width:${100*amount/maxMonth}%"></span></span><strong>${cash(amount)}</strong></a>`).join('')}</div>`:portalEmpty('Nessuna opportunità aperta con data.')}</div></section><section class="panel project-sales-overview"><div class="section-line"><div><span class="eyebrow">PIPELINE COMMERCIALE</span><h2>Pipeline per fase</h2></div><a class="text-link" href="#moduli/vendite">Apri pipeline ${icon('arrow')}</a></div><div><p class="portal-muted">Quota delle opportunità nella fase attuale, non conversioni.</p><div class="sales-donut-layout"><div class="sales-donut" role="img" aria-label="${stageRows.map(stage=>stage.status+': '+stage.rows.length).join(', ')}" style="background:${slices.length?`conic-gradient(${slices.join(',')})`:'var(--soft)'}"><div><strong>${opportunities.length}</strong><small>opportunità</small></div></div><div class="sales-donut-legend">${stageRows.map(stage=>`<a href="#moduli/vendite"><i style="background:${stage.color}"></i><span>${stage.status}</span><strong>${stage.rows.length}</strong></a>`).join('')}</div></div></section></div>`;
 const nearest=deadlines[0];
 return `${heading('Commesse e opportunità','Assegnazioni attive, scadenze e pipeline commerciale in un’unica vista.')}
 <div class="project-dashboard"><section class="role-hero"><div><span class="eyebrow">PROJECT MANAGER · PORTAFOGLIO</span><h2>Fai avanzare il lavoro.</h2><p>Le pratiche prioritarie portano direttamente al punto in cui intervenire.</p></div><a class="primary" href="#moduli/vendite">Apri le opportunità ${icon('arrow')}</a></section>
 ${salesOverview}<div class="role-dashboard-grid"><section class="panel role-priorities"><div class="section-line"><div><span class="eyebrow">PRIORITÀ E SCADENZE</span><h2>Prossime azioni</h2></div><a class="text-link" href="#moduli/assegnazioni">Tutte le assegnazioni ${icon('arrow')}</a></div><div class="rows">${priorityRows||portalEmpty('Non ci sono attività urgenti in questo momento.')}</div></section>
 <div class="stack"><section class="panel"><div class="section-line"><div><span class="eyebrow">PIPELINE COMMERCIALE</span><h2>Opportunità da seguire</h2></div><a class="text-link" href="#moduli/vendite">Apri pipeline</a></div><div class="project-opportunities">${opportunityLinks||portalEmpty('Nessuna opportunità aperta.')}</div></section>
 <section class="panel project-next"><span class="eyebrow">PROSSIMA SCADENZA</span>${nearest?`<a href="#moduli/${nearest.module.id}/${portalEscape(nearest.row.id)}"><strong>${portalEscape(flowTitle(nearest.module,nearest.row))}</strong><span>${portalDate(nearest.date)} · ${portalEscape(nearest.module.title)}</span>${icon('arrow')}</a>`:'<p>Nessuna scadenza imminente.</p>'}</section></div></div></div>`;
}
peoplePages.moduli=suitePage;

function financeDashboard(state,queues){
 const count=(table,status)=>ownRecords(table,state).filter(row=>status.includes(row.status)).length;
 const cards=ownRecords('carte',state),issued=cards.filter(row=>row.status==='Emissione simulata');
 const reviews=ownRecords('revisioni-spese',state).filter(row=>canSeeRecord(findSuiteModule('revisioni-spese'),row));
 const expenseStages=[['Da verificare',['In verifica']],['Da correggere',['Da correggere']],['Approvate',['Approvata']],['Respinte',['Respinta']]].map(([label,statuses])=>({label,value:reviews.filter(row=>statuses.includes(row.status)).length}));
 const expenseMax=Math.max(1,...expenseStages.map(stage=>stage.value));
 const financeOverview=`<section class="panel finance-overview"><div class="section-line"><div><span class="eyebrow">QUADRO OPERATIVO</span><h2>Stato dei giustificativi</h2></div><a class="text-link" href="#moduli/revisioni-spese">Apri revisioni ${icon('arrow')}</a></div><p class="portal-muted">Pratiche presenti nella demo · aggiornate con le decisioni salvate.</p>${reviews.length?`<div class="finance-bars" aria-label="Distribuzione giustificativi per stato">${expenseStages.map((stage,index)=>`<a href="#moduli/revisioni-spese" class="finance-bar-row"><span>${stage.label}</span><span class="finance-bar-track"><span class="finance-bar-fill finance-bar-${index}" style="width:${100*stage.value/expenseMax}%"></span></span><strong>${stage.value}</strong></a>`).join('')}</div>`:portalEmpty('Nessun giustificativo registrato.')}</section>`;
 const metrics=[['Spese in verifica',count('revisioni-spese',['In verifica']),'revisioni-spese'],['Carte da emettere',count('carte',['Richiesta','Approvata']),'carte'],['Movimenti da riconciliare',count('transazioni',['Contabilizzata in demo']),'transazioni'],['Pagamenti da lavorare',count('tesoreria',['Preparata','Autorizzata','Errore simulazione']),'tesoreria']];
 const unique=queues.filter(([m,r],i,all)=>all.findIndex(([n,t])=>n.id===m.id&&t.id===r.id)===i);
 return heading('Gestione economica','Spese, carte e pagamenti · dati demo')+`<div class="role-dashboard"><section class="role-hero"><div><h2>Le operazioni di oggi</h2><p>Controlla i giustificativi, assegna le carte e prepara i pagamenti.</p></div><a class="primary" href="#moduli/carte">Gestisci carte ${icon('arrow')}</a></section><div class="role-metrics">${metrics.map(([label,value,id])=>`<a href="#moduli/${id}"><span>${label}</span><strong>${value}</strong><small>Apri il registro</small></a>`).join('')}</div>${financeOverview}<div class="role-dashboard-grid"><section class="panel"><h2>Da gestire</h2><div class="rows">${unique.slice(0,7).map(([m,r])=>actionRow('receipt','orange',portalEscape(flowTitle(m,r)),portalEscape(m.title),flowBadge(r.status),'moduli/'+m.id+'/'+r.id)).join('')||portalEmpty('Nessuna operazione in attesa.')}</div></section><section class="panel"><h2>Carte emesse nella demo</h2><p>${issued.length} carte · limite complessivo ${cash(issued.reduce((n,r)=>n+(r.data.limit||0),0))}</p>${cards.slice(0,4).map(r=>actionRow('receipt','pink',portalEscape(portalPerson(r.data.person||'francesco')?.name||'Titolare da verificare'),portalEscape(r.data.title),flowBadge(r.status),'moduli/carte/'+r.id)).join('')}<a class="text-link" href="#moduli/carte">Nuova carta o richiesta</a></section></div></div>`;
}
function facilitiesDashboard(){
 const active=peopleStore.bookings.filter(row=>!row.cancelled&&row.date>=TimeVision.today);
 return heading('Sedi e servizi','Panoramica Facilities · dati demo')+`<section class="role-hero"><div><h2>I tuoi uffici, a colpo d’occhio</h2><p>Esplora gli spazi e controlla le prenotazioni di tutte le persone.</p></div><a class="primary" href="#servizi/spazi">Apri spazi e prenotazioni ${icon('arrow')}</a></section><div class="role-metrics"><a href="#servizi/spazi"><span>Sedi</span><strong>${new Set(portalSpaces.map(r=>r.place)).size}</strong><small>Roma, Milano e Bologna</small></a><a href="#servizi/spazi"><span>Spazi censiti</span><strong>${portalSpaces.length}</strong><small>Sale e scrivanie</small></a><a href="#servizi/spazi"><span>Prenotazioni future</span><strong>${active.length}</strong><small>Tutte le persone · da oggi</small></a><a href="#moduli/calendario-team"><span>Copertura</span><strong>Team</strong><small>Apri disponibilità e assenze</small></a></div><section class="panel"><h2>Prossime prenotazioni</h2>${active.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).slice(0,6).map(r=>actionRow('calendar','orange',portalEscape(portalSpaces.find(p=>p.id===r.space)?.name||r.space),portalDate(r.date)+' · '+r.start+'–'+r.end,portalBadge(bookingOwner(r)==='francesco'?'Francesco Urilli':suiteRoles[bookingOwner(r)]||bookingOwner(r)),'servizi/spazi/'+r.id)).join('')||portalEmpty('Nessuna prenotazione futura.')}</section>`;
}

const operationalHomes={
 director:{title:'Controllo e decisioni',intro:'Le decisioni che fanno avanzare l’azienda.',primary:['organico','Esamina il piano assunzioni'],metrics:[['Posizioni da approvare','organico',['In revisione']],['Pagamenti da autorizzare','tesoreria',['Da autorizzare']],['Proposte retributive','revisioni',['Presentata']],['Costi da consolidare','costi',['Riconciliato']]],focus:['organico','costi','vendite'],actions:[['report','Report economici'],['cicli-retributivi','Cicli retributivi'],['obiettivi-team','Obiettivi aziendali']]},
 recruiter:{title:'Selezione e posizioni',intro:'Dalle posizioni approvate alle prossime assunzioni.',primary:['recruiting','Apri la pipeline'],metrics:[['Posizioni da avviare','organico',['Posizione approvata']],['Candidature da esaminare','recruiting',['Nuovo','Screening']],['Colloqui in corso','recruiting',['Colloqui']],['Offerte aperte','recruiting',['Offerta']]],focus:['recruiting','organico'],actions:[['recruiting','Nuova candidatura'],['organico','Piano assunzioni'],['posizioni','Catalogo posizioni']]},
 hr:{title:'Gestione persone',intro:'Ingressi, documenti e processi delle persone.',primary:['ingressi','Gestisci gli ingressi'],metrics:[['Ingressi in preparazione','ingressi',['Preparazione','Preboarding']],['Piani di uscita aperti','uscite',['Pianificato','Attivo','In verifica','Errore servizi','Esito servizi verificato']],['Firme da inviare','firme',['Da inviare']],['Posizioni in revisione','organico',['In revisione']]],focus:['ingressi','uscite','organico'],actions:[['recruiting','Pipeline candidati'],['variabili','Variabili paghe'],['performance','Cicli di valutazione']]},
 procurement:{title:'Acquisti e consegne',intro:'Dalle richieste approvate alla ricezione completa.',primary:['acquisti','Gestisci gli ordini'],metrics:[['Richieste approvate','acquisti',['Approvata']],['Ordini in consegna','acquisti',['Ordinata in demo']],['Consegne parziali','acquisti',['Ricevuta parziale']],['Ordini da chiudere','acquisti',['Ricevuta completa']]],focus:['acquisti'],actions:[['acquisti','Registro richieste e ordini'],['esecuzioni','Processi assegnati']]},
 it:{title:'Operatività IT',intro:'Assistenza, accessi e dotazioni da gestire.',primary:['applicazioni','Gestisci gli accessi'],metrics:[['Accessi da lavorare','applicazioni',['Approvata','Fallita','In esecuzione demo','Revoca da verificare']],['Dotazioni da recuperare','inventario',['In restituzione']],['Beni in manutenzione','inventario',['In manutenzione']],['Uscite da verificare','uscite',['Attivo','In verifica','Errore servizi']]],focus:['applicazioni','inventario','software'],actions:[['inventario','Inventario e consegne'],['software','Licenze e rinnovi'],['esecuzioni','Attività dei processi']]},
 admin:{title:'Amministrazione della piattaforma',intro:'Permessi, processi e configurazioni da verificare.',primary:['permessi','Verifica gli accessi'],metrics:[['Permessi da verificare','permessi',['Bozza','Verificata']],['Workflow da pubblicare','workflow',['Bozza']],['Configurazioni in bozza','piattaforma',['Bozza']],['Escalation aperte','escalation',['Bozza','Pronta per revisione']]],focus:['permessi','workflow','escalation'],actions:[['audit','Registro modifiche'],['import','Importazione dati'],['esecuzioni','Esecuzioni dei processi']]},
 tutor:{title:'Percorsi assegnati',intro:'Accompagna i nuovi colleghi nei prossimi passi.',primary:['ingressi','Apri i percorsi'],metrics:[['Ingressi da avviare','ingressi',['Ingresso']],['Inserimenti in corso','ingressi',['In corso']],['Percorsi in preboarding','ingressi',['Preparazione','Preboarding']],['Percorsi completati','ingressi',['Completato']]],focus:['ingressi'],actions:[['esecuzioni','Attività assegnate'],['attivita','Da fare']]}
};
function operationalDashboard(state,modules,queues){
 const config=operationalHomes[role];if(!config)return heading(suiteRoles[role])+portalEmpty('Nessuna attività disponibile.');
 const records=id=>{const m=findSuiteModule(id);return m&&canViewModule(m)?ownRecords(id,state).filter(r=>canSeeRecord(m,r)):[];};
 const metric=config.metrics.map(([label,id,statuses])=>({label,id,value:records(id).filter(r=>statuses.includes(r.status)).length}));
 const unique=queues.filter(([m,r],i,all)=>all.findIndex(([n,t])=>n.id===m.id&&t.id===r.id)===i);
 const dateOf=(r,m)=>[r.data.deadline,r.data.due,r.data.notice,r.data.renewal,r.data.end,r.data.valid,...(['ingressi','uscite','organico','turni','obiettivi-team','performance'].includes(m?.id)?[r.data.date]:[])].find(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d));
 const closed=/^(Completato|Concluso|Chiusa|Chiuse|Chiuso|Ritirata|Ritirato|Respinta|Non selezionato|Assunto|Assunta|Revocata|Persa)$/;
 const today=TimeVision.today,until=new Date(today+'T12:00:00');until.setDate(until.getDate()+30);const cutoff=until.toISOString().slice(0,10);
 const deadlines=[...new Map(modules.map(m=>[m.id,m])).values()].flatMap(m=>records(m.id).filter(r=>!closed.test(r.status)).map(r=>({m,r,date:dateOf(r,m)}))).filter(x=>x.date&&x.date<=cutoff).sort((a,b)=>a.date.localeCompare(b.date));
 const priorities=unique.sort((a,b)=>{const ad=dateOf(a[1],a[0]),bd=dateOf(b[1],b[0]);return (ad||'9999').localeCompare(bd||'9999');});
 const rows=priorities.slice(0,6).map(([m,r])=>{const action=m.steps.find(a=>canAct(m,r,a));return actionRow('checklist','orange',portalEscape(flowTitle(m,r)),portalEscape(m.title+' · '+(action.to==='Non selezionato'?'Esamina candidatura':action.label)),flowBadge(r.status),'moduli/'+m.id+'/'+r.id);}).join('');
 const focus=config.focus.filter(id=>canViewModule(findSuiteModule(id))).map(id=>{const m=findSuiteModule(id),list=records(id),byStatus=new Map();for(const r of list)byStatus.set(r.status,(byStatus.get(r.status)||0)+1);return `<section class="panel role-register"><div class="section-line"><h2>${portalEscape(m.title)}</h2><a class="text-link" href="#moduli/${id}">Apri registro ${icon('arrow')}</a></div>${list.length?`<div class="role-state-summary">${[...byStatus].map(([label,n])=>`<span>${portalEscape(label)} <b>${n}</b></span>`).join('')}</div>`:portalEmpty('Nessuna pratica presente.')}${id==='organico'?`<p>FTE approvati ${chargeNumber.format(list.filter(r=>['Posizione approvata','In ricerca','Assunta'].includes(r.status)).reduce((n,r)=>n+Number(r.data.fte||0),0))} · Costo annuo previsto ${cash(list.filter(r=>['Posizione approvata','In ricerca','Assunta'].includes(r.status)).reduce((n,r)=>n+Number(r.data.cost||0),0))}</p>`:''}${list.slice(0,3).map(r=>actionRow('briefcase','',portalEscape(flowTitle(m,r)),portalEscape(r.data.vacancy||r.data.person&&portalPerson(r.data.person)?.name||m.item),flowBadge(r.status),'moduli/'+id+'/'+r.id)).join('')}</section>`;}).join('');
 const runs=ownRecords('esecuzioni',state).filter(r=>['hr','admin'].includes(role)||r.data.tasks?.some(t=>t.role===role));
 const tasks=runs.flatMap(r=>(r.data.tasks||[]).filter(t=>t.role===role&&!(r.data.done||[]).includes(t.id)).map(t=>({r,t})));
 const processPanel=tasks.length?`<section class="panel"><h2>Attività dei processi</h2>${tasks.slice(0,4).map(({r,t})=>actionRow('checklist','pink',portalEscape(t.title),portalEscape(r.data.title),portalBadge((t.needs||[]).every(id=>(r.data.done||[]).includes(id))?'Da completare':'In attesa prerequisiti'),'moduli/esecuzioni/'+r.id)).join('')}</section>`:'';
 const tickets=role==='it'?peopleStore.tickets.filter(t=>t.status!=='Risolto'):[];
 const ticketsPanel=role==='it'?`<section class="panel"><div class="section-line"><h2>Assistenza aperta</h2><a class="text-link" href="#servizi/ticket">Apri coda</a></div>${tickets.slice(0,4).map(t=>actionRow('help','orange',portalEscape(t.title),portalEscape(t.category),flowBadge(t.status),'servizi/ticket/'+t.id)).join('')||portalEmpty('Nessun ticket aperto.')}</section>`:'';
 return heading(config.title,'Vista '+suiteRoles[role]+' · dati demo')+`<div class="role-dashboard"><section class="role-hero"><div><h2>${config.intro}</h2><p>Pratiche e decisioni da gestire nel tuo ambito.</p></div><a class="primary" href="#moduli/${config.primary[0]}">${config.primary[1]} ${icon('arrow')}</a></section><div class="role-metrics">${metric.map(x=>`<a href="#moduli/${x.id}"><span>${x.label}</span><strong>${x.value}</strong><small>Consulta il registro e gli stati</small></a>`).join('')}</div><div class="role-dashboard-grid"><div class="stack"><section class="panel"><div class="section-line"><h2>Le tue prossime azioni</h2><a class="text-link" href="#moduli/attivita">Tutte le attività</a></div><div class="rows">${rows||portalEmpty('Nessuna pratica richiede un tuo passaggio.')}</div></section>${ticketsPanel}${processPanel}${focus}</div><div class="stack"><section class="panel"><h2>Scadenze e date operative</h2><p class="portal-muted">Date trascorse e prossimi 30 giorni · pratiche aperte.</p>${deadlines.slice(0,5).map(({m,r,date})=>actionRow('calendar',date<today?'orange':'',portalEscape(flowTitle(m,r)),portalDate(date)+' · '+portalEscape(m.title),portalBadge(date<today?'Data trascorsa':'In calendario'),'moduli/'+m.id+'/'+r.id)).join('')||portalEmpty('Nessuna data operativa in questo periodo.')}</section><section class="panel"><h2>Accessi rapidi</h2><div class="role-shortcuts">${config.actions.filter(([id])=>canViewModule(findSuiteModule(id))).map(([id,label])=>`<a class="quick" href="#moduli/${id}">${label} ${icon('arrow')}</a>`).join('')}</div></section></div></div></div>`;
}

let pipelineDrag=null,pipelineSaving=false;
function clearPipelineDrag(){
 document.querySelectorAll('.is-drop-target,.is-drop-over,.is-dragging').forEach(el=>el.classList.remove('is-drop-target','is-drop-over','is-dragging'));pipelineDrag=null;
}
function pipelineMove(module,id,index,revision,actor){
 if(pipelineSaving)return;
 const row=ownRecords(module.id).find(r=>r.id===id),action=module.steps[index];
 if(role!==actor||!row||row.revision!==revision||!action||!canAct(module,row,action)){peopleAnnounce('La pratica è cambiata o questa fase non è disponibile.');return;}
 pipelineSaving=true;
 if(action.fields?.length){
  openSuiteDialog(action.label,action.fields.map(field=>inputMarkup(field)).join(''),'Conferma spostamento',form=>{
   if(role!==actor)throw Error('La vista di lavoro è cambiata.');
   return transitionFlowRecord(module,id,revision,action,form);
  });
  suiteDialog.addEventListener('close',()=>{pipelineSaving=false;},{once:true});
 }else{
  transitionFlowRecord(module,id,revision,action,new FormData()).then(result=>{render();peopleAnnounce(result.message);}).catch(error=>peopleAnnounce(error.message)).finally(()=>{pipelineSaving=false;});
 }
}
document.addEventListener('dragstart',event=>{
 const card=event.target.closest('[data-pipeline-card]');if(!card||card.draggable!==true||pipelineSaving){if(card)event.preventDefault();return;}
 const module=findSuiteModule(card.dataset.pipelineModule),row=ownRecords(module.id).find(r=>r.id===card.dataset.pipelineCard);
 if(!row||!canSeeRecord(module,row)){event.preventDefault();return;}
 const moves=module.steps.map((action,index)=>({action,index})).filter(({action})=>canAct(module,row,action)&&action.to!==row.status);
 if(!moves.length){event.preventDefault();return;}
 pipelineDrag={module,id:row.id,revision:row.revision,actor:role,moves};
 event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',row.id);card.classList.add('is-dragging');
 document.querySelectorAll('[data-pipeline-stage]').forEach(column=>{if(column.dataset.pipelineModule===module.id&&moves.some(({action})=>action.to===column.dataset.pipelineStage))column.classList.add('is-drop-target');});
});
document.addEventListener('dragover',event=>{const column=event.target.closest('[data-pipeline-stage]');if(!pipelineDrag||!column?.classList.contains('is-drop-target'))return;event.preventDefault();event.dataTransfer.dropEffect='move';document.querySelectorAll('.is-drop-over').forEach(el=>el.classList.remove('is-drop-over'));column.classList.add('is-drop-over');});
document.addEventListener('dragleave',event=>{const column=event.target.closest('[data-pipeline-stage]');if(column&&!column.contains(event.relatedTarget))column.classList.remove('is-drop-over');});
document.addEventListener('dragend',clearPipelineDrag);
document.addEventListener('drop',event=>{
 const column=event.target.closest('[data-pipeline-stage]'),context=pipelineDrag;if(!context||!column)return;
 event.preventDefault();const move=column.dataset.pipelineModule===context.module.id&&context.moves.find(({action})=>action.to===column.dataset.pipelineStage);
 clearPipelineDrag();if(!move){peopleAnnounce('Sposta la pratica in una delle fasi evidenziate.');return;}
 pipelineMove(context.module,context.id,move.index,context.revision,context.actor);
});
document.addEventListener('click',event=>{const button=event.target.closest('[data-pipeline-move]');if(!button)return;const module=findSuiteModule(button.dataset.pipelineModule),row=ownRecords(module.id).find(r=>r.id===button.dataset.pipelineId);if(row)pipelineMove(module,row.id,Number(button.dataset.pipelineMove),row.revision,role);});

// suite/project-growth
const projectGrowthTabs=[['formazione','Formazione'],['competenze','Competenze'],['certificazioni','Certificazioni'],['sondaggi','Sondaggi clima ed eNPS']];
const projectGrowthPath='area/crescita/';
const projectPollTabs=[['riepilogo','Riepilogo'],['questionario','Questionario'],['risultati','Risultati']];
const projectClimatePoll={
 id:'clima-lavoro',status:'Pubblicato',
 data:{title:'Clima e modalità di lavoro',question:'Quale modalità di lavoro preferisci?',due:'2026-12-22',threshold:5},
 categories:[['Ibrida',11],['Da remoto',5],['In sede',2]]
};
let projectPollFilter={search:'',status:''};
let projectPollTab='riepilogo';
let activeProjectPoll='';

function projectGrowthWorkspace(tab,id){
 const active=projectGrowthTabs.some(([key])=>key===tab)?tab:'sondaggi';
 return heading('Sviluppo e formazione','Project Manager · Dati demo')+
  portalTabs('area/crescita',projectGrowthTabs,active)+
  (active==='sondaggi'?projectSurveyWorkspace(id):projectTrainingWorkspace(active));
}
function projectSurveyWorkspace(id){
 const surveys=[projectClimatePoll,...ownRecords('sondaggi').filter(row=>row.status==='Pubblicato'||row.status==='Chiuso').map(row=>row.id==='demo-enps'?
  {...row,data:{...row.data,title:'eNPS trimestrale'}}:row)];
 const selected=surveys.find(row=>row.id===id);
 if(activeProjectPoll!==id){activeProjectPoll=id;projectPollTab='riepilogo';}
 const address=projectGrowthPath+'sondaggi';
 const rows=surveys.map(row=>{
  const label=portalEscape(row.data.title),route='#'+address+'/'+encodeURIComponent(row.id);
  const marker=row.status==='Pubblicato'?'Aperto':'Chiuso';
  const state=portalBadge(marker,marker==='Aperto'?'green':'');
  const attrs='data-project-poll="'+label+'" data-project-status="'+marker+'"';
  const metric=row.categories?row.categories.reduce((total,[,count])=>total+count,0):null;
  const answers=metric??'—';
  return selected?
   `<a ${attrs} href="${route}" class="tv-project-survey-row" ${row.id===id?'aria-current="page"':''}><strong>${label}</strong><small>${marker} · ${portalDate(row.data.due)}</small></a>`:
   `<tr ${attrs}><th scope="row"><a class="portal-inline-link" data-record-open href="${route}">${label}</a></th><td>${state}</td><td>${answers}</td><td>${portalDate(row.data.due)}</td></tr>`;
 }).join('');
 const filters=`<div class="portal-filters project-survey-filters"><label>Cerca sondaggio<input type="search" data-project-survey-search value="${portalEscape(projectPollFilter.search)}"></label><label>Stato<select data-project-survey-status>${[['','Tutti'],['Aperto','Aperti'],['Chiuso','Chiusi']].map(([value,label])=>`<option value="${value}" ${projectPollFilter.status===value?'selected':''}>${label}</option>`).join('')}</select></label></div>`;
 const empty='<p class="portal-empty" data-project-survey-empty hidden role="status">Nessun sondaggio corrisponde ai filtri.</p>';
 queueMicrotask(filterProjectSurveys);
 const list=selected?rows:`<div class="table-wrap"><table aria-label="Registro sondaggi"><thead><tr><th>Sondaggio</th><th>Stato</th><th>Risposte</th><th>Chiusura</th></tr></thead><tbody>${rows}</tbody></table></div>`;
 const register=specialPanel('Sondaggi',filters+list+empty);
 return selected?`<div class="tv-project-surveys">${register}${projectSurveyDetail(selected,address)}</div>`:register+(id?portalEmpty('Sondaggio non disponibile in questa vista.'):'' );
}
function projectSurveyDetail(row,address){
 const data=row.data;
 const tabs=`<nav class="portal-tabs tv-project-detail-tabs" aria-label="Dettaglio sondaggio">${projectPollTabs.map(([key,label])=>`<button type="button" data-project-poll-tab="${key}" aria-pressed="${projectPollTab===key}">${label}</button>`).join('')}</nav>`;
 const summary=suiteMetrics([['Stato',row.status==='Pubblicato'?'Aperto':'Chiuso'],['Chiusura',portalDate(data.due)],['Soglia di pubblicazione',data.threshold+' risposte']]);
 const question=`<h3>${portalEscape(data.question)}</h3><p>${row.categories?row.categories.map(([label])=>portalEscape(label)).join(' · '):'Scala da 0 a 10'}</p>`;
 let results=portalEmpty('I risultati aziendali di questo sondaggio sono riservati a HR. La vista Project Manager può consultare gli aggregati assegnati alla propria commessa.');
 if(row.categories){
  const count=row.categories.reduce((sum,[,n])=>sum+n,0);
  results=count<data.threshold?portalEmpty('Risultati non disponibili sotto la soglia configurata.'):
   suiteMetrics([['Risposte aggregate',count]])+`<h3>${portalEscape(data.question)}</h3><ul class="tv-project-poll-bars">${row.categories.map(([label,n])=>{
    const percent=Math.round(n/count*100);
    return `<li><span>${portalEscape(label)}</span><meter min="0" max="100" value="${percent}" aria-label="${portalEscape(label)}"></meter><strong>${n} (${percent}%)</strong></li>`;
   }).join('')}</ul><p class="portal-muted">Aggregato dimostrativo di commessa · soglia: ${data.threshold} risposte.</p>`;
 }
 const response=!row.categories&&row.status==='Pubblicato'&&data.due>=localPortalDay(new Date())?
  data.answered?.includes(role)?portalBadge('Risposta registrata','green'):specialButton('Rispondi','poll-vote',row.id,'primary'):'';
 return specialPanel(portalEscape(data.title),tabs+({riepilogo:summary,questionario:question,risultati:results}[projectPollTab])+
  (response&&projectPollTab==='questionario'?'<div class="portal-actions">'+response+'</div>':''),
  `<a class="outline" href="#${address}">Chiudi dettaglio</a>`);
}
function filterProjectSurveys(){
 const rows=[...document.querySelectorAll('[data-project-poll]')];
 if(!rows.length)return;
 const query=projectPollFilter.search.trim().toLocaleLowerCase('it');
 for(const row of rows)row.hidden=!row.dataset.projectPoll.toLocaleLowerCase('it').includes(query)||
  !!projectPollFilter.status&&row.dataset.projectStatus!==projectPollFilter.status;
 document.querySelector('[data-project-survey-empty]').hidden=rows.some(row=>!row.hidden);
}
document.addEventListener('input',event=>{
 if(event.target.matches('[data-project-survey-search]')){projectPollFilter.search=event.target.value;filterProjectSurveys();}
});
document.addEventListener('change',event=>{
 if(event.target.matches('[data-project-survey-status]')){projectPollFilter.status=event.target.value;filterProjectSurveys();}
});
document.addEventListener('click',event=>{
 const tab=event.target.closest('[data-project-poll-tab]')?.dataset.projectPollTab;
 if(!tab)return;
 projectPollTab=tab;
 render();
 document.querySelector('[data-project-poll-tab="'+tab+'"]')?.focus();
});
function projectTrainingWorkspace(tab){
 const state=readSuite();
 const people=[...new Set(ownRecords('assegnazioni',state).filter(row=>row.owner==='project'&&row.status==='Attiva'&&row.data.from<=TimeVision.today&&row.data.to>=TimeVision.today).map(row=>row.data.person))].map(portalPerson).filter(Boolean);
 if(!people.length)return specialPanel('Persone assegnate',portalEmpty('Aggiungi un’assegnazione attiva a una commessa per vedere i dati di sviluppo del team.'),suiteLink('assegnazioni','Gestisci assegnazioni'));
 const headers={formazione:['Persona','Corso','Lezioni completate'],competenze:['Persona','Ruolo','Evidenze verificate'],certificazioni:['Persona','Attestato','Scadenza','Stato']}[tab];
 const rows=people.flatMap(person=>{
  const name=portalEscape(person.name);
  if(tab==='competenze'){
   const evidence=ownRecords('evidenze',state).filter(row=>(row.data.person||'francesco')===person.id&&row.status==='Verificata');
   return [[name,portalEscape(person.job),String(evidence.length)]];
  }
  return portalCourses.filter(course=>state.preferences.learning?.[person.id]?.[course.id]||person.id==='francesco').flatMap(course=>learningEditions(state,course,person.id).flatMap(edition=>{
   if(tab==='certificazioni')return edition.certificate?[[name,portalEscape(edition.certificate.title),portalDate(edition.certificate.expires),portalEscape(learningState(edition))]]:[];
   return [[name,portalEscape(course.title),edition.lessons.length+' / '+course.lessons.length]];
  }));
 });
 return specialPanel('Persone assegnate',rows.length?suiteTable('Sviluppo delle persone assegnate',headers,rows):portalEmpty('Nessuna certificazione registrata per le persone assegnate.'));
}

// navigation
/* Each role gives every destination one home in the sidebar and section tabs. */
const nativeAliases={home:'stats',spese:'expenses',assenze:'absences',commesse:'permissions',profilo:'profile',impostazioni:'settings',supporto:'support'};
const nativeLabels={
 stats:'Home',home:'Home',timesheet:'Timesheet',presenze:'Presenze',expenses:'Note spese',absences:'Richieste',permissions:'Abilitazioni commesse',
 profile:'Profilo',approvazioni:'Richieste TimeVision','persone/directory':'Directory','persone/organigramma':'Organigramma',
 'persone/onboarding':'Onboarding','persone/community':'Community','documenti/personali':'Personali','documenti/aziendali':'Aziendali',
 'documenti/cedolini':'Cedolini','crescita/formazione':'Formazione','crescita/certificazioni':'Certificazioni',
 'crescita/competenze':'Competenze','crescita/obiettivi':'Obiettivi','crescita/incontri':'Incontri 1:1',
 'servizi/ticket':'Ticket','servizi/dotazioni':'Dotazioni','servizi/spazi':'Sale e scrivanie','area/crescita':'Sviluppo e formazione'
};
const conciseLabels={
 attivita:'Da fare',esecuzioni:'Processi assegnati',acquisti:'Richieste e ordini',firme:'Firme',articoli:'Procedure',assistente:'Cerca nelle procedure',
 recruiting:'Recruiting e ATS',organico:'Piano assunzioni',performance:'Cicli di valutazione',attestati:'Certificazioni',inventario:'Inventario',
 assegnazioni:'Assegnazioni di commessa',revisioni:'Revisioni salariali',configurabili:'Campi e schemi','dati-personalizzati':'Dati personalizzati',
 transazioni:'Transazioni',variabili:'Variabili paghe',redazione:'Redazione procedure',bacheca:'Bacheca',
 kudos:'Riconoscimenti',report:'Report',applicazioni:'Applicazioni e accessi',software:'Software e licenze'
};
const modulePath=id=>'moduli/'+id;
function workspace(label,icon,paths,landing=paths[0]){
 return {label,icon,paths,landing};
}
const modules=(...ids)=>ids.map(modulePath);
const workModules=(label,icon,...ids)=>workspace(label,icon,modules(...ids));
const peopleDirectory=workspace('Persone','users',['persone/directory','persone/organigramma'],'persone');
const personalReports=workModules('Report personali','growth','report');
const workQueue=workModules('Da fare','checklist','attivita','esecuzioni');
const communityWorkspace=workModules('Bacheca e procedure','book','bacheca','kudos','articoli','assistente');
const roleNavigation={
 employee:[
  ['Il mio lavoro',
   workspace('Timesheet','clock',['timesheet']),
   workspace('Presenze','check',['presenze',...modules('turni','cambi-turno','rettifiche-presenza')]),
   workspace('Spese','receipt',['expenses',...modules('revisioni-spese','carte')]),
   workspace('Assenze','calendar',['absences',...modules('saldi','variazioni-assenze')]),
   workspace('Abilitazioni commesse','briefcase',['permissions']),
   workModules('Le mie richieste di acquisto','briefcase','acquisti'),workQueue,personalReports],
  ['In azienda',
   workspace('Persone','users',[...peopleDirectory.paths,'persone/onboarding',...modules('ingressi'),'persone/community',...modules('bacheca','kudos')],'persone'),
   workspace('Documenti','file',['documenti/personali','documenti/aziendali','documenti/cedolini',...modules('firme')],'documenti'),
   workspace('Crescita','growth',['crescita/formazione','crescita/certificazioni','crescita/competenze','crescita/obiettivi','crescita/incontri',...modules('richieste-formazione','evidenze','performance','feedback','sondaggi')],'crescita'),
   workspace('Servizi','help',['servizi/ticket','servizi/dotazioni','servizi/spazi',...modules('applicazioni','articoli','assistente')],'servizi'),
   workModules('Canale riservato','file','canale')]
 ],
 manager:[
  ['Responsabilità',
   workspace('Approvazioni','checklist',['approvazioni',...modules('attivita','deleghe','esecuzioni','acquisti','firme')]),
   workModules('Il mio team','users','calendario-team','rettifiche-presenza','turni','cambi-turno','variazioni-assenze','saldi','assegnazioni'),
   workModules('Sviluppo del team','growth','performance','matrice-competenze','catalogo-competenze','evidenze','richieste-formazione','attestati','obiettivi-team','feedback','sondaggi'),
   workModules('Organico e ruoli','users','organico','posizioni','albero-professionale','regole-professionali','revisioni'),
   workModules('Report','growth','report')],
  ['In azienda',peopleDirectory,workspace('Servizi IT','help',['servizi/ticket',modulePath('applicazioni')]),communityWorkspace]
 ],
 prehire:[['',workspace('Il mio ingresso','users',['home',modulePath('ingressi')])]],
 tutor:[['Operatività',workModules('Onboarding assegnati','users','ingressi','esecuzioni','attivita')],
  ['In azienda',peopleDirectory,communityWorkspace,workModules('Sondaggi','growth','sondaggi')]],
 project:[['Operatività',workModules('Commesse e assegnazioni','briefcase','assegnazioni'),
  workspace('Sviluppo e formazione','growth',['area/crescita']),workModules('Opportunità','growth','vendite'),workQueue],
  ['In azienda',peopleDirectory,communityWorkspace]],
 recruiter:[['Selezione',workModules('Recruiting','users','recruiting','posizioni','albero-professionale','regole-professionali'),
  workModules('Piano assunzioni','users','organico'),workQueue],['In azienda',peopleDirectory,communityWorkspace]],
 hr:[['Gestione HR',
  workspace('Anagrafiche','users',[...peopleDirectory.paths,...modules('rapporto','rettifiche','struttura','posizioni','albero-professionale','regole-professionali','configurabili','dati-personalizzati')]),
  workModules('Ciclo di vita','users','ingressi','uscite','recruiting','organico'),
  workModules('Organizzazione del lavoro','calendar','calendario-team','turni','cambi-turno','rettifiche-presenza','variazioni-assenze','saldi'),
  workModules('Sviluppo','growth','performance','matrice-competenze','catalogo-competenze','evidenze','richieste-formazione','attestati','obiettivi-team','sondaggi'),
  workModules('Documenti e firme','file','firme'),
  workModules('Paghe e retribuzioni','receipt','variabili','cicli-retributivi','revisioni','incentivi','benefit'),
  workModules('Processi e attività','checklist','attivita','deleghe','esecuzioni','workflow'),workModules('Report','growth','report')],
  ['In azienda',workModules('Bacheca e procedure','book','bacheca','kudos','articoli','redazione','assistente')]],
 finance:[['Gestione economica',
  workModules('Spese e carte','receipt','revisioni-spese','carte','transazioni'),
  workModules('Paghe','file','variabili','incentivi'),workModules('Tesoreria','receipt','tesoreria'),
  workModules('Controllo di gestione','growth','costi','report','organico','assegnazioni'),
  workModules('Acquisti e vendite','briefcase','acquisti','vendite','software'),workQueue],['In azienda',peopleDirectory,communityWorkspace]],
 procurement:[['Operatività',workModules('Acquisti','briefcase','acquisti'),workQueue],['In azienda',peopleDirectory,communityWorkspace]],
 it:[['Operatività',workspace('Ticket','help',['servizi/ticket']),workModules('Inventario e dotazioni','briefcase','inventario'),
  workModules('Applicazioni e accessi','briefcase','applicazioni'),workModules('Licenze','file','software'),
  workModules('Attività IT','checklist','attivita','ingressi','uscite','esecuzioni'),workModules('Automazioni e dati','settings','workflow','import')],
  ['In azienda',peopleDirectory,workModules('Bacheca e procedure','book','bacheca','kudos','articoli','redazione','assistente'),workModules('Sondaggi','growth','sondaggi')]],
 facilities:[['Operatività',workspace('Spazi e prenotazioni','calendar',['servizi/spazi']),
  workModules('Turni e copertura','clock','turni','calendario-team'),workQueue],['In azienda',peopleDirectory,communityWorkspace]],
 director:[['Direzione',workModules('Decisioni','checklist','attivita','organico','revisioni','cicli-retributivi','tesoreria','esecuzioni'),
  workModules('Cruscotti','growth','report','costi','obiettivi-team','vendite'),workModules('Ruoli e posizioni','users','posizioni','albero-professionale','regole-professionali')],
  ['In azienda',peopleDirectory,communityWorkspace]],
 admin:[['Amministrazione',
  workModules('Accessi e audit','settings','permessi','audit','deleghe'),
  workModules('Workflow','checklist','workflow','esecuzioni','attivita'),
  workModules('Dati e integrazioni','briefcase','import','configurabili','dati-personalizzati','migrazione-campi'),
  workModules('Configurazione','settings','piattaforma','escalation')],
  ['In azienda',peopleDirectory,workModules('Bacheca e procedure','book','bacheca','kudos','articoli','redazione','assistente')]],
 casekeeper:[['',workModules('Pratiche riservate','file','canale')]]
};
const employeeProfile=workspace('Profilo e benefit','users',['profile',...modules('dati-personali','rapporto','rettifiche','benefit')]);

function routeLabel(path){
 const [base,id]=path.split('/');
 if(base==='moduli')return conciseLabels[id]||findSuiteModule(id)?.title||id;
 return nativeLabels[path]||path;
}
function canonicalMenuPath(path,actor=role){
 const [base,...rest]=path.split('/');
 if(base==='home')return actor==='employee'?'stats':actor==='casekeeper'?'moduli/canale':path;
 if(actor==='prehire'&&path==='moduli/preboarding')return 'home';
 if(actor==='project'&&(path==='moduli/sondaggi'||path.startsWith('moduli/sondaggi/')))return 'area/crescita';
 if(actor==='employee'&&path==='moduli/attestati')return 'crescita/certificazioni';
 if(base==='servizi'&&rest[0]==='procedure')return 'moduli/articoli';
 return [nativeAliases[base]||base,...rest].join('/');
}
function workspaceGroups(){
 return roleNavigation[role];
}
function availableWorkspaces(){
 const groups=workspaceGroups().flatMap(([, ...items])=>items);
 return role==='employee'?[...groups,employeeProfile]:groups;
}
function workspaceFor(path){
 const key=canonicalMenuPath(path);
 return availableWorkspaces().find(item=>[item.landing,...item.paths].some(route=>{
  const candidate=canonicalMenuPath(route);
  return key===candidate||key.startsWith(candidate+'/');
 }));
}
function workspaceTab(path,item){
 const key=canonicalMenuPath(path);
 return item.paths.find(route=>{
  const candidate=canonicalMenuPath(route);
  return key===candidate||key.startsWith(candidate+'/');
 })||item.paths[0];
}
function contextualTabs(path){
 const item=workspaceFor(path);
 if(!item||item.paths.length<2)return '';
 const active=workspaceTab(path,item);
 return '<div class="tv-hr tv-contextual-tabs"><nav class="portal-tabs tv-operational-tabs" aria-label="Viste della sezione">'+item.paths.map(route=>
  `<a href="#${route}" ${active===route?'aria-current="page"':''}>${portalEscape(routeLabel(route))}</a>`).join('')+'</nav></div>';
}

// suite/demo-december
// Additive demo edition: stable IDs, one migration, no replacement of saved user work.
const decemberDemoVersion='agic-december-2026-v1';
function seedDecemberDemo(state){
 if(state.preferences.demoEdition===decemberDemoVersion)return false;
 const at='2026-12-01T10:00:00.000Z';
 const add=(table,key,owner,status,data)=>{
  const id='agic26-'+key,rows=state.tables[table]||=[];
  if(!rows.some(row=>row.id===id))rows.push({id,owner,status,data,revision:1,history:[{text:'Scenario AGIC · dicembre 2026 · dati fittizi',actor:owner,at}]});
  return id;
 };
 const legacyPosition=ownRecords('posizioni',state).find(row=>row.id==='demo-posizione-bc');
 if(legacyPosition?.revision===1&&legacyPosition.status==='Attiva'&&legacyPosition.data.family==='Delivery ERP'&&legacyPosition.data.level==='Specialist'){legacyPosition.status='Archiviata';legacyPosition.data.archivedDate='2026-12-01';legacyPosition.revision++;legacyPosition.history.push({text:'Sostituita dal catalogo service line e livelli AGIC',actor:'hr',at});}
 const lines=[['Business Central','Finance e Operations','Consulente Business Central','BC Finance, BC Operations, UAT e configurazione ERP'],['CRM','Customer Engagement','Consulente CRM','Dynamics 365 Sales, Customer Service, Dataverse e qualità dati'],['Power BI','Data Analytics','Consulente Power BI','Modelli semantici, DAX, Power Query e sicurezza RLS'],['Low Code','Power Platform','Consulente Low Code','Power Apps, Power Automate, Dataverse e ALM']];
 const levels=['Junior','Experienced Analyst','Consultant','Team Leader','Manager','Partner','Senior Partner'];
 for(const [index,[family,fn,title,skills]] of lines.entries())for(const [rank,level] of levels.entries()){
  const position=add('posizioni','position-'+index+'-'+rank,'hr','Attiva',{title,family,function:fn,level,date:'2026-09-01',expectation:skills+'. '+['Esegue attività guidate e documenta i test.','Analizza requisiti e gestisce scenari circoscritti.','Conduce analisi e consegne in autonomia.','Coordina il team e rivede qualità e capacità.','Governa delivery, budget e sviluppo delle persone.','Definisce strategia della service line e relazione cliente.','Guida strategia, partnership e crescita aziendale.'][rank]});
  add('regole-professionali','skill-rule-'+index+'-'+rank,'hr','Pubblicata',{title:family+' · Competenze '+level,position,depth:'Livello',topic:'Competenze',value:skills+'. Livello atteso '+Math.min(5,rank+2)+' su 5.',date:'2026-09-01',path:[family,fn,title,level]});
  add('regole-professionali','work-rule-'+index+'-'+rank,'hr','Pubblicata',{title:family+' · Modalità di lavoro '+level,position,depth:'Livello',topic:'Condizioni di lavoro',value:'Collaborazione ibrida tra Milano, Roma e Bologna; pianificazione delle presenze cliente e confronto periodico con il responsabile.',date:'2026-09-01',path:[family,fn,title,level]});
  add('regole-professionali','rule-'+index+'-'+rank,'hr','Pubblicata',{title:family+' · '+level,position,depth:'Livello',topic:'Responsabilità',value:state.tables.posizioni.find(row=>row.id===position).data.expectation,date:'2026-09-01',path:[family,fn,title,level]});
 }
 for(const [i,title] of ['CEO','CTO','CFO'].entries())add('posizioni','executive-'+i,'hr','Attiva',{title,family:'Direzione',function:'Corporate governance',level:i===0?'Senior Partner':'Partner',date:'2026-09-01',expectation:['Strategia e governo aziendale.','Innovazione, architetture e sicurezza tecnologica.','Pianificazione economica e controllo finanziario.'][i]});
 for(const person of portalPeople){
  const index=lines.findIndex(line=>line[0]===person.team),rank=levels.indexOf(person.level||'Consultant');
  if(index>=0)person.positionId='agic26-position-'+index+'-'+Math.max(rank,0);
  for(const [i,skill] of person.skills.entries()){
   const expected=person.level==='Junior'?2:['Manager','Partner','Senior Partner'].includes(person.level)?5:4;
   add('catalogo-competenze','skill-'+person.id+'-'+i,'hr','Pubblicata',{title:skill,job:person.job,level:expected,date:'2026-09-01',description:'Applica '+skill+' nei progetti AGIC, documenta le decisioni e condivide evidenze verificabili con il team.'});
   add('evidenze','evidence-'+person.id+'-'+i,person.id==='francesco'?'employee':'hr','Verificata',{title:skill,person:person.id,date:'2026-11-27',evidence:'Consegna e revisione del laboratorio 2026 di '+person.team+'.',score:Math.max(2,expected-(i%2)),assessment:'Buona autonomia operativa; prossimo passo: ampliare la copertura dei casi limite.',assessmentSnapshot:{job:person.job,scale:'1–5',expected,effective:'2026-09-01',reviewed:'2026-11-30',reviewer:'manager'}});
  }
 }
 add('rettifiche-presenza','rettifica-orario','employee','Richiesta',{title:'Entrata',date:'2026-12-01',before:'09:00',after:'09:05',reason:'Allineamento alla registrazione effettiva del badge.',punchKey:'in|2026-12-01T08:00:00Z',correctedAt:'2026-12-01T08:05:00.000Z'});
 add('variazioni-assenze','ferie','employee','In approvazione',{title:'agic26-absence',change:'Spostamento',from:'2026-12-29',to:'2026-12-31',reason:'Riallineamento con la copertura di fine anno.',original:{from:'2026-12-28',to:'2026-12-30'},absenceLabel:'Ferie · 28–30 dicembre 2026'});
 add('revisioni-spese','spesa','employee','In verifica',{expense:'agic26-expense',method:'Personale',title:'Trasferta',date:'2026-12-01',amount:8500,trace:'yes',files:0,receiptHash:'8535827f25585c6fa151fd6dcfd0b5c6fcddfcee3de25e08f672a97d417f79bd',note:'Ricevuta dimostrativa da verificare prima del rimborso.'});
 add('import','import','admin','Anteprima',{rows:[{id:'AGIC-BO',type:'Sede',label:'Bologna'},{id:'AGIC-CRM',type:'Service line',label:'CRM'}],errors:[],at});
 add('rettifiche','sede','employee','Inviata',{title:'Sede di lavoro',value:'Bologna',person:'francesco',original:{location:'Roma'},date:'2026-12-15',reason:'Presidio del laboratorio Operations presso la sede di Bologna.'});
 add('deleghe','delega','manager','Verificata',{title:'Assenze',person:'bc-lead',from:'2026-12-21',to:'2026-12-31'});
 add('turni','turno-bc','manager','Pubblicato',{title:'Presidio UAT Generative Bionics · 24/1183',person:'francesco',date:'2026-12-10',from:'09:00',to:'13:00',site:'Roma'});
 add('turni','turno-bologna','manager','Pubblicato',{title:'Supporto Finance BC',person:'bc-analyst',date:'2026-12-10',from:'09:00',to:'18:00',site:'Bologna'});
 add('cambi-turno','cambio','employee','Richiesto',{title:'agic26-turno-bc',date:'2026-12-10',from:'14:00',to:'18:00',reason:'Workshop Finance cliente nella mattina.',shiftLabel:'Presidio UAT Generative Bionics · 24/1183',shiftRevision:1});
 const assignments=[['francesco','24/1183 · Implementazione BC Fase 2'],['luca','26/0921 · Progetto assistenza'],['marco','26/0940 · Evolutive SW'],['crm-consultant','26/0921 · Progetto assistenza'],['bi-consultant','24/1183 · Implementazione BC Fase 2'],['lc-consultant','26/0940 · Evolutive SW']];
 for(const [person,title] of assignments)add('assegnazioni','assignment-'+person,'project','Attiva',{title,person,scope:'Consulente',from:'2026-11-01',to:'2026-12-31'});
 const hires=[['Noemi Carli','Junior Power BI','bi-lead','2026-12-14'],['Matteo Savini','Consulente CRM','crm-lead','2026-12-21'],['Livia Mancini','Experienced Analyst Low Code','lc-lead','2026-12-15']];
 for(const [i,[name,title,tutor,date]] of hires.entries()){
  const opening=add('organico','opening-'+i,'hr','In ricerca',{title,scenario:'Base 2027',date,fte:1,cost:[3900000,5200000,4600000][i],recruitingReference:'HC-2026-0'+(i+1)});
  add('recruiting','candidate-'+i,'recruiter',['Colloqui','Offerta','Screening'][i],{title:name,vacancy:title,source:'Posizione approvata',opening,deadline:'2026-12-10'});
  add('ingressi','hire-'+i,'hr','Preboarding',{title:name,date,tutor,note:'Sede '+['Bologna','Milano','Roma'][i]+' · '+title+'. Primo incontro, postazione e formazione iniziale da verificare.'});
 }
 add('uscite','trasferimento','hr','Attivo',{title:'Trasferimento',person:'bc-analyst',date:'2026-12-21',handover:'Passaggio dei test Finance a Luca Bianchi e allineamento al team Operations di Bologna.'});
 add('firme','firma-regolamento','hr','Da inviare',{title:'Regolamento aziendale',documentId:'regulations',version:'2026',due:'2026-12-18',signer:'francesco',second:'giulia'});
 add('richieste-formazione','training','employee','In approvazione',{title:'MB-800 · Business Central Functional Consultant',date:'2026-12-11',fee:45000,motivation:'Consolidare Finance e Operations per la commessa Generative Bionics · 24/1183.'});
 for(const [i,[family]] of lines.entries()){
  add('performance','performance-'+i,'hr',i===0?'Risposta raccolta':'Aperto',{title:'Valutazione 2026 · '+family,from:'2026-12-01',due:'2026-12-22',reviewer:['giulia','crm-manager','bi-manager','lc-manager'][i],frozenReviewer:['giulia','crm-manager','bi-manager','lc-manager'][i],question:'Quali risultati hai raggiunto nel 2026 e quali competenze vuoi sviluppare nel 2027?',answer:i===0?'Ho validato 18 test Operations su 24 e completato 8 scenari Finance su 12. Voglio approfondire contabilità e integrazioni BC.':undefined});
  add('obiettivi-team','team-goal-'+i,'manager','Attivo',{title:['BC · UAT Finance e Operations senza difetti bloccanti','CRM · Qualità dati e adozione Sales','Power BI · Report Finance con RLS verificata','Low Code · Automazioni con retry e audit'][i],initial:0,target:[24,95,8,12][i],measure:[18,87,6,9][i],date:'2026-12-22'});
 }
 add('feedback','feedback-manager','manager','Inviato',{title:'UAT Finance e Operations 2026',person:'francesco',visibility:'Solo destinatario',feedback:'Buona gestione del workshop su Generative Bionics · 24/1183. Per la prossima consegna completa i casi di riconciliazione IVA e rendi espliciti i criteri di accettazione.'});
 add('feedback','feedback-colleague','employee','Inviato',{title:'Revisione modello Power BI',person:'bi-consultant',visibility:'Solo destinatario',feedback:'Il modello a stella rende più chiaro il margine per commessa. Aggiungerei un test RLS per ogni responsabile prima del rilascio.'});
 for(const [i,person] of ['luca','crm-consultant','bi-consultant','lc-consultant'].entries())add('kudos','kudos-'+i,['employee','manager','project','tutor'][i],'Pubblicato',{title:['Supporto al workshop Finance','Qualità dei test CRM','Report chiari per il cliente','Automazione approvazioni affidabile'][i],person,visibility:'Community',message:['Grazie per aver chiarito le riconciliazioni BC e condiviso i casi di test del progetto Tanks · 26/0921.','Grazie per la checklist su lead, SLA e sicurezza Dataverse: il team la riutilizzerà nei prossimi rilasci.','Il report Finance su Generative Bionics rende subito leggibili budget e scostamenti. Ottimo lavoro di squadra.','La gestione degli errori in Power Automate ha reso il flusso di approvazione più affidabile.'][i]});
 add('bacheca','community','hr','Pubblicata',{title:'Community Microsoft · Dicembre AGIC',audience:'Tutti',date:'2026-12-10',text:'Sessioni condivise tra Business Central, CRM, Power BI e Low Code. Laboratori Finance e Operations a Roma, Milano e Bologna, con collegamento Teams.'});
 add('sondaggi','clima','hr','Pubblicato',{title:'Clima AGIC · Dicembre 2026',question:'Quanto consiglieresti AGIC come luogo in cui lavorare? Considera collaborazione, crescita e organizzazione del lavoro.',due:'2026-12-22',threshold:3,scores:[9,8,9,6],answered:['manager','project','tutor','it']});
 add('sondaggi','lavoro','hr','Pubblicato',{title:'Modalità di lavoro e collaborazione',kind:'rating',question:'Da 0 a 10, quanto le modalità di lavoro facilitano la collaborazione tra le sedi di Milano, Roma e Bologna?',due:'2026-12-18',threshold:3,scores:[8,9,7],answered:['manager','tutor','it']});
 add('inventario','notebook','it','Assegnata',{title:'Notebook consulenza BC',serial:'AGIC-DEMO-NB-026',category:'Notebook',assignment:{person:'francesco',from:'2026-11-11'}});
 add('inventario','dock','it','Disponibile',{title:'Docking station Bologna',serial:'AGIC-DEMO-DK-014',category:'Accessori'});
 add('applicazioni','bc-access','employee','Attiva in demo',{title:'Business Central · Sandbox',due:'2026-12-31',motivation:'Test Finance e Operations su Generative Bionics · 24/1183.'});
 add('carte','carta','employee','Approvata',{title:'Fisica per trasferte',limit:150000,due:'2026-12-31',motivation:'Workshop cliente e incontri tra le sedi AGIC.'});
 add('transazioni','movimento','finance','Contabilizzata in demo',{title:'TRX-DEMO-20261201',card:'•••• 0427',amount:8500,date:'2026-12-01'});
 add('variabili','premio','hr','Verificata',{title:'Premio variabile',person:'luca',period:'2026-12',amount:120000,note:'Risultati dimostrativi 2026 · qualità delivery BC.'});
 add('benefit','welfare','employee','Attivo in demo',{title:'Portale welfare',date:'2026-12-01',note:'Adesione al catalogo dimostrativo AGIC.'});
 add('acquisti','ordine-notebook','manager','Ricevuta parziale',{title:'Notebook nuovi ingressi Bologna',supplier:'Dispositivi Nord · demo',quantity:3,price:125000,motivation:'Inserimenti Power BI, CRM e Low Code.',order:{id:'PO-DEMO-2026-012',ordered:3,unitPrice:125000,receipts:[{quantity:2,reference:'DDT-DEMO-012',date:'2026-12-01'}]}});
 add('vendite','opportunita','project','Proposta',{title:'Generative Bionics · evoluzione Finance BC',client:'Generative Bionics',value:3200000,date:'2026-12-01',offerSnapshot:{amount:3000000,valid:'2026-12-18',version:1}});
 add('tesoreria','pagamento','finance','Da autorizzare',{title:'Dispositivi Nord · demo',account:'Tesoreria EUR · Demo A',amount:250000,document:'FATT-DEMO-2026-012'});
 add('incentivi','piano','hr','Attivo',{title:'Delivery BC · qualità e risultati 2026',period:'2026-12',base:300000,weightA:60,weightB:40,payoutA:90,payoutB:80});
 add('cicli-retributivi','ciclo','hr','Raccolta proposte',{title:'Sviluppo professionale · chiusura 2026',period:'2026-12',deadline:'2026-12-18'});
 add('revisioni','promozione','manager','Presentata',{title:'Promozione',person:'sara',cycle:'agic26-ciclo',cycleTitle:'Sviluppo professionale · chiusura 2026',amount:300000,date:'2027-01-01',motivation:'Proposta di passaggio da Junior a Experienced Analyst per autonomia nei test BC.'});
 for(const [i,[family]] of lines.entries())for(const kind of ['Scenario pianificato','Consuntivo'])add('costi','costo-'+i+'-'+(kind==='Consuntivo'?'actual':'plan'),'finance','Riconciliato',{title:family+' · delivery dicembre',period:'2026-12',kind,source:kind==='Consuntivo'?'ERP demo':'Piano HR demo',amount:([4200000,3100000,2600000,2300000][i])+(kind==='Consuntivo'?-150000:0),reference:'AGIC-DEC26-'+i+'-'+kind,date:'2026-12-01'});
 add('report','manager-report','manager','Disponibile',{title:'Organico Business Central · Dicembre 2026',dataset:'team',period:'2026-12'});
 add('report','personal-report','employee','Disponibile',{title:'Chargeability personale · Dicembre 2026',dataset:'charge',period:'2026-12'});
 add('report','hr-report','hr','Disponibile',{title:'Piano ingressi · Dicembre 2026',dataset:'people',period:'2026-12'});
 add('report','director-report','director','Disponibile',{title:'Consuntivo service line · Dicembre 2026',dataset:'finance',period:'2026-12'});
 add('firme','firma-dotazioni','hr','In attesa',{title:'Verbale di consegna dotazioni',documentId:'equipment',version:'1.0',due:'2026-12-18',signer:'francesco',sentAt:at,signatures:[{person:'francesco',status:'In attesa'}]});
 add('report','report','finance','Disponibile',{title:'Costi e consuntivo · Dicembre 2026',dataset:'finance',period:'2026-12'});
 const tasks='hr-check | Verifica ingresso e tutor | hr |\nit-access | Predisponi notebook e accessi | it | hr-check\ntutor-meet | Incontro di benvenuto | tutor | it-access';
 add('workflow','workflow','admin','Pubblicato',{title:'Ingresso consulente AGIC',version:'2026.12',tasks,taskList:parseWorkflowTasks(tasks)});
 add('esecuzioni','run','hr','In corso',{title:'Ingresso consulente AGIC',version:'2026.12',template:'agic26-workflow',reference:'INGRESSO-NOEMI-20261214',tasks:parseWorkflowTasks(tasks),done:['hr-check']});
 add('redazione','procedura','hr','Pubblicata',{title:'Preparazione workshop e UAT cliente',version:'2026.12',date:'2026-12-01',audience:'Tutti',text:'Concorda i criteri di accettazione con il referente cliente, prepara i dati del laboratorio, registra gli esiti e condividi le azioni nel team di commessa.'});
 add('software','licenze','it','Attivo in demo',{title:'Power BI Pro · laboratorio AGIC',notice:'2026-12-10',renewal:'2027-01-10',seats:12,cost:168000,assigned:['francesco','bi-consultant','bi-lead','bi-analyst']});
 add('permessi','permesso','admin','Verificata',{title:'Verifica lettura formazione responsabile',role:'manager',resource:'attestati',scope:'Unità assegnata',action:'Lettura',end:'2026-12-31',preview:'Vista già disponibile nel contesto scelto.'});
 add('piattaforma','piattaforma','admin','Configurazione demo',{title:'AGIC Technology · Italia',service:'Portale HR',locale:'it',contact:'Amministrazione applicativa AGIC · ambiente dimostrativo'});
 add('escalation','escalation','admin','Pronta per revisione',{title:'Verifica esito callback firma',provider:'Provider firme',scope:'Caso sintetico: ritardo nella ricezione della conferma. Riferimento tecnico DEMO-SIGN-2026-12.'});
 add('configurabili','schema','admin','Pubblicato',{title:'Ore community Microsoft',key:'ore_community',type:'Numero',version:'1.0',purpose:'Rilevare il tempo dedicato alla condivisione delle competenze tra service line.'});
 for(const [i,person] of ['francesco','luca','bi-consultant'].entries())add('dati-personalizzati','custom-'+i,'hr','Registrato',{schema:'agic26-schema',version:'1.0',person,value:[6,8,4][i],at});
 add('migrazione-campi','migrazione','admin','Bozza',{schema:'agic26-schema',title:'Ore community Microsoft',newType:'Testo',version:'2.0'});
 add('struttura','struttura','hr','Bozza',{person:'bc-analyst',date:'2026-12-21',team:'Business Central',manager:'bc-lead',site:'Roma',position:'agic26-position-0-1',reason:'Affiancamento laboratorio Finance presso il team di Roma.',original:{team:'Business Central',manager:'bc-lead',location:'Bologna',positionId:'agic26-position-0-1',job:'Experienced Analyst Business Central',level:'Experienced Analyst'}});
 state.preferences.personalContacts||={};
 state.preferences.personalContacts.francesco||={phone:'+39 000 000 0026',personalEmail:'demo.persona@example.com',emergencyName:'Laura Moretti',emergencyPhone:'+39 000 000 0027',revision:1,at};
 state.preferences.learning||={};
 for(const person of portalPeople){
  const courses=person.team==='Business Central'?['bc-foundations','mb800','mb820']:person.team==='CRM'?['crm-lab']:person.team==='Power BI'?['pl300']:person.team==='Low Code'?['pl400']:['security'];
  const own=state.preferences.learning[person.id]||={};
  for(const id of courses){
   const course=portalCourses.find(c=>c.id===id),complete=id==='security'||id==='bc-foundations';
   own[id]||=[{id:'demo-dec26',version:'2026.12',due:course.due,lessons:course.lessons.slice(0,complete?course.lessons.length:1).map(l=>l[0]),attempts:complete?[{date:'2026-11-27',answer:0,passed:true}]:[],certificate:complete?{id:'AGIC-ATTESTATO-'+person.id,person:person.name,title:'Attestato interno · '+course.title,version:'2026.12',issued:'2026-11-27',expires:'2027-11-27'}:null}];
  }
 }
 state.events.push({id:'agic26-seed',module:'piattaforma',record:'agic26-piattaforma',action:'Caricamento scenari AGIC · dicembre 2026',actor:'admin',at});
 state.preferences.demoEdition=decemberDemoVersion;
 return true;
}
for(const course of portalCourses)if(!growthQuizzes[course.id])growthQuizzes[course.id]={question:'Quale attività conferma la qualità di una consegna al cliente?',answers:['Verificare requisiti, test ed esiti e documentare le evidenze','Distribuire senza test','Usare credenziali condivise'],correct:0};
function initializeDecemberDemo(){
 const state=readSuite();
 if(seedDecemberDemo(state))localStorage.setItem(suiteStorageKey,JSON.stringify(state));
 // The catalog assignment is derived, including when a stored edition was already migrated.
 const families=['Business Central','CRM','Power BI','Low Code'],levels=['Junior','Experienced Analyst','Consultant','Team Leader','Manager','Partner','Senior Partner'];
 for(const p of portalPeople){const i=families.indexOf(p.team);if(i>=0)p.positionId='agic26-position-'+i+'-'+Math.max(0,levels.indexOf(p.level||'Consultant'));}
 const personal=readPeopleStore();
 if(personal.demoEdition!==decemberDemoVersion){
  const append=(key,rows)=>{for(const row of rows)if(!personal[key].some(item=>item.id===row.id))personal[key].push(row);};
  append('meetings',[
   {id:'agic26-meeting-finance',person:'giulia',date:'2026-12-04',time:'10:00',agenda:'Obiettivi 2026: 8/12 scenari Finance e 18/24 test Operations. Concordare affiancamento MB-800 e piano di chiusura UAT.',closed:false},
   {id:'agic26-meeting-bi',person:'bi-consultant',date:'2026-11-27',time:'15:00',agenda:'Rivisto il modello Finance di Generative Bionics. Concordati KPI di margine e controlli RLS per responsabile.',closed:true}
  ]);
  append('tickets',[
   {id:'agic26-ticket-bc',title:'Accesso sandbox BC per laboratorio Finance',category:'Accessi',reference:'IT-2026-012',created:'2026-12-01T08:30:00Z',description:'Richiesta verifica autorizzazioni per test contabili Generative Bionics · 24/1183.',status:'In lavorazione',events:[{label:'Richiesta aperta',at:'2026-12-01T08:30:00Z'},{label:'Presa in carico IT',at:'2026-12-01T09:00:00Z',note:'In verifica il profilo sandbox.'}]},
   {id:'agic26-ticket-dock',title:'Monitor docking station Roma',category:'Dotazioni',reference:'IT-2026-009',created:'2026-11-26T09:00:00Z',description:'Verificata uscita video della docking station. Collegamento ripristinato dopo aggiornamento firmware.',status:'Risolto',events:[{label:'Risolto',at:'2026-11-27T11:00:00Z',note:'Verifica completata con il collega.'}]}
  ]);
  append('bookings',[{id:'agic26-booking',owner:'francesco',space:'roma-atlas',date:'2026-12-04',start:'10:00',end:'11:00',cancelled:false},{id:'agic26-booking-facilities',owner:'facilities',space:'bologna-torri',date:'2026-12-14',start:'09:00',end:'10:00',cancelled:false}]);
  if(!personal.punches.length)personal.punches.push(...[['in','08:00'],['pause','12:00'],['resume','13:00'],['out','17:00']].map(([type,time])=>({type,at:'2026-12-01T'+time+':00Z'})));
  for(const goal of portalGoals)personal.goals[goal.id]||=[{value:goal.initial,at:'2026-12-01T10:00:00Z',note:'Avanzamento verificato nel confronto di team.'}];
  personal.demoEdition=decemberDemoVersion;setPeopleState(personal);
 }
}
initializeDecemberDemo();

// suite/business-units
// A demo responsibility context, shared by lists, details, decisions and person selectors.
const businessUnits=[['Business Central','bc','giulia'],['CRM','crm','crm-manager'],['Power BI','bi','bi-manager'],['Low Code','lc','lc-manager']];
const companyLevels=['Senior Partner','Partner','Manager','Team Leader','Consultant','Experienced Analyst','Junior'];
let managerBusinessUnit=sessionStorage.getItem('timevision-manager-bu')||'Business Central';
if(!businessUnits.some(([name])=>name===managerBusinessUnit))managerBusinessUnit='Business Central';
const unitClass=name=>'tv-bu-'+(businessUnits.find(([unit])=>unit===name)?.[1]||'corporate');
const managerPerson=()=>businessUnits.find(([unit])=>unit===managerBusinessUnit)?.[2]||'giulia';
function managedPeople(date=orgAsOf()){
 const roster=orgRoster(date,orgVersions(readSuite())),ids=new Set([managerPerson()]);
 for(let pass=0;pass<roster.length;pass++)for(const p of roster)if(p.team===managerBusinessUnit&&ids.has(p.manager))ids.add(p.id);
 return roster.filter(p=>p.id!==managerPerson()&&ids.has(p.id)&&p.team===managerBusinessUnit);
}
const managesPerson=id=>managedPeople().some(person=>person.id===id);
function inferredUnit(data){
 if(data.businessUnit)return data.businessUnit;
 if(data.person)return portalPerson(data.person)?.team;
 if(data.reviewer)return portalPerson(data.reviewer)?.team;
 if(data.job)return portalPeople.find(p=>p.job===data.job)?.team;
 if(data.family)return data.family;
 const text=[data.title,data.vacancy].join(' ').toLowerCase();
 return businessUnits.find(([name])=>text.includes(name.toLowerCase()))?.[0]||null;
}
function businessUnitScope(){
 if(role!=='manager')return '';
 return `<section class="tv-business-scope ${unitClass(managerBusinessUnit)}" aria-label="Perimetro del responsabile"><label>Business unit<select data-manager-unit>${businessUnits.map(([name])=>`<option ${name===managerBusinessUnit?'selected':''}>${name}</option>`).join('')}</select></label><div><strong>${portalEscape(portalPerson(managerPerson()).name)}</strong><span>${managedPeople().length} collaboratori nel perimetro · inclusi i team dei team leader</span></div></section>`;
}
document.addEventListener('change',event=>{
 if(!event.target.matches('[data-manager-unit]'))return;
 managerBusinessUnit=event.target.value;sessionStorage.setItem('timevision-manager-bu',managerBusinessUnit);
 moduleFilters.clear();render();
});
const unitPrivateFlows=['obiettivi-team','performance','richieste-formazione','evidenze','catalogo-competenze','revisioni','organico','turni','cambi-turno','deleghe','feedback','assegnazioni','rettifiche-presenza','variazioni-assenze','rettifiche','applicazioni'];
for(const id of unitPrivateFlows){
 const module=suiteWorkflows.get(id);if(!module)continue;
 const priorSee=module.canSee,priorCreate=module.beforeCreate;
 module.canSee=(row,actor)=>{
  const base=priorSee?priorSee(row,actor):!module.own?.includes(actor)||row.owner===actor;
  if(actor==='employee'&&id==='performance'&&row.data.person&&row.data.person!=='francesco')return false;
  if(!base||actor!=='manager')return base;
  if(row.data.person&&!managesPerson(row.data.person))return false;
  return (inferredUnit(row.data)||'Business Central')===managerBusinessUnit;
 };
 module.beforeCreate=async(data,state)=>{
  if(role==='manager'){
   if(data.person&&!managesPerson(data.person))throw Error('Seleziona un collaboratore della tua business unit.');
   data.businessUnit=managerBusinessUnit;
  }
  await priorCreate?.(data,state);
 };
 module.fields=module.fields.map(item=>item.type==='person'?{...item,type:'select',options:()=>role==='manager'?managedPeople().map(p=>[p.id,p.name]):portalPeople.map(p=>[p.id,p.name])}:item);
}
const trainingRequests=suiteWorkflows.get('richieste-formazione');
trainingRequests.create=['employee','manager','hr'];
trainingRequests.fields.splice(1,0,choice('person','Collaboratore',()=>role==='employee'?[['francesco',portalPerson('francesco').name]]:role==='manager'?managedPeople().map(p=>[p.id,p.name]):portalPeople.map(p=>[p.id,p.name]),{initial:'francesco'}));
trainingRequests.display=['person','date','fee'];
const trainingBefore=trainingRequests.beforeCreate;
trainingRequests.beforeCreate=async(data,state)=>{
 if(role==='employee'&&data.person!=='francesco')throw Error('Puoi richiedere formazione soltanto per il tuo profilo.');
 await trainingBefore(data,state);
};
trainingRequests.steps.find(step=>step.to==='In approvazione').by=['employee','manager','hr'];
const trainingSee=trainingRequests.canSee;
trainingRequests.canSee=(row,actor)=>actor==='employee'?(row.data.person||'francesco')==='francesco'&&(row.owner==='employee'||row.status!=='Bozza'):trainingSee(row,actor);
const teamGoals=suiteWorkflows.get('obiettivi-team');
teamGoals.description='Obiettivi della business unit selezionata. HR e Direzione possono consultare il quadro aziendale.';
const certificateRegistry=suiteSpecial.get('attestati');
certificateRegistry.draw=()=>{
 if(role==='employee')return personalCertificates();
 const state=readSuite(),people=role==='manager'?managedPeople():portalPeople;
 const records=people.flatMap(person=>portalCourses.flatMap(course=>(state.preferences.learning?.[person.id]?.[course.id]||[]).filter(item=>item.certificate).map(item=>[
  portalEscape(person.name),portalEscape(item.certificate.title),portalDate(item.certificate.issued),portalDate(item.certificate.expires),learningState(item)
 ])));
 return specialPanel('Attestati del '+(role==='manager'?'team · '+managerBusinessUnit:'personale'),suiteTable('Registro attestati',['Persona','Corso','Rilascio','Scadenza','Stato'],records),suiteLink('richieste-formazione','Iscrizioni e rinnovi'));
};
// Versioned correction of the previously unscoped demo data.
function migrateBusinessUnits(){
 const state=readSuite();if(state.preferences.businessUnitsVersion===1)return;
 const add=(table,key,owner,status,data)=>{const id='bu26-'+key;if(!ownRecords(table,state).some(r=>r.id===id))(state.tables[table]||=[]).push({id,owner,status,data,revision:1,history:[{text:'Scenario per business unit',actor:owner,at:'2026-12-02T10:00:00Z'}]});};
 for(const id of unitPrivateFlows)for(const row of ownRecords(id,state)){
  row.data.businessUnit||=inferredUnit(row.data)||'Business Central';
  if(id==='richieste-formazione')row.data.person||='francesco';
 }
 for(const [index,[unit,,manager]] of businessUnits.entries()){
  const person=portalPeople.find(p=>p.team===unit&&p.level==='Consultant'&&p.id!=='francesco')||portalPerson('francesco');
  add('richieste-formazione','training-'+index,'employee','In approvazione',{title:portalCourses.find(c=>c.id===['mb800','crm-lab','pl300','pl400'][index]).title,person:person.id,businessUnit:unit,date:'2026-12-15',fee:35000,motivation:'Consolidare le competenze di '+unit+' e applicarle nei progetti del team.'});
  for(const row of ownRecords('performance',state).filter(r=>r.data.businessUnit===unit))row.data.person||=index===0?'francesco':person.id;
  for(const rank of companyLevels){
   const reverseIndex=6-companyLevels.indexOf(rank),id='agic26-position-'+index+'-'+reverseIndex;
   const position=ownRecords('posizioni',state).find(r=>r.id===id);
   if(position?.revision===1&&position.data.title==='Consulente '+unit){
    position.data.title=(rank==='Consultant'?'Consulente':rank)+' '+unit;
    for(const rule of ownRecords('regole-professionali',state).filter(r=>r.data.position===id&&r.revision===1))rule.data.path=professionPath(position.data);
   }
  }
 }
 for(const row of ownRecords('report',state))if(row.data.dataset==='team')row.data.businessUnit||='Business Central';
 for(const [unit,key] of businessUnits.slice(1))add('report','report-'+key,'manager','Disponibile',{title:'Organico '+unit+' · Dicembre 2026',dataset:'team',businessUnit:unit,period:'2026-12'});
 state.preferences.businessUnitsVersion=1;localStorage.setItem(suiteStorageKey,JSON.stringify(state));
}
// Partners lead the BUs; shared executive functions remain on their corporate branches.
for(const [unit,key,manager] of businessUnits.slice(1)){
 const id=key+'-partner';
 if(!portalPerson(id))portalPeople.push({id,name:({'CRM':'Alessandro Mori','Power BI':'Caterina Longhi','Low Code':'Stefano Rizzi'})[unit],job:'Partner '+unit,team:unit,location:'Milano',manager:'ceo',level:'Partner',skills:['Strategia '+unit,'Sviluppo persone'],tint:1});
 portalPerson(manager).manager=id;
}
migrateBusinessUnits();
function companyUnitLanes(roster,professional=false){
 return `<div class="tv-bu-lanes">${businessUnits.map(([unit])=>{
  const entries=roster.filter(p=>(professional?p.data.family:p.team)===unit);
  return `<details open class="tv-bu-lane ${unitClass(unit)}"><summary><h3>${unit}</h3>${icon('chevron')}</summary><div class="tv-bu-levels">${companyLevels.map(level=>{
   const members=entries.filter(p=>(professional?p.data.level:p.level)===level);
   if(!members.length)return '';
   const maxNodes=Math.max(1,...businessUnits.map(([name])=>roster.filter(p=>(professional?p.data.family:p.team)===name&&(professional?p.data.level:p.level)===level).length));
   return `<section class="tv-bu-level" style="--level-nodes:${maxNodes}"><h4>${level}</h4>${members.map(p=>professional?`<a class="tv-org-node" href="#moduli/albero-professionale/${portalEscape(p.id)}"><span class="tv-org-node-name"><strong>${portalEscape(p.data.title)}</strong><small>${portalEscape(p.data.function||unit)}</small></span></a>`:orgChartNode(p,{id:''},roster.filter(r=>r.manager===p.id).length)).join('')}</section>`;
  }).join('')}</div></details>`;
 }).join('')}</div>`;
}

// integration
// The native workspace owns navigation, browser history, preferences and the rail.
// This module supplies the routes, controls and actions for the operational areas.
const basePages={
 home:'Home',moduli:'Cerca funzioni',area:'Aree di lavoro',persone:'Persone',presenze:'Presenze',
 documenti:'Documenti',crescita:'Crescita',servizi:'Servizi',statistiche:'Ore e chargeability',
 approvazioni:'Approvazioni',account:'Profilo e impostazioni'
};
const domainNames={...suiteGroups,personale:'Attività personali',lavoro:'Gestione del lavoro',hr:'Organizzazione e personale',crescita:'Sviluppo e formazione',azienda:'Servizi aziendali'};
const sessionRole=sessionStorage.getItem('timevision-actor');
if(Object.hasOwn(suiteRoles,sessionRole))role=sessionRole;

// Previous area URLs remain aliases for bookmarks.
function domainEntries(key){
 const entries=new Map();
 for(const area of suiteAreas.filter(item=>item.group===key)){
  const primary=resolveSuiteArea(area);
  if(primary)entries.set(primary.href,{label:primary.title,description:primary.summary});
  for(const mod of [...suiteWorkflows.values(),...suiteSpecial.values()]){
   if(mod.area!==area.id||!canViewModule(mod))continue;
   const href='#moduli/'+mod.id;
   if(!entries.has(href))entries.set(href,{label:mod.title,description:mod.description||''});
  }
 }
 return entries;
}
function permits(path){
 if(path==='account'||path==='account/preferenze'||path==='account/profilo')return true;
 const [base,sub='']=path.split('/');
 if(role==='project'&&base==='area'&&sub==='crescita')return true;
 if(base==='area')return Object.hasOwn(domainNames,sub)&&domainEntries(sub).size>0;
 if(base==='moduli'&&sub)return canViewModule(findSuiteModule(sub));
 return Object.hasOwn(basePages,base)&&canOpenBase(base,sub);
}
function title(path){
 const [base,sub]=path.split('/');
 if(base==='area')return domainNames[sub];
 if(base==='moduli'&&sub)return findSuiteModule(sub)?.title;
 return basePages[base];
}
function roleHome(){
 if(role!=='manager')return workspaceHome();
 const state=readSuite();
 const requests=managerBusinessUnit==='Business Central'?TimeVision.reviewRequests().filter(row=>row.status==='In approvazione'):[];
 const modules=[...new Map(availableWorkspaces().flatMap(item=>item.paths).filter(path=>path.startsWith('moduli/'))
  .map(path=>findSuiteModule(path.split('/')[1])).filter(module=>module?.steps&&canViewModule(module)).map(module=>[module.id,module])).values()];
 const queues=modules.flatMap(module=>ownRecords(module.id,state).filter(row=>module.steps.some(action=>canAct(module,row,action))).map(row=>[module,row]));
 const isoDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value);
 const priorities=[...requests.map(row=>({title:row.type+' · Francesco Urilli',detail:row.summary,href:'approvazioni/'+row.kind+'/'+row.id,icon:'checklist',status:row.status,kind:'review'})),
  ...queues.map(([module,row])=>{const dueDate=[row.data.due,row.data.deadline,row.data.to,row.data.valid,row.data.date].find(isoDate);return {title:module.title+' · '+flowTitle(module,row),detail:dueDate?'Scadenza '+portalDate(dueDate):row.data.person?portalPerson(row.data.person)?.name||'Attività del team':'Pratica con un passaggio disponibile',href:'moduli/'+module.id+'/'+row.id,icon:module.id==='assegnazioni'?'briefcase':'growth',status:row.status,kind:'flow'};})];
 const today=TimeVision.today,limit=new Date(today+'T12:00:00');limit.setDate(limit.getDate()+30);
 const due=modules.flatMap(module=>ownRecords(module.id,state).filter(row=>canSeeRecord(module,row)).map(row=>{
  const date=[row.data.due,row.data.deadline,row.data.to,row.data.valid,...(['organico','performance','obiettivi-team','richieste-formazione','cambi-turno','rettifiche-presenza','variazioni-assenze'].includes(module.id)?[row.data.date]:[])].find(isoDate);
  return date&&date>=today&&date<=limit.toISOString().slice(0,10)?{module,row,date}:null;
 }).filter(Boolean)).sort((a,b)=>a.date.localeCompare(b.date));
 const shiftModule=findSuiteModule('turni');
 const shifts=ownRecords('turni',state).filter(row=>row.status==='Pubblicato'&&canSeeRecord(shiftModule,row)&&row.data.date>=today&&row.data.date<=limit.toISOString().slice(0,10)).sort((a,b)=>(a.data.date+a.data.from).localeCompare(b.data.date+b.data.from));
 const coverage=`<section class="panel manager-coverage"><div class="section-line"><div><span class="eyebrow">AGENDA DEL TEAM · PROSSIMI 30 GIORNI</span><h2>Presìdi programmati</h2></div><a class="text-link" href="#moduli/turni">Apri turni ${icon('arrow')}</a></div>${shifts.length?`<div class="manager-coverage-list">${shifts.slice(0,5).map(row=>`<a href="#moduli/turni/${portalEscape(row.id)}" class="manager-coverage-item"><span class="manager-date"><small>${new Intl.DateTimeFormat('it-IT',{month:'short'}).format(new Date(row.data.date+'T12:00:00'))}</small><strong>${row.data.date.slice(8,10)}</strong></span><span><strong>${portalEscape(portalPerson(row.data.person)?.name||row.data.person||'Collaboratore')}</strong><small>${portalEscape(row.data.title)} · ${portalEscape(row.data.from)}–${portalEscape(row.data.to)}${row.data.site?' · '+portalEscape(row.data.site):''}</small></span>${icon('chevron')}</a>`).join('')}</div>`:portalEmpty('Nessun presidio programmato in questo periodo.')}</section>`;
 const priorityLinks=priorities.slice(0,5).map(item=>actionRow(item.icon,item.kind==='review'?'orange':'pink',portalEscape(item.title),portalEscape(item.detail),flowBadge(item.status),item.href)).join('');
 const dueLinks=due.filter(item=>item.module.id!=='turni').slice(0,3).map(({module,row,date})=>`<a class="manager-agenda-item" href="#moduli/${module.id}/${portalEscape(row.id)}"><span class="manager-date"><small>${new Intl.DateTimeFormat('it-IT',{month:'short'}).format(new Date(date+'T12:00:00'))}</small><strong>${date.slice(8,10)}</strong></span><span><strong>${portalEscape(flowTitle(module,row))}</strong><small>${portalEscape(module.title)} · scade ${portalDate(date)}</small></span>${icon('chevron')}</a>`).join('');
 return heading('Il tuo team','Una vista sintetica delle richieste, delle attività e delle prossime scadenze.')+
  `<div class="role-dashboard manager-dashboard"><section class="role-hero"><div><span class="eyebrow">${portalEscape(managerBusinessUnit.toUpperCase())} · TEAM</span><h2>Le priorità del tuo team.</h2><p>Apri una pratica per controllarla e proseguire nel flusso.</p></div><a class="primary" href="#approvazioni">Apri le approvazioni ${icon('arrow')}</a></section>
  ${coverage}<div class="role-dashboard-grid"><section class="panel role-priorities"><div class="section-line"><div><span class="eyebrow">DA GESTIRE</span><h2>Richieste e attività in attesa</h2></div><a class="text-link" href="#approvazioni">Centro approvazioni ${icon('arrow')}</a></div><div class="rows">${priorityLinks||portalEmpty('Non ci sono pratiche da gestire in questo momento.')}</div></section>
  <div class="stack"><section class="panel"><div class="section-line"><div><span class="eyebrow">IN SCADENZA</span><h2>Prossime 30 giornate</h2></div></div>${dueLinks||portalEmpty('Nessuna scadenza imminente.')}</section><a class="quick" href="#moduli/obiettivi-team">${icon('growth')}Obiettivi del team ${icon('arrow')}</a></div></div></div>`;
}
function approvals(){
 if(section&&detail)return reviewDetail(section,detail);
 return heading('Approvazioni')+`<div class="filterbar"><button data-tv-review-filter="pending" aria-pressed="${filter!=='all'}">In attesa</button><button data-tv-review-filter="all" aria-pressed="${filter==='all'}">Tutte</button></div>`+reviewList();
}
function areaDestination(path){
 if(role!=='employee'&&['profile','profilo','settings','impostazioni'].includes(path))return path==='settings'||path==='impostazioni'?'account/preferenze':'account';
 if(role==='employee'&&path==='moduli/attestati')return 'crescita/certificazioni';
 if(staff.includes(role)&&path==='servizi/procedure')return 'moduli/articoli';
 const [base,group]=path.split('/');
 if(base!=='area'||!Object.hasOwn(domainNames,group)||role==='project'&&group==='crescita')return path;
 const destination=[...domainEntries(group).keys()].find(href=>href!=='#home'&&href!=='#moduli/notifiche');
 return destination?.slice(1)||path;
}
let operationalOrigin=null;
document.addEventListener('click',event=>{
 const link=event.target.closest('a[data-record-open]');if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 if(link.closest('.tv-operational-inspector'))return;
 const register=link.closest('.decision-register');
 if(register)operationalOrigin={actor:role,path:'moduli/attivita',target:link.getAttribute('href')};
 else operationalOrigin=null;
},true);
function detailWorkspace(list,body,listPath){
 if(operationalOrigin?.actor===role&&operationalOrigin.target==='#'+[page,section,detail].filter(Boolean).join('/')){list=suiteSpecial.get('attivita').draw();listPath=operationalOrigin.path;}

 const contents=document.createElement('template');
 contents.innerHTML=list;
 const path=[page,section,detail].filter(Boolean).join('/');
 for(const link of contents.content.querySelectorAll('a[href^="#"]')){
  if(link.getAttribute('href')==='#'+path)link.setAttribute('aria-current','page');
 }
 return `<div class="tv-operational-detail"><section class="tv-operational-list" aria-label="Elenco" data-list-path="${portalEscape(listPath)}">${contents.innerHTML}</section>
 <section class="tv-operational-inspector" role="region" tabindex="-1" aria-label="Dettaglio pratica"><header class="tv-inspector-header"><a class="outline" href="#${portalEscape(listPath)}">Chiudi dettaglio</a></header>${body}</section></div>`;
}
function peopleDetailWorkspace(){
 const draw=peoplePages[page];
 if(!draw)return '';
 const body=draw(section,detail);
 if(!detail||(page==='persone'&&section==='organigramma')||!['persone','documenti','crescita','servizi'].includes(page))return body;
 const path=page+'/'+section;
 const list=document.createElement('template');
 const inspector=document.createElement('template');
 list.innerHTML=draw(section,'');
 inspector.innerHTML=body;
 inspector.content.querySelector('.intro')?.remove();
 inspector.content.querySelector('.portal-tabs')?.remove();
 inspector.content.querySelector('.portal-back')?.remove();
 const header=list.content.querySelector('.intro')?.outerHTML||'';
 const tabs=list.content.querySelector('.portal-tabs')?.outerHTML||'';
 list.content.querySelector('.intro')?.remove();
 list.content.querySelector('.portal-tabs')?.remove();
 return header+tabs+detailWorkspace(list.innerHTML,inspector.innerHTML,path);
}
function content(path){
 [page,section='',detail='']=path.split('/');
 let body;
 if(!permits(path))body=suiteNoAccess();
 else if(role==='project'&&page==='area'&&section==='crescita'){const [,,,id]=path.split('/');body=projectGrowthWorkspace(detail,id||'');}
 else if(role==='project'&&page==='moduli'&&section==='sondaggi')body=projectGrowthWorkspace('sondaggi',detail);
 else if(page==='area')body=heading(domainNames[section])+portalEmpty('Nessuna vista disponibile per questo ruolo.');
 else if(page==='account')body=accountPage(section);
 else if(page==='home')body=roleHome();
 else if(page==='approvazioni')body=detail?heading('Approvazioni')+detailWorkspace(reviewList(),reviewDetail(section,detail),'approvazioni'):approvals();
 else if(page==='statistiche')body=chargeabilityPage();
 else body=peopleDetailWorkspace();
 if(permits(path)&&workspaceFor(path)&&['persone','documenti','crescita','servizi'].includes(page)){
  const template=document.createElement('template');template.innerHTML=body;
  template.content.querySelector('nav.portal-tabs')?.remove();body=template.innerHTML;
 }
 return '<div class="tv-hr" id="main" data-workspace-route="'+portalEscape(path)+'">'+businessUnitScope()+(permits(path)?contextualTabs(path):'')+(body||suiteNoAccess())+'</div>';
}
function render(){
 const host=document.querySelector('#main.tv-hr');
 if(!host)return;
 host.outerHTML=content(host.dataset.workspaceRoute);
 hydrate();
}
function homeTasks(){
 const docs=portalDocuments.filter(doc=>doc.action&&!receiptAt(doc));
 return '<section class="tv-home-tasks"><h2>Attività in azienda</h2>'+
 docs.slice(0,2).map(doc=>`<a href="#documenti/${doc.tab}/${doc.id}">${portalEscape(doc.title)}${icon('chevron')}</a>`).join('')+
 '<a href="#moduli/attivita">Tutte le attività'+icon('chevron')+'</a></section>';
}
function sidebar(current,avatar){
 const currentWorkspace=workspaceFor(current);
 const lists=[];
 function link(path,label,mark,active=false){
  return `<a href="#${path}" title="${portalEscape(label)}" ${active?'aria-current="page" class="selected"':''}>${icon(mark)}<span>${portalEscape(label)}</span></a>`;
 }
 const home=role==='employee'?'stats':role==='casekeeper'?'moduli/canale':'home';
 if(staff.includes(role))lists.push(link(home,'Home','home',current===home));
 for(const [label,...items] of workspaceGroups()){
  const links=items.map(item=>link(item.landing,item.label,item.icon,item===currentWorkspace)).join('');
  lists.push(label?'<div class="tv-rail-group"><p>'+portalEscape(label)+'</p>'+links+'</div>':links);
 }
 if(staff.includes(role))lists.push(link('moduli','Cerca funzioni','search',current==='moduli'));
 const bottom=role==='employee'?link('settings','Impostazioni','settings',current==='settings'):'';
 const accountLabel=role==='prehire'?'Adele Costa':role==='casekeeper'?'Gestore canale':'Francesco Urilli';
 const identityAvatar=role==='employee'?avatar:'<span class="avatar" aria-hidden="true">'+portalInitials(accountLabel)+'</span>';
 const active=current.startsWith('account')||currentWorkspace===employeeProfile;
 const account=`${identityAvatar}<span class="tv-account-copy"><strong>${portalEscape(accountLabel)}</strong><small>${suiteRoles[role]}</small></span>`;
 const identity=`<a class="web-account${active?' selected':''}" href="#${role==='employee'?'profile':'account'}" aria-label="Profilo e impostazioni"${active?' aria-current="page"':''}>${account}</a>`;
 return `<aside class="web-sidebar" id="tv-navigation"><a class="web-brand" href="#${home}"><img src="logo.png" alt=""><strong>TimeVision</strong></a><nav aria-label="Navigazione principale">${lists.join('')}</nav>
 <div class="web-sidebar-bottom">${bottom}${identity}</div></aside><button class="tv-menu-dismiss" tabindex="-1" aria-label="Chiudi navigazione"></button>`;
}
paths.search='M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-1.5 4.5 6 6';
function controls(){
 return `<label class="tv-role"><span>Vista</span><select id="role" aria-label="Vista di lavoro">${Object.entries(suiteRoles).map(([id,label])=>`<option value="${id}" ${role===id?'selected':''}>${label}</option>`).join('')}</select></label>`+
 (staff.includes(role)?`<a class="icon-btn tv-bell" aria-label="Notifiche" href="#moduli/notifiche">${icon('bell')}</a>`:'');
}
function accountPage(tab){
 const settings=TimeVision.snapshot().settings;
 const active=tab==='preferenze'?'preferenze':'profilo';
 const tabs=portalTabs('account',[['profilo','Profilo'],['preferenze','Preferenze']],active);
 if(active==='profilo')return heading('Profilo e impostazioni')+tabs+specialPanel('Il tuo profilo',
  '<dl class="portal-fields"><div><dt>Vista di lavoro</dt><dd>'+portalEscape(suiteRoles[role])+'</dd></div><div><dt>Organizzazione</dt><dd>AGIC</dd></div></dl><p class="portal-muted">Profilo dimostrativo della vista selezionata.</p>');
 const select=(label,id,items,value)=>'<label>'+label+'<select data-account-setting="'+id+'">'+items.map(([id,text])=>'<option value="'+id+'" '+(String(id)===String(value)?'selected':'')+'>'+text+'</option>').join('')+'</select></label>';
 return heading('Profilo e impostazioni')+tabs+specialPanel('Preferenze del portale',
  '<div class="portal-form-fields">'+
  select('Aspetto','appearance',[['system','Automatico (sistema)'],['light','Chiaro'],['dark','Scuro']],settings.appearance||'system')+
  select('Lingua','language',[['it','Italiano'],['en','English'],['de','Deutsch']],settings.language||'it')+
  select('Dimensione testo','textSize',[['standard','Standard'],['large','Grande'],['larger','Molto grande']],settings.textSize||'standard')+
  '<p class="portal-muted">Le preferenze si applicano a questo browser.</p></div>');
}
document.addEventListener('change',event=>{
 const key=event.target.dataset.accountSetting;
 if(!['appearance','language','textSize'].includes(key))return;
 const value=event.target.value;
 const allowed=key==='appearance'?['system','light','dark']:key==='textSize'?['standard','large','larger']:['it','en','de'];
 if(!allowed.includes(value))return;
 const next=TimeVisionWorkspace.read();
 const updated=structuredClone(next);
 updated.settings[key]=value;
 try{TimeVisionWorkspace.save(updated);window.dispatchEvent(new Event('timevision:preferences'));render();}
 catch(error){event.target.value=next.settings[key]||'';peopleAnnounce(error.message);}
});
function nativeAllowed(base){return role==='employee'||base==='home';}
function changeActor(value){if(Object.hasOwn(suiteRoles,value)){role=value;filter='pending';sessionStorage.setItem('timevision-actor',role);}}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-tv-review-filter]');
 if(button){filter=button.dataset.tvReviewFilter;render();}
});
filter='pending';
// The two dialogs live outside the content replaced by the router.
hydrate();
window.TimeVisionHR={content,sidebar,controls,homeTasks,actor:()=>role,changeActor,nativeAllowed,permits,title,areaDestination,contextualTabs,handles:key=>Object.hasOwn(basePages,key)};

const decisionMain=document.querySelector('#app');
if(decisionMain)new MutationObserver(changes=>{if(changes.some(change=>[...change.addedNodes].some(node=>node.nodeType===1&&(node.matches?.('.decision-register')||node.querySelector?.('.decision-register')))))updateDecisionTable();}).observe(decisionMain,{childList:true,subtree:true});

let lastOperationalDetail='';
new MutationObserver(()=>{
 const inspector=document.querySelector('.tv-operational-inspector');
 if(inspector&&lastOperationalDetail!==location.hash){lastOperationalDetail=location.hash;inspector.focus({preventScroll:true});}
 if(!inspector&&lastOperationalDetail){const target=[...document.querySelectorAll('a[href]')].find(a=>a.getAttribute('href')===lastOperationalDetail);(target?.closest('.tv-record-row')||target)?.focus({preventScroll:true});lastOperationalDetail='';}
}).observe(document.querySelector('#app'),{childList:true,subtree:true});
document.addEventListener('keydown',event=>{if(event.key!=='Escape'||document.querySelector('dialog[open],[popover]:popover-open,.picker-overlay,.entry-overlay'))return;const close=document.querySelector('.tv-inspector-header a');if(close){event.preventDefault();close.click();}});

})();
