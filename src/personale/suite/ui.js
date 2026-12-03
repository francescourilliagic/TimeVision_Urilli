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
 const value=openOpportunities.reduce((total,row)=>total+Number(row.data.value||0),0);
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
 <div class="role-metrics"><a href="#moduli/assegnazioni"><span>Assegnazioni attive</span><strong>${activeAssignments.length}</strong><small>Persone e commesse assegnate</small></a><a href="#moduli/vendite"><span>Opportunità da far avanzare</span><strong>${actionable.filter(([module])=>module.id==='vendite').length}</strong><small>Con passaggio disponibile</small></a><a href="#moduli/vendite"><span>Opportunità aperte</span><strong>${openOpportunities.length}</strong><small>Proposta e qualificazione</small></a><a href="#moduli/vendite"><span>Valore previsto</span><strong>${cash(value)}</strong><small>Totale delle opportunità aperte</small></a></div>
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
