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
