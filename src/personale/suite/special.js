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
  row.status!=='Bozza'&&module.steps.some(action=>canAct(module,row,action))).map(row=>({module,row})));
}
defineScreen('attivita','04','Da fare e decisioni',staff,()=>{
 const queue=decisionQueue(),saved=decisionFilters.get(role)||{query:'',area:'',status:'',sort:'date',page:0,hidden:[]};
 decisionFilters.set(role,saved);
 const areas=[...new Map(queue.map(({module})=>[module.id,module.title])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'it'));
 const statuses=[...new Set(queue.map(({row})=>row.status))].sort((a,b)=>a.localeCompare(b,'it'));
 const esc=portalEscape;
 const option=(value,label,current)=>`<option value="${esc(value)}" ${current===value?'selected':''}>${esc(label)}</option>`;
 return `<section class="panel decision-register" aria-label="Registro attività disponibili"><header class="decision-heading"><div><h2>Attività disponibili</h2></div><div class="decision-heading-actions"><span class="decision-total">${queue.length} ${queue.length===1?'pratica':'pratiche'}</span><details class="decision-columns"><summary>Colonne</summary><div>${[['context','Persona / riferimento'],['date','Data operativa'],['amount','Importo']].map(([id,label])=>`<label><input type="checkbox" data-decision-column="${id}" ${saved.hidden.includes(id)?'':'checked'}>${label}</label>`).join('')}</div></details><button class="outline" id="decision-reset" type="button">Azzera filtri</button></div></header>
 <div class="table-wrap decision-table-wrap" tabindex="0" aria-label="Attività disponibili"><table class="decision-table"><caption class="decision-sr-only">Attività disponibili per ${esc(suiteRoles[role])}</caption><thead><tr><th scope="col"><button type="button" class="decision-filter-trigger" popovertarget="decision-pop-query" data-decision-pop="query" aria-label="Filtra Pratica">Pratica ${icon('chevron')}</button></th><th scope="col"><button type="button" class="decision-filter-trigger" popovertarget="decision-pop-area" data-decision-pop="area" aria-label="Filtra Ambito">Ambito ${icon('chevron')}</button></th><th scope="col" data-decision-col="context">Persona / riferimento</th><th scope="col"><button type="button" class="decision-filter-trigger" popovertarget="decision-pop-status" data-decision-pop="status" aria-label="Filtra Stato">Stato ${icon('chevron')}</button></th><th scope="col" data-decision-col="date" aria-sort="${saved.sort==='date'?'ascending':'none'}"><button type="button" data-decision-sort="date">Data operativa ${saved.sort==='date'?'↑':''}</button></th><th scope="col" data-decision-col="amount">Importo</th><th scope="col">Passaggio disponibile</th><th scope="col"><span class="decision-sr-only">Apri dettaglio</span></th></tr></thead><tbody>${queue.map(({module:m,row:r})=>{
 const title=flowTitle(m,r),context=r.data.person?portalPerson(r.data.person)?.name||r.data.person:r.data.client||r.data.vacancy||r.data.document||r.data.reference||'—';
 const date=decisionDate(m,r),amount=m.id==='acquisti'?r.data.quantity*r.data.price:['organico','software'].includes(m.id)?r.data.cost:r.data.amount??r.data.value??r.data.limit;
 const actions=m.steps.filter(a=>canAct(m,r,a)),main=actions.find(a=>! /resp|rifiut|chiudi candidatura|bloc|ritir|revoc/i.test(a.label))||actions[0];
 const href='#moduli/'+m.id+'/'+r.id;
 return `<tr data-decision-row data-area="${esc(m.id)}" data-status="${esc(r.status)}" data-date="${esc(date||'9999')}" data-search="${esc([title,m.title,context,r.status,...actions.map(a=>a.label)].join(' '))}"><th scope="row"><a class="decision-record" data-record-open href="${esc(href)}">${esc(title)}</a></th><td>${esc(m.title)}</td><td data-decision-col="context">${esc(context)}</td><td>${flowBadge(r.status)}</td><td data-decision-col="date">${date?portalDate(date):'—'}</td><td class="decision-money" data-decision-col="amount">${typeof amount==='number'?cash(amount):'—'}${m.id==='organico'&&typeof amount==='number'?'<small>annuo previsto</small>':''}</td><td>${esc(main.label)}${actions.length>1?`<small>Altri ${actions.length-1} esiti nel dettaglio</small>`:''}</td><td><a class="outline decision-open" data-record-open href="${esc(href)}" aria-label="Apri ${esc(title)}">Apri ${icon('chevron')}</a></td></tr>`;
 }).join('')}</tbody></table></div><div id="decision-pop-query" class="decision-filter-popover" popover><label>Cerca nella pratica<input id="decision-search" type="text" inputmode="search" placeholder="Pratica o persona…" value="${esc(saved.query)}"></label></div><div id="decision-pop-area" class="decision-filter-popover" popover><label>Filtra per ambito<select id="decision-area"><option value="">Tutti gli ambiti</option>${areas.map(([id,label])=>option(id,label,saved.area)).join('')}</select></label></div><div id="decision-pop-status" class="decision-filter-popover" popover><label>Filtra per stato<select id="decision-status"><option value="">Tutti gli stati</option>${statuses.map(v=>option(v,v,saved.status)).join('')}</select></label></div><p class="portal-empty" id="decision-empty" role="status" hidden>Nessuna attività corrisponde ai filtri. Prova a modificarli.</p><footer class="decision-footer"><span id="decision-count" role="status" aria-live="polite"></span><div><button class="outline" type="button" id="decision-prev">Precedenti</button><button class="outline" type="button" id="decision-next">Successive</button></div></footer></section>`;
});
function updateDecisionTable(resetPage=false){
 const table=document.querySelector('.decision-table');if(!table)return;
 const saved=decisionFilters.get(role);if(!saved)return;
 if(resetPage)saved.page=0;
 document.querySelectorAll('[data-decision-pop]').forEach(button=>button.classList.toggle('has-filter',Boolean(saved[button.dataset.decisionPop])));
 const rows=[...table.querySelectorAll('[data-decision-row]')];
 const matches=rows.filter(r=>(!saved.area||r.dataset.area===saved.area)&&(!saved.status||r.dataset.status===saved.status)&&terms(saved.query).every(word=>terms(r.dataset.search).join(' ').includes(word)));
 matches.sort((a,b)=>saved.sort==='date'?a.dataset.date.localeCompare(b.dataset.date):b.dataset.date.localeCompare(a.dataset.date));
 saved.page=Math.min(saved.page,Math.max(0,Math.ceil(matches.length/10)-1));
 rows.forEach(r=>r.hidden=true);matches.forEach((r,i)=>{table.tBodies[0].append(r);r.hidden=i<saved.page*10||i>=saved.page*10+10;});
 table.querySelectorAll('[data-decision-col]').forEach(cell=>cell.hidden=saved.hidden.includes(cell.dataset.decisionCol));
 document.querySelector('#decision-empty').hidden=matches.length>0;
 document.querySelector('#decision-count').textContent=matches.length?`${saved.page*10+1}–${Math.min(matches.length,saved.page*10+10)} di ${matches.length} attività`:'0 attività';
 document.querySelector('#decision-prev').disabled=saved.page===0;
 document.querySelector('#decision-next').disabled=(saved.page+1)*10>=matches.length;
 const sort=table.querySelector('[data-decision-sort]');sort.textContent='Data operativa '+(saved.sort==='date'?'↑':'↓');sort.parentElement.setAttribute('aria-sort',saved.sort==='date'?'ascending':'descending');
}
document.addEventListener('input',e=>{if(e.target.id==='decision-search'){decisionFilters.get(role).query=e.target.value;updateDecisionTable(true);}});
document.addEventListener('change',e=>{const state=decisionFilters.get(role);if(!state)return;if(e.target.id==='decision-area'){state.area=e.target.value;updateDecisionTable(true);}if(e.target.id==='decision-status'){state.status=e.target.value;updateDecisionTable(true);}if(e.target.matches('[data-decision-column]')){state.hidden=e.target.checked?state.hidden.filter(id=>id!==e.target.dataset.decisionColumn):[...new Set([...state.hidden,e.target.dataset.decisionColumn])];updateDecisionTable();}});
document.addEventListener('click',e=>{const state=decisionFilters.get(role);if(!state)return;if(e.target.closest('[data-decision-sort]')){state.sort=state.sort==='date'?'date-desc':'date';updateDecisionTable(true);}if(e.target.closest('#decision-prev')){state.page--;updateDecisionTable();}if(e.target.closest('#decision-next')){state.page++;updateDecisionTable();}if(e.target.closest('#decision-reset')){Object.assign(state,{query:'',area:'',status:'',page:0});document.querySelector('#decision-search').value='';document.querySelector('#decision-area').value='';document.querySelector('#decision-status').value='';updateDecisionTable();}});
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
  const {annual,months}=TimeVision.chargeability(chargeYear),month=months[chargeMonth];
  const saved=rows.slice().sort((a,b)=>(b.data.period||'').localeCompare(a.data.period||''));
  return `<div class="report-dashboard"><section class="report-hero"><div><span class="eyebrow">REPORT PERSONALE · ${chargeYear}</span><h2>Le tue ore, in sintesi.</h2><p>Chargeability calcolata dalle registrazioni del Timesheet, con il target di riferimento demo.</p><a class="primary" href="#statistiche">Apri dettaglio ore ${icon('arrow')}</a></div><div class="report-highlight"><span>Chargeability annua</span><strong>${percentLabel(annual.percent)}</strong><small>${hoursLabel(annual.chargeable)} chargeable su ${hoursLabel(annual.classified)} classificate</small></div></section>
  <div class="report-metrics"><a href="#statistiche"><span>${portalEscape(chargeMonthName(chargeMonth))} · Chargeable</span><strong>${hoursLabel(month.chargeable)}</strong><small>${percentLabel(month.percent)} delle ore classificate</small></a><a href="#statistiche"><span>Non chargeable</span><strong>${hoursLabel(month.nonChargeable)}</strong><small>Nel mese selezionato</small></a><a href="#statistiche"><span>Target annuo demo</span><strong>${percentLabel(chargeTarget)}</strong><small>${annual.unclassified?hoursLabel(annual.unclassified)+' da classificare':'Ore classificate dal Timesheet'}</small></a></div>
  <section class="panel report-actions-panel"><div class="section-line"><div><span class="eyebrow">AZIONE SUCCESSIVA</span><h2>Vai direttamente al flusso</h2></div></div><div class="report-shortcuts"><a href="#statistiche">Esplora andamento e periodi ${icon('chevron')}</a><a href="#timesheet">Apri il Timesheet ${icon('chevron')}</a><a href="#commesse">Consulta le commesse ${icon('chevron')}</a></div></section>
  ${saved.length?`<details class="panel report-saved"><summary>Report salvati <span>${saved.length}</span></summary>${suiteList(saved.map(item=>recordLink('report',item,item.data.title+' · '+item.data.period)))}</details>`:''}</div>`;
 }
 return specialPanel('Libreria report',suiteList(rows.map(item=>recordLink('report',item,item.data.title+' · '+item.data.period))),
  Object.values(reportAccess).some(list=>list.includes(role))?specialButton('Crea report','report-new','','primary'):'');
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

document.addEventListener('click',event=>{
 const trigger=event.target.closest('[data-decision-pop]');if(!trigger)return;
 const panel=document.getElementById(trigger.getAttribute('popovertarget'));if(!panel)return;
 const rect=trigger.getBoundingClientRect();panel.style.left=Math.max(8,Math.min(rect.left,innerWidth-280))+'px';panel.style.top=Math.min(rect.bottom+8,innerHeight-180)+'px';
});
document.addEventListener('toggle',event=>{if(event.target.matches?.('.decision-filter-popover')&&event.newState==='open')event.target.querySelector('input,select')?.focus();},true);
