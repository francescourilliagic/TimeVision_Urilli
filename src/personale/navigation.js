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
