// The native workspace owns navigation, browser history, preferences and the rail.
// This module supplies the routes, controls and actions for the operational areas.
const basePages={
 home:'Home',moduli:'Cerca funzioni',area:'Aree di lavoro',persone:'Persone',presenze:'Presenze',
 documenti:'Documenti',crescita:'Crescita',servizi:'Servizi',statistiche:'Ore e chargeability',
 approvazioni:'Approvazioni'
};
const domainIcons={personale:'checklist',lavoro:'clock',hr:'users',crescita:'growth',azienda:'calendar',finance:'receipt',it:'briefcase',analisi:'growth',admin:'settings',riservato:'file'};
const domainNames={...suiteGroups,personale:'Attività personali',lavoro:'Gestione del lavoro',hr:'Organizzazione e personale',crescita:'Sviluppo e formazione',azienda:'Servizi aziendali'};
const nativeNames={stats:'Home',timesheet:'Timesheet',expenses:'Spese',absences:'Assenze',permissions:'Abilitazioni commesse',profile:'Profilo',settings:'Impostazioni',support:'Guida e assistenza'};
const nativeAliases={home:'stats',spese:'expenses',assenze:'absences',commesse:'permissions',profilo:'profile',impostazioni:'settings',supporto:'support'};
let workspaceGroup='';
const sessionRole=sessionStorage.getItem('timevision-actor');
if(Object.hasOwn(suiteRoles,sessionRole))role=sessionRole;

const personalWorkspaceTabs={
 presenze:[['presenze','Presenze'],['moduli/turni','Turni'],['moduli/cambi-turno','Cambi turno'],['moduli/rettifiche-presenza','Rettifiche']],
 absences:[['absences','Richieste'],['moduli/saldi','Saldi e movimenti'],['moduli/variazioni-assenze','Variazioni']],
 expenses:[['expenses','Note spese'],['moduli/revisioni-spese','Revisioni e rimborsi'],['moduli/carte','Carte aziendali']],
 permissions:[['permissions','Abilitazioni commesse'],['moduli/assegnazioni','Assegnazioni']],
 profile:[['profile','Profilo'],['moduli/dati-personali','Dati personali'],['moduli/rapporto','Rapporto di lavoro'],['moduli/rettifiche','Rettifiche']],
 persone:[['persone/directory','Directory'],['persone/organigramma','Organigramma'],['persone/onboarding','Onboarding'],['persone/community','Community'],['moduli/kudos','Riconoscimenti']],
 documenti:[['documenti/personali','Personali'],['documenti/aziendali','Aziendali'],['documenti/cedolini','Cedolini'],['moduli/firme','Firme']],
 crescita:[['crescita/formazione','Formazione'],['crescita/certificazioni','Certificazioni'],['crescita/competenze','Competenze'],['crescita/obiettivi','Obiettivi'],['crescita/incontri','Incontri 1:1'],['moduli/sondaggi','Sondaggi']],
 servizi:[['servizi/ticket','Assistenza'],['servizi/dotazioni','Dotazioni'],['servizi/spazi','Sale e scrivanie'],['servizi/procedure','Procedure'],['moduli/applicazioni','Applicazioni']]
};
function employeeOwner(path){
 const [base,...rest]=path.split('/');
 const key=[nativeAliases[base]||base,...rest].join('/');
 if(['timesheet','stats','settings','support','moduli/notifiche'].includes(key))return key;
 return Object.entries(personalWorkspaceTabs).find(([root,tabs])=>key===root||tabs.some(([url])=>key===url||key.startsWith(url+'/')))?.[0];
}
function employeeTabs(path){
 if(role!=='employee')return '';
 const root=employeeOwner(path),tabs=personalWorkspaceTabs[root];
 if(!tabs)return '';
 const active=tabs.find(([href])=>path===href||path.startsWith(href+'/'))?.[0]||tabs[0][0];
 const available=tabs.filter(([href])=>!href.startsWith('moduli/')||canViewModule(findSuiteModule(href.split('/')[1])));
 if(available.length<2)return '';
 return '<div class="tv-hr tv-contextual-tabs"><nav class="portal-tabs tv-operational-tabs" aria-label="Viste della sezione">'+available.map(([href,label])=>`<a href="#${href}" ${active===href?'aria-current="page"':''}>${label}</a>`).join('')+'</nav></div>';
}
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
 if(role==='employee')for(const href of entries.keys())if(employeeOwner(href.slice(1)))entries.delete(href);
 return entries;
}
function permits(path){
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
 const requests=TimeVision.reviewRequests().filter(row=>row.status==='In approvazione');
 return heading('Il mio team')+specialPanel('Richieste in attesa',requests.length?
  portalRows(requests.map(row=>actionRow('checklist','',portalEscape(row.type),portalEscape(row.summary),flowBadge(row.status),'approvazioni/'+row.kind+'/'+row.id))):
  portalEmpty('Tutte le richieste del team sono state gestite.'))+
  specialPanel('Attività del team',suiteList([suiteLink('attivita','Da fare e decisioni'),suiteLink('calendario-team','Disponibilità del team'),suiteLink('feedback','Feedback e colloqui')]));
}
function approvals(){
 if(section&&detail)return reviewDetail(section,detail);
 return heading('Approvazioni')+`<div class="filterbar"><button data-tv-review-filter="pending" aria-pressed="${filter!=='all'}">In attesa</button><button data-tv-review-filter="all" aria-pressed="${filter==='all'}">Tutte</button></div>`+reviewList();
}
function areaDestination(path){
 const [base,group]=path.split('/');
 if(base==='area'&&Object.hasOwn(domainNames,group)&&!(role==='project'&&group==='crescita')){
  if(role==='employee'&&group==='lavoro'&&!domainEntries(group).size)return 'timesheet';
  workspaceGroup=group;
  return domainEntries(group).keys().next().value?.slice(1)||path;
 }
 if(workspaceGroup&&!domainTabKey(path,workspaceGroup))workspaceGroup='';
 return path;
}
function domainTabKey(path,group){
 const normalized=value=>{const [key,...rest]=value.split('/');return [nativeAliases[key]||key,...rest].join('/');};
 return [...domainEntries(group).keys()].filter(href=>{
  const key=normalized(href.slice(1)),current=normalized(path);
  return current===key||current.startsWith(key+'/');
 }).sort((a,b)=>b.length-a.length)[0];
}
function contextualTabs(path){
 if(role==='employee')return employeeTabs(path);
 return workspaceGroup&&domainTabKey(path,workspaceGroup)&&!path.startsWith('moduli/')?
  '<div class="tv-hr tv-contextual-tabs">'+operationalTabs(path,workspaceGroup)+'</div>':'';
}
function operationalTabs(path,group){
 const choices=[...domainEntries(group)];
 const selected=domainTabKey(path,group);
 if(choices.length<2)return '';
 return `<nav class="portal-tabs tv-operational-tabs" aria-label="${portalEscape(domainNames[group])}">${choices.map(([href,{label}])=>{
  const active=href===selected;
  return `<a href="${href}" ${active?'aria-current="page"':''}>${portalEscape(label)}</a>`;
 }).join('')}</nav>`;
}
function detailWorkspace(list,body,listPath){
 const contents=document.createElement('template');
 contents.innerHTML=list;
 const path=[page,section,detail].filter(Boolean).join('/');
 for(const link of contents.content.querySelectorAll('a[href^="#"]')){
  if(link.getAttribute('href')==='#'+path)link.setAttribute('aria-current','page');
 }
 return `<div class="tv-operational-detail"><section class="tv-operational-list" aria-label="Elenco" data-list-path="${portalEscape(listPath)}">${contents.innerHTML}</section>
 <section class="tv-operational-inspector" aria-label="Dettaglio"><header class="tv-inspector-header"><a class="outline" href="#${portalEscape(listPath)}">Chiudi dettaglio</a></header>${body}</section></div>`;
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
 else if(page==='home')body=roleHome();
 else if(page==='approvazioni')body=detail?heading('Approvazioni')+detailWorkspace(reviewList(),reviewDetail(section,detail),'approvazioni'):approvals();
 else if(page==='statistiche')body=chargeabilityPage();
 else body=peopleDetailWorkspace();
 if(role==='employee'&&permits(path)&&employeeOwner(path)&&['persone','documenti','crescita','servizi'].includes(page)){
  const template=document.createElement('template');template.innerHTML=body;
  template.content.querySelector('nav.portal-tabs')?.remove();body=template.innerHTML;
 }
 return '<div class="tv-hr" id="main" data-workspace-route="'+portalEscape(path)+'">'+(permits(path)?contextualTabs(path):'')+(body||suiteNoAccess())+'</div>';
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
 const base=role==='employee'?(employeeOwner(current)||current.split('/')[0]):current.split('/')[0];
 const lists=[];
 function link(path,label,mark,active=false){
  return `<a href="#${path}" title="${portalEscape(label)}" ${active?'aria-current="page" class="selected"':''}>${icon(mark)}<span>${portalEscape(label)}</span></a>`;
 }
 function sectionLinks(label,items){
  if(items.length)lists.push('<div class="tv-rail-group"><p>'+label+'</p>'+items.join('')+'</div>');
 }
 const home=role==='employee'?'stats':'home';
 lists.push(link(home,'Home','home',current===home));
 if(role==='employee'){
  sectionLinks('Il mio lavoro',[['timesheet','Timesheet','clock'],['presenze','Presenze','check'],['expenses','Spese','receipt'],['absences','Assenze','calendar'],['permissions','Abilitazioni commesse','briefcase']].map(([r,l,i])=>link(r,l,i,r===base)));
  sectionLinks('In azienda',[['persone','Persone','users'],['documenti','Documenti','file'],['crescita','Crescita','growth'],['servizi','Servizi','help']].map(([r,l,i])=>link(r,l,i,r===base)));
 }else{
  if(role==='manager')lists.push(link('approvazioni','Approvazioni','checklist',base==='approvazioni'));
  if(role==='project')lists.push(link('area/crescita','Sviluppo e formazione','growth',current.startsWith('area/crescita')||current.startsWith('moduli/sondaggi')));
  sectionLinks('Il mio lavoro',[...(workspaceModules[role]||[]).map(id=>findSuiteModule(id)).filter(m=>canViewModule(m)).map(m=>link('moduli/'+m.id,m.title,domainIcons[suiteAreas.find(a=>a.id===m.area)?.group],current.split('/').slice(0,2).join('/')==='moduli/'+m.id)),
   ...(role==='it'?[link('servizi/ticket','Assistenza interna','help',base==='servizi')]:[])]);
 }
 const domains=Object.keys(domainNames).filter(k=>domainEntries(k).size);
 const isDomain=base==='area'||!!workspaceGroup;
 lists.push(`<details class="tv-domains" ${isDomain?'open':''}><summary>${icon('book')}<span>Aree di lavoro</span>${icon('chevron')}</summary>${domains.map(k=>link('area/'+k,domainNames[k],domainIcons[k],current==='area/'+k||workspaceGroup===k)).join('')}</details>`);
 lists.push(link('moduli','Cerca funzioni','search',current==='moduli'));
 const bottom=role==='employee'?link('settings','Impostazioni','settings',current==='settings'):'';
 return `<aside class="web-sidebar" id="tv-navigation"><a class="web-brand" href="#${home}"><img src="logo.png" alt=""><strong>TimeVision</strong></a><nav aria-label="Navigazione principale">${lists.join('')}</nav>
 <div class="web-sidebar-bottom">${bottom}<a class="web-account" href="#${role==='employee'?'profile':'home'}">${avatar}<span><strong>${role==='employee'?'Francesco Urilli':suiteRoles[role]}</strong><small>AGIC Technology</small></span></a></div></aside><button class="tv-menu-dismiss" tabindex="-1" aria-label="Chiudi navigazione"></button>`;
}
paths.search='M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-1.5 4.5 6 6';
function controls(){
 return `<label class="tv-role"><span>Vista</span><select id="role" aria-label="Vista di lavoro">${Object.entries(suiteRoles).map(([id,label])=>`<option value="${id}" ${role===id?'selected':''}>${label}</option>`).join('')}</select></label>`+
 (staff.includes(role)?`<a class="icon-btn tv-bell" aria-label="Notifiche" href="#moduli/notifiche">${icon('bell')}</a>`:'');
}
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
