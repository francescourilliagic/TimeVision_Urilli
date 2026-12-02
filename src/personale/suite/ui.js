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
const relatedPageAreas={
 profilo:['02'],presenze:['05','06'],assenze:['08','09'],commesse:['10'],spese:['11','12'],
 approvazioni:['04'],persone:['03','13','24','25'],documenti:['16','31'],crescita:['18','19','20','21','22','23'],
 servizi:['26','27','28','29','30','45'],statistiche:['36']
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
function relatedLinks(areaIds,skip){
 const selected=suiteAreas.filter(area=>areaIds.includes(area.id));
 const links=new Map();
 for(const area of selected){
  const resolved=resolveSuiteArea(area);
  if(resolved&&resolved.href!==skip)links.set(resolved.href,resolved.title);
  for(const [id,title] of activeAreaLinks(area.id)){
   const url='#moduli/'+id;
   if(url!==skip)links.set(url,title);
  }
 }
 return [...links].map(([url,label])=>`<a class="outline" href="${url}">${portalEscape(label)}</a>`).join('');
}
function suitePageLinks(active,sub){
 const areas=relatedPageAreas[active];
 if(!areas)return '';
 if(active==='persone'&&sub==='onboarding')return '';
 const direct='#'+active+(sub?'/'+sub:'');
 const links=relatedLinks(areas,direct);
 return links?`<nav class="suite-shortcuts" aria-label="Funzioni collegate">${links}</nav>`:'';
}
function suiteCatalog(){
 const areas=suiteAreas.map(resolveSuiteArea).filter(Boolean);
 const priority={hr:['hr','crescita'],recruiter:['hr'],finance:['finance','analisi'],procurement:['finance'],it:['it','admin'],
  admin:['admin'],director:['analisi','finance'],facilities:['azienda','lavoro'],project:['lavoro','finance'],tutor:['hr'],
  manager:['lavoro','personale'],casekeeper:['riservato'],prehire:['hr']}[role]||[];
 const groups=[...new Set([...priority,...Object.keys(suiteGroups)])];
 return `${heading('Cerca funzioni','Funzioni disponibili per la vista '+suiteRoles[role]+'.')}
 <div class="suite-searchbar"><label>Cerca un modulo <input id="suite-area-search" type="search" placeholder="Per esempio onboarding"></label></div>
 <div class="suite-catalog">${groups.map(key=>{
  const title=suiteGroups[key],entries=areas.filter(item=>item.group===key);
  return entries.length?`<section class="panel suite-area-group"><h2>${title}</h2><div class="suite-areas">${catalogCards(entries)}</div></section>`:'';
 }).join('')}</div><p class="portal-empty" id="suite-catalog-empty" hidden>Nessun modulo corrisponde alla ricerca.</p>`;
}
document.addEventListener('input',event=>{
 if(event.target.id==='suite-area-search'){
  const words=terms(event.target.value);
  let shown=0;
  for(const group of document.querySelectorAll('.suite-area-group')){
   let count=0;
   for(const link of group.querySelectorAll('.suite-area')){
    const value=terms(link.dataset.suiteMatch).join(' ');
    link.hidden=!words.every(word=>value.includes(word));
    if(!link.hidden)count++;
   }
   group.hidden=count===0;shown+=count;
  }
  document.querySelector('#suite-catalog-empty').hidden=shown>0;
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
 const showCard=row=>`<article ${visible(row)?'':'hidden'} data-suite-row="${portalEscape(searchable(row))}" data-suite-status="${portalEscape(row.status)}">${recordLink(module.id,row,flowTitle(module,row))}<small>${portalEscape((module.display||[]).filter(name=>name!=='title').map(name=>{const item=flowFields(module).find(field=>field.id===name);return item?formatValue(row.data[name],item):'—';}).join(' · '))}</small></article>`;
 const headers=(module.display||[]).filter(name=>name!=='title');
 const fieldList=headers.map(name=>flowFields(module).find(item=>item.id===name)||{id:name,label:name});
 const tools=records.length?`<div class="portal-filters suite-list-filters"><label>Cerca<input id="suite-list-search" type="search" placeholder="Cerca nei risultati" value="${portalEscape(saved.text)}"></label><label>Stato<select id="suite-list-status"><option value="">Tutti</option>${status.map(item=>`<option ${saved.status===item?'selected':''}>${portalEscape(item)}</option>`).join('')}</select></label></div>`:'';
 let contents='';
 if(module.layout==='pipeline'&&records.length){
  const stages=[...new Set([module.start,...module.steps.map(item=>item.to),...status])];
  contents=`<div class="suite-pipeline" tabindex="0" aria-label="Pipeline">${stages.map(stage=>`<section><h3>${portalEscape(stage)}</h3>${records.filter(row=>row.status===stage).map(showCard).join('')}</section>`).join('')}</div>`;
 }else{
  contents=records.length?`<div class="table-wrap" tabindex="0" aria-label="${portalEscape(module.title)}"><table><thead><tr><th scope="col">${portalEscape(module.item)}</th>
  ${fieldList.map(item=>`<th scope="col">${portalEscape(item.label)}</th>`).join('')}<th scope="col">Stato</th></tr></thead><tbody>
  ${records.map(row=>`<tr ${visible(row)?'':'hidden'} data-suite-row="${portalEscape(searchable(row))}" data-suite-status="${portalEscape(row.status)}"><th scope="row">${recordLink(module.id,row,flowTitle(module,row))}</th>
  ${fieldList.map(item=>`<td>${portalEscape(formatValue(row.data[item.id],item))}</td>`).join('')}<td>${flowBadge(row.status)}</td></tr>`).join('')}</tbody></table></div>`:portalEmpty('Nessuna pratica registrata.');
 }
 return (module.summary?.(records)||'')+specialPanel(module.layout==='pipeline'?'Pipeline':module.title,tools+contents+`<p class="portal-empty" id="suite-list-empty" ${records.length&&!records.some(visible)?'':'hidden'}>Nessuna pratica corrisponde ai filtri.</p>`,create);
}
function suitePage(id,rowId){
 if(!id)return suiteCatalog();
 const module=findSuiteModule(id);
 if(!canViewModule(module))return suiteNoAccess();
 const detailRoute=rowId?portalBack('moduli/'+id,'Torna a '+module.title.toLowerCase()):portalBack('area/'+suiteAreas.find(a=>a.id===module.area).group,domainNames[suiteAreas.find(a=>a.id===module.area).group]);
 const related=relatedLinks([module.area],'#moduli/'+id);
 let body;
 if(suiteWorkflows.has(id)){
  const records=ownRecords(id).filter(row=>canSeeRecord(module,row));
  if(rowId){
   const current=records.find(row=>row.id===rowId);
   const siblings=records.map(row=>`<a href="#moduli/${id}/${portalEscape(row.id)}" ${row.id===rowId?'aria-current="page"':''}><strong>${portalEscape(flowTitle(module,row))}</strong>${flowBadge(row.status)}</a>`).join('');
   body=current?`<div class="tv-register-detail"><aside class="tv-register-index"><h2>${portalEscape(module.title)}</h2>${siblings}</aside>${flowDetail(module,current)}</div>`:suiteNoAccess();
  }else body=flowList(module,records);
 }else body=module.draw(rowId);
 return `${heading(module.title,module.description||'Contesto '+suiteRoles[role]+' · Dati demo')}
  ${detailRoute}<div class="suite-content">${body}${related?`<nav class="suite-shortcuts" aria-label="Funzioni collegate">${related}</nav>`:''}</div>`;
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
  openSuiteDialog('Crea '+module.item,module.fields.map(item=>inputMarkup(item)).join(''),'Salva pratica',form=>createFlowRecord(module,form));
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
const workspaceModules={
 hr:['ingressi','uscite','organico','performance','cicli-retributivi'],finance:['revisioni-spese','costi','transazioni','tesoreria','variabili'],
 it:['inventario','applicazioni','software','uscite'],admin:['permessi','import','workflow','audit','piattaforma'],
 recruiter:['recruiting','organico','posizioni'],procurement:['acquisti'],director:['organico','revisioni','costi','tesoreria'],
 project:['assegnazioni','vendite'],facilities:['turni','calendario-team'],tutor:['ingressi','esecuzioni']
};
function workspaceHome(){
 if(role==='prehire')return `${heading('Benvenuto in AGIC','Contesto preassunto · dati dimostrativi')}${suiteSpecial.get('preboarding').draw()}`;
 if(role==='casekeeper')return `${heading('Canale dedicato','Contesto gestore · simulazione')}${suiteSpecial.get('canale').draw()}`;
 const state=readSuite(),modules=(workspaceModules[role]||[]).map(findSuiteModule).filter(module=>canViewModule(module));
 const titles={hr:'Gestione persone',finance:'Gestione economica',it:'Servizi IT',admin:'Amministrazione della piattaforma',
  recruiter:'Selezione e posizioni',procurement:'Acquisti',director:'Controllo e decisioni',project:'Commesse e opportunità',facilities:'Sedi e copertura',tutor:'Percorsi assegnati'};
 const queues=modules.flatMap(module=>module.steps?ownRecords(module.id,state)
  .filter(row=>module.steps.some(action=>canAct(module,row,action))).map(row=>[module,row]):[]);
 return `${heading(titles[role]||suiteRoles[role],'Contesto '+suiteRoles[role]+' · Dati dimostrativi')}
 <div class="suite-content suite-home">${specialPanel('Azioni disponibili',suiteMetrics([['Pratiche su cui puoi agire',queues.length]])+
  suiteList(queues.slice(0,8).map(([module,row])=>recordLink(module.id,row,module.title+' · '+flowTitle(module,row)))))}
 ${specialPanel('Strumenti del contesto',suiteList([...modules.map(module=>suiteLink(module.id,module.title)),...(role==='it'?['<a class="text-link" href="#servizi/ticket">Assistenza interna →</a>']:[])]))}</div>`;
}
peoplePages.moduli=suitePage;
