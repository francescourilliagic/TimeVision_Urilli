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
