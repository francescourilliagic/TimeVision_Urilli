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
