// The native workspace owns navigation, browser history, preferences and the rail.
// This module supplies the routes, controls and actions for the operational areas.
const basePages={
 home:'Home',moduli:'Cerca funzioni',area:'Aree di lavoro',persone:'Persone',presenze:'Presenze',
 documenti:'Documenti',crescita:'Crescita',servizi:'Servizi',statistiche:'Ore e chargeability',
 approvazioni:'Approvazioni'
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
  portalEmpty('Tutte le richieste del team sono state gestite.'));
}
function approvals(){
 if(section&&detail)return reviewDetail(section,detail);
 return heading('Approvazioni')+`<div class="filterbar"><button data-tv-review-filter="pending" aria-pressed="${filter!=='all'}">In attesa</button><button data-tv-review-filter="all" aria-pressed="${filter==='all'}">Tutte</button></div>`+reviewList();
}
function areaDestination(path){
 if(role==='employee'&&path==='moduli/attestati')return 'crescita/certificazioni';
 if(staff.includes(role)&&path==='servizi/procedure')return 'moduli/articoli';
 const [base,group]=path.split('/');
 if(base!=='area'||!Object.hasOwn(domainNames,group)||role==='project'&&group==='crescita')return path;
 const destination=[...domainEntries(group).keys()].find(href=>href!=='#home'&&href!=='#moduli/notifiche');
 return destination?.slice(1)||path;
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
 if(permits(path)&&workspaceFor(path)&&['persone','documenti','crescita','servizi'].includes(page)){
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
 const accountLabel=role==='employee'?'Francesco Urilli':suiteRoles[role];
 const account=`${avatar}<span><strong>${accountLabel}</strong><small>AGIC Technology</small></span>`;
 const identity=role==='employee'?`<a class="web-account${currentWorkspace===employeeProfile?' selected':''}" href="#profile"${currentWorkspace===employeeProfile?' aria-current="page"':''}>${account}</a>`:
  '<div class="web-account">'+account+'</div>';
 return `<aside class="web-sidebar" id="tv-navigation"><a class="web-brand" href="#${home}"><img src="logo.png" alt=""><strong>TimeVision</strong></a><nav aria-label="Navigazione principale">${lists.join('')}</nav>
 <div class="web-sidebar-bottom">${bottom}${identity}</div></aside><button class="tv-menu-dismiss" tabindex="-1" aria-label="Chiudi navigazione"></button>`;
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
