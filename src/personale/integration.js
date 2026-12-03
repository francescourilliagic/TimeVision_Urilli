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
