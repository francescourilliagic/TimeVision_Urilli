const peopleKey='timevision-people-demo-v1';
const newPeopleStore=()=>({
 documents:{},onboarding:['welcome'],lessons:{'bc-foundations':['processi','contabilita']},goals:{},
 meetings:[],tickets:[],bookings:[],punches:[],eventAttendance:false
});
function readPeopleStore(){
 try {
  const saved=JSON.parse(localStorage.getItem(peopleKey));
  return saved && saved.version===1 ? {...newPeopleStore(),...saved} : newPeopleStore();
 } catch {
  return newPeopleStore();
 }
}
let peopleStore=readPeopleStore();
const portalEscape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const portalDate=value=>new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'short',year:'numeric'}).format(new Date(value+'T12:00:00'));
const portalLabelDate=timestamp=>new Intl.DateTimeFormat('it-IT',{dateStyle:'short',timeStyle:'short'}).format(new Date(timestamp));
const portalBadge=(label,tone='')=>`<span class="badge ${tone}">${portalEscape(label)}</span>`;
const portalTabs=(root,items,active)=>`<nav class="portal-tabs" aria-label="Sezioni">${items.map(([id,label])=>`<a href="#${root}/${id}" ${active===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
const portalEmpty=message=>`<p class="portal-empty">${message}</p>`;
const portalBack=(href,label)=>`<a class="text-link portal-back" href="#${href}"><span aria-hidden="true">‹</span> ${label}</a>`;
const portalButton=(action,label,id='',style='outline')=>`<button class="${style}" type="button" data-people-action="${action}" data-people-id="${id}">${label}</button>`;
const portalProgress=(value,max,label)=>`<progress class="portal-progress" max="${max}" value="${value}" aria-label="${label}"></progress>`;
const portalPerson=id=>portalPeople.find(person=>person.id===id);
const portalInitials=name=>name.split(' ').slice(0,2).map(part=>part[0]).join('');
const portalAvatar=person=>`<span class="avatar portal-avatar tone-${person.tint}" aria-hidden="true">${portalInitials(person.name)}</span>`;
const portalRows=rows=>`<div class="rows">${rows.join('')}</div>`;
const portalSearch=(label,placeholder)=>`<label class="portal-search"><span>${label}</span><input type="search" data-people-search placeholder="${placeholder}" autocomplete="off"></label>`;
function setPeopleState(next,message){
 try {
  localStorage.setItem(peopleKey,JSON.stringify({...next,version:1}));
 } catch {
  window.dispatchEvent?.(new Event('timevision:save-error'));
  throw Error('Il browser non ha salvato la modifica. Verifica lo spazio disponibile e riprova.');
 }
 peopleStore=next;
 window.dispatchEvent?.(new Event('timevision:saved'));
 return message;
}
function updatePeopleState(mutate){
 // Re-read before writing, so separate open tabs can work from the latest saved demo state.
 const next=readPeopleStore();
 const message=mutate(next);
 return setPeopleState(next,message);
}
let peopleFeedbackTimer;
function peopleAnnounce(message){
 const feedback=document.querySelector('#people-feedback');
 clearTimeout(peopleFeedbackTimer);
 feedback.textContent=message;
 peopleFeedbackTimer=setTimeout(()=>{feedback.textContent='';},4500);
}
function peopleWorkspace(title,description,tabs,body){
 return `${heading(title,description)}${tabs}<div id="people-content" class="people-content">${body}</div>`;
}
function showPerson(person){
 if(!person)return portalEmpty('Questa scheda collega non è disponibile.');
 const manager=portalPerson(person.manager);
 const reports=portalPeople.filter(row=>row.manager===person.id);
 return `${portalBack('persone/directory','Torna alla directory')}<section class="panel people-profile">
 <div class="person-heading">${portalAvatar(person)}<div><h2>${person.name}</h2><p>${person.job}</p></div></div>
 <dl class="portal-fields"><div><dt>Team</dt><dd>${person.team}</dd></div><div><dt>Sede</dt><dd>${person.location}</dd></div><div><dt>Responsabile</dt><dd>${manager?`<a class="portal-inline-link" href="#persone/directory/${manager.id}">${manager.name}</a>`:'—'}</dd></div></dl>
 <h3>Competenze</h3><div class="portal-badges">${person.skills.map(skill=>portalBadge(skill)).join('')}</div>
 ${reports.length?`<h3>Riporti diretti</h3>${portalRows(reports.map(row=>actionRow('users','',row.name,row.job,'','persone/directory/'+row.id)))}`:''}</section>`;
}
function directory(){
 return `<section class="panel"><div class="section-line"><h2>Directory</h2>${portalBadge(portalPeople.length+' persone')}</div>
 <div class="portal-filters">${portalSearch('Cerca colleghi','Nome, ruolo o competenza')}
 <label>Team<select data-people-filter="team"><option value="">Tutti</option>${[...new Set(portalPeople.map(row=>row.team))].map(team=>`<option>${team}</option>`).join('')}</select></label>
 <label>Sede<select data-people-filter="location"><option value="">Tutte</option>${[...new Set(portalPeople.map(row=>row.location))].map(location=>`<option>${location}</option>`).join('')}</select></label></div>
 ${portalRows(portalPeople.map(row=>`<a class="action-row" data-people-result data-team="${row.team}" data-location="${row.location}" data-match="${row.name} ${row.job} ${row.skills.join(' ')}" href="#persone/directory/${row.id}">${portalAvatar(row)}<span class="row-content"><strong>${row.name}</strong><small>${row.job} · ${row.team} · ${row.location}</small></span>${icon('chevron')}</a>`))}
 <p class="portal-empty" data-people-no-results hidden>Nessun collega corrisponde ai filtri.</p></section>`;
}
function orgChart(){
 return `<section class="panel"><h2>Organigramma</h2><div class="portal-org">${portalPeople.filter(row=>!row.manager).map(lead=>{
  const reports=portalPeople.filter(row=>row.manager===lead.id);
  return `<details ${lead.id==='giulia'?'open':''}><summary>${lead.team} <small>${reports.length+1} ${reports.length?'persone':'persona'}</small></summary>
  ${portalRows([lead,...reports].map(row=>actionRow('users','',row.name,row.job,'','persone/directory/'+row.id)))}</details>`;
 }).join('')}</div></section>`;
}
function completedLessons(course,state=peopleStore){
 return course.lessons.filter(([id])=>state.lessons[course.id]?.includes(id)).length;
}
function onboardingComplete(item,state=peopleStore){
 if(item.document)return Boolean(receiptAt(documentInfo(item.document),state));
 if(item.course){
  const course=portalCourses.find(row=>row.id===item.course);
  return course && courseHasCertificate(course);
 }
 return state.onboarding.includes(item.id);
}
function onboarding(itemId){
 const completed=portalOnboarding.filter(item=>onboardingComplete(item)).length;
 const item=portalOnboarding.find(row=>row.id===itemId);
 if(item){
  return `${portalBack('persone/onboarding','Torna al percorso')}<section class="panel portal-detail"><div class="section-line"><h2>${item.title}</h2>${onboardingComplete(item)?portalBadge('Completata','green'):portalBadge('Da completare','amber')}</div><p>${item.detail}</p>
   <div class="portal-actions">${item.href?`<a class="outline" href="${item.href}">Apri risorsa</a>`:''}${!item.document&&!item.course&&!onboardingComplete(item)?portalButton('onboard','Segna come completata',item.id,'primary'):''}</div></section>`;
 }
 return `${employeeHireLinks()}<section class="panel"><div class="section-line"><h2>Il mio percorso</h2>${portalBadge(`${completed} di ${portalOnboarding.length} completate`)}</div>
 <p class="portal-muted">Referente <a class="portal-inline-link" href="#persone/directory/giulia">Giulia Rossi</a></p>${portalProgress(completed,portalOnboarding.length,'Avanzamento onboarding')}
 ${portalRows(portalOnboarding.map(item=>actionRow('checklist','',item.title,item.detail,portalBadge(onboardingComplete(item)?'Completata':'Da fare',onboardingComplete(item)?'green':'amber'),'persone/onboarding/'+item.id)))}</section>`;
}
function community(){
 return `<section class="panel portal-detail"><h2>${portalEvent.title}</h2><p>${portalDate(portalEvent.date)} · ${portalEvent.time} · ${portalEvent.place}</p><p>${portalEvent.body}</p>
 <div class="portal-actions">${peopleStore.eventAttendance?portalBadge('Partecipazione confermata','green'):''}${portalButton('event',peopleStore.eventAttendance?'Annulla partecipazione':'Partecipa','','primary')}</div></section>`;
}
function peoplePage(section,id){
 const tabs=[['directory','Directory'],['organigramma','Organigramma'],['onboarding','Onboarding'],['community','Community']];
 const active=tabs.some(([key])=>key===section)?section:'directory';
 const body={directory:()=>id?showPerson(portalPerson(id)):directory(),organigramma:()=>orgChart(id),onboarding:()=>onboarding(id),community}[active]();
 return peopleWorkspace('Persone','Colleghi, team e attività in azienda.',portalTabs('persone',tabs,active),body);
}
function documentState(doc){
 const entry=receiptAt(doc);
 if(entry)return portalBadge(doc.action==='read'?'Presa visione':'Confermato in demo','green');
 if(doc.action)return portalBadge(doc.action==='read'?'Da leggere':'Da confermare','amber');
 return portalBadge('Disponibile');
}
function documentsPage(section,id){
 const tabs=[['personali','Personali'],['aziendali','Aziendali'],['cedolini','Cedolini']];
 const active=tabs.some(([key])=>key===section)?section:'personali';
 const docs=portalDocuments.filter(doc=>doc.tab===active);
 const doc=docs.find(row=>row.id===id);
 if(id&&!doc)return suiteNoAccess();
 const version=doc&&activeVersion(doc),receipt=doc&&receiptAt(doc);
 const versionHistory=doc&&publishedVersions(doc);
 const body=doc?`${portalBack('documenti/'+active,'Torna ai documenti')}<section class="panel portal-detail">
 <div class="section-line"><h2>${doc.title}</h2>${documentState(doc)}</div>
 <dl class="portal-fields"><div><dt>Categoria</dt><dd>${doc.type}</dd></div><div><dt>Versione</dt><dd>${portalEscape(version.version)}</dd></div><div><dt>Data</dt><dd>${portalDate(version.date)}</dd></div></dl>
 <p>${version.base?'Facsimile PDF':'Documento PDF pubblicato da HR'}</p>
 <div class="portal-actions">${documentFile(doc,version)}${documentFile(doc,version,true)}
 ${doc.action&&!receipt?portalButton('document',doc.action==='read'?'Registra presa visione':'Conferma consegna',doc.id,'primary').replace('<button ','<button data-document-version="'+portalEscape(version.version)+'" '):''}</div>
 ${receipt?`<p class="portal-muted">Registrazione del ${portalLabelDate(receipt)} · versione ${portalEscape(version.version)}</p>`:''}
 ${doc.action==='accept'?'<p class="portal-muted">La conferma di consegna viene salvata nell’anteprima.</p>' :''}</section>${documentEnvelopes(doc)}${versionHistory.length>1?specialPanel('Storico versioni',suiteList(versionHistory.slice().reverse().map(item=>'<strong>Versione '+portalEscape(item.version)+'</strong><span>'+portalDate(item.date)+'</span>'+(receiptAt(doc,peopleStore,item.version)?portalBadge('Confermata','green'):'')+documentFile(doc,item)))):''}`:
 `<section class="panel"><h2>${tabs.find(([key])=>key===active)[1]}</h2>${portalRows(docs.map(doc=>actionRow('file','',doc.title,`${doc.type} · ${portalDate(doc.date)}`,documentState(doc),`documenti/${active}/${doc.id}`)))}</section>`;
 return peopleWorkspace('Documenti','Consulta documenti, procedure e cedolini dimostrativi.',portalTabs('documenti',tabs,active),body);
}
function training(id){
 const course=portalCourses.find(row=>row.id===id);
 if(!course)return `<section class="panel"><h2>La mia formazione</h2>${portalRows(portalCourses.map(item=>actionRow('book','',item.title,`${completedLessons(item)} di ${item.lessons.length} moduli · Scadenza ${portalDate(item.due)}`,portalBadge(item.type),'crescita/formazione/'+item.id)))}</section>`;
 const done=completedLessons(course);
 return `${portalBack('crescita/formazione','Torna alla formazione')}<section class="panel portal-detail">
 <div class="section-line"><h2>${course.title}</h2>${portalBadge(`${done} di ${course.lessons.length} moduli`)}</div>
 <p>Scadenza ${portalDate(course.due)}</p>${portalProgress(done,course.lessons.length,'Moduli completati')}
 <div class="portal-org">${course.lessons.map(([id,title,description])=>{
  const complete=peopleStore.lessons[course.id]?.includes(id);
  return `<details ${!complete&&course.lessons.find(([key])=>!peopleStore.lessons[course.id]?.includes(key))?.[0]===id?'open':''}><summary>${title} ${complete?portalBadge('Completato','green'):''}</summary><div class="portal-lesson"><p>${description}</p>
  ${complete?'':portalButton('lesson','Completa modulo',course.id+'|'+id,'primary')}</div></details>`;
 }).join('')}</div></section>`;
}
function goalValue(goal){return peopleStore.goals[goal.id]?.at(-1)?.value??goal.initial;}
const goalProgress=(goal,value)=>goal.start===goal.target?(value===goal.target?100:0):Math.max(0,(value-goal.start)/(goal.target-goal.start)*100);
function goals(id){
 const goal=portalGoals.find(row=>row.id===id);
 if(!goal)return `<section class="panel"><h2>I miei obiettivi</h2>${portalRows(portalGoals.map(row=>actionRow('growth','',row.title,`Scadenza ${portalDate(row.due)}`,portalBadge(percentLabel(goalProgress(row,goalValue(row)))),'crescita/obiettivi/'+row.id)))}</section>`;
 const value=goalValue(goal),progress=goalProgress(goal,value);
 return `${portalBack('crescita/obiettivi','Torna agli obiettivi')}<section class="panel portal-detail"><div class="section-line"><h2>${goal.title}</h2>${portalBadge(progress>=100?'Raggiunto':TimeVision.today>goal.due?'Scaduto':'In corso',progress>=100?'green':'')}</div>
 <p>${goal.description}</p><p>Scadenza ${portalDate(goal.due)}</p><dl class="portal-fields"><div><dt>Valore iniziale</dt><dd>${goal.start} ${goal.unit}</dd></div><div><dt>Valore attuale</dt><dd>${value} ${goal.unit}</dd></div><div><dt>Target</dt><dd>${goal.target} ${goal.unit}</dd></div></dl>
 ${portalProgress(Math.min(progress,100),100,'Avanzamento obiettivo')}<p>Avanzamento ${percentLabel(progress)}</p>
 ${portalButton('goal-form','Registra misura',goal.id,'primary')}
 <h3>Cronologia</h3><ul class="portal-history">${(peopleStore.goals[goal.id]||[]).slice().reverse().map(row=>`<li><strong>${row.value} ${goal.unit}</strong> · ${portalLabelDate(row.at)}${row.note?`<p>${portalEscape(row.note)}</p>`:''}</li>`).join('')}<li><strong>${goal.initial} ${goal.unit}</strong> · Misura dimostrativa iniziale</li></ul></section>`;
}
function meetings(id){
 const meeting=peopleStore.meetings.find(row=>row.id===id);
 if(meeting)return `${portalBack('crescita/incontri','Torna agli incontri')}<section class="panel portal-detail"><div class="section-line"><h2>1:1 con ${portalPerson(meeting.person).name}</h2>${portalBadge(meeting.closed?'Concluso':'Pianificato',meeting.closed?'green':'')}</div>
 <p>${portalDate(meeting.date)} · ${meeting.time}</p>${meeting.closed?'<h3>Punti da discutere</h3><p class="portal-preserve">'+portalEscape(meeting.agenda)+'</p>':'<div data-kokonut-save-status="original-editor" data-kokonut-meeting="'+portalEscape(meeting.id)+'"><p class="portal-preserve">'+portalEscape(meeting.agenda)+'</p></div>'}
 ${meeting.closed?'':portalButton('meeting-close','Concludi incontro',meeting.id,'primary')}</section>`;
 return `<section class="panel"><div class="section-line"><h2>I miei incontri</h2>${portalButton('meeting-form','Prepara 1:1','','primary')}</div>
 ${peopleStore.meetings.length?portalRows(peopleStore.meetings.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(row=>actionRow('users','','1:1 con '+portalPerson(row.person).name,`${portalDate(row.date)} · ${row.time}`,portalBadge(row.closed?'Concluso':'Pianificato'),'crescita/incontri/'+row.id))):portalEmpty('Nessun incontro pianificato.')}</section>`;
}
function growthPage(section,id){
 const tabs=[['formazione','Formazione'],['obiettivi','Obiettivi'],['competenze','Competenze'],['incontri','Incontri 1:1']];
 const active=tabs.some(([key])=>key===section)?section:'formazione';
 const body={formazione:training,obiettivi:goals,incontri:meetings,competenze:()=>`<section class="panel portal-detail"><h2>Le mie competenze</h2><p>${portalPerson('francesco').job}</p><ul class="portal-history"><li><strong>Processi ERP</strong><p>Attesa di ruolo: saper descrivere acquisti e vendite e identificarne le eccezioni.</p></li><li><strong>Business Central</strong><p>Attesa di ruolo: configurare e verificare i flussi concordati.</p><a class="text-link" href="#crescita/formazione/bc-foundations">Apri il percorso formativo ${icon('arrow')}</a></li></ul></section>`}[active](id);
 return peopleWorkspace('Crescita e obiettivi','Segui formazione, competenze e obiettivi di sviluppo.',portalTabs('crescita',tabs,active),body);
}
function tickets(id) {
 const ticket=peopleStore.tickets.find(row=>row.id===id);
 const manager=['manager','it'].includes(role);
 if(ticket)return `${portalBack('servizi/ticket','Torna alle richieste')}<section class="panel portal-detail">
 <div class="section-line"><h2>${portalEscape(ticket.title)}</h2>${portalBadge(ticket.status,ticket.status==='Risolto'?'green':'amber')}</div>
 <p>${portalEscape(ticket.category)} · ${portalLabelDate(ticket.created)} · ${portalEscape(ticket.reference)}</p><p class="portal-preserve">${portalEscape(ticket.description)}</p>
 <h3>Cronologia</h3><ul class="portal-history">${ticket.events.map(event=>`<li><strong>${portalEscape(event.label)}</strong> · ${portalLabelDate(event.at)}${event.note?`<p class="portal-preserve">${portalEscape(event.note)}</p>`:''}</li>`).join('')}</ul>
 <div class="portal-actions">${manager&&ticket.status==='Aperto'?portalButton('ticket-assign','Prendi in carico',ticket.id,'primary'):''}${manager&&ticket.status==='In lavorazione'?portalButton('ticket-resolve-form','Risolvi richiesta',ticket.id,'primary'):''}${ticket.status!=='Risolto'?portalButton('ticket-reply-form','Aggiungi risposta',ticket.id):''}</div></section>`;
 return `<section class="panel"><div class="section-line"><h2>${manager?'Coda assistenza demo':'Le mie richieste'}</h2>${manager?'':portalButton('ticket-form','Nuova richiesta','','primary')}</div>
 ${peopleStore.tickets.length?portalRows(peopleStore.tickets.slice().reverse().map(row=>actionRow('help','',portalEscape(row.title),`${portalEscape(row.category)} · ${portalEscape(row.reference)}`,portalBadge(row.status,row.status==='Risolto'?'green':'amber'),'servizi/ticket/'+row.id))):portalEmpty('Nessuna richiesta di supporto.')}</section>`;
}
function assets(id){
 const asset=portalAssets.find(row=>row.id===id);
 if(asset)return `${portalBack('servizi/dotazioni','Torna alle dotazioni')}<section class="panel portal-detail"><h2>${asset.title}</h2>
 <dl class="portal-fields"><div><dt>Inventario</dt><dd>${asset.serial}</dd></div><div><dt>Consegna</dt><dd>${portalDate(asset.date)}</dd></div><div><dt>Assegnato a</dt><dd>Francesco Urilli</dd></div></dl>
 <div class="portal-actions"><a class="outline" href="#documenti/personali/equipment">Apri verbale di consegna</a>${portalButton('ticket-form','Chiedi assistenza',asset.id)}</div></section>`;
 return `<section class="panel"><h2>Le mie dotazioni</h2>${portalRows(portalAssets.map(row=>actionRow('briefcase','',row.title,row.serial,portalBadge('In dotazione'),'servizi/dotazioni/'+row.id)))}</section>`;
}
function handbook(id){
 const item=portalArticles.find(row=>row.id===id);
 if(item)return `${portalBack('servizi/procedure','Torna alle procedure')}<section class="panel portal-detail"><h2>${item.title}</h2><p>${item.category} · Versione 1</p><p>${item.body}</p><a class="outline" href="${item.href}">Vai alla funzione</a></section>`;
 return `<section class="panel"><h2>Procedure</h2><div class="portal-filters">${portalSearch('Cerca una procedura','Titolo o argomento')}</div>${portalRows(portalArticles.map(row=>`<div data-people-result data-match="${row.title} ${row.category}">${actionRow('book','',row.title,row.category,'','servizi/procedure/'+row.id)}</div>`))}<p class="portal-empty" data-people-no-results hidden>Nessuna procedura corrisponde alla ricerca.</p></section>`;
}
function servicesPage(section,id){
 const tabs=[['ticket','Assistenza'],['dotazioni','Dotazioni'],['spazi','Sale e scrivanie'],['procedure','Procedure']];
 const active=tabs.some(([key])=>key===section)?section:'ticket';
 const visible=tabs.filter(([target])=>canOpenBase('servizi',target));
 return peopleWorkspace('Servizi e supporto','Richieste di assistenza, strumenti e procedure di lavoro.',portalTabs('servizi',visible,active),{ticket:tickets,dotazioni:assets,spazi:spaces,procedure:handbook}[active](id));
}
const peoplePages={persone:peoplePage,documenti:documentsPage,crescita:growthPage,servizi:servicesPage};

function filterPeople(){
 const root=document.querySelector('#people-content');
 const normalize=value=>value.toLocaleLowerCase('it').normalize('NFD').replace(/\p{Diacritic}/gu,'');
 const words=normalize(root.querySelector('[data-people-search]')?.value||'').trim().split(/\s+/);
 const filters=[...root.querySelectorAll('[data-people-filter]')];
 let shown=0;
 for(const node of root.querySelectorAll('[data-people-result]')){
  node.hidden=!(words.every(word=>normalize(node.dataset.match).includes(word))&&filters.every(filter=>!filter.value||node.dataset[filter.dataset.peopleFilter]===filter.value));
  if(!node.hidden)shown++;
 }
 root.querySelector('[data-people-no-results]').hidden=shown>0;
}
document.addEventListener('input',event=>{if(event.target.matches('[data-people-search]'))filterPeople();});
document.addEventListener('change',event=>{if(event.target.matches('[data-people-filter]'))filterPeople();});

const peopleDialog=document.querySelector('#people-dialog');
const peopleForm=document.querySelector('#people-form');
let peopleDialogSubmit=null;
function showPeopleForm(title,fields,label,save){
 peopleDialog.querySelector('h2').textContent=title;
 peopleForm.querySelector('.portal-form-fields').innerHTML=fields;
 peopleForm.querySelector('[type="submit"]').textContent=label;
 peopleForm.querySelector('.portal-error').textContent='';
 peopleDialogSubmit=save;
 peopleDialog.showModal();
}
function refreshPeople(message,selector){
 render();
 const target=(selector && document.querySelector(selector)) || document.querySelector('#people-content h2,.portal-detail h2');
 if(target){
  if(target.tagName==='H2')target.tabIndex=-1;
  target.focus({preventScroll:true});
 }
 peopleAnnounce(message);
}
function savePeopleAndOpen(mutate,path){
 const message=updatePeopleState(mutate);
 return {message,path};
}
function configurePeopleForm(action,id){
 if(action==='goal-form'){
  const goal=portalGoals.find(row=>row.id===id);
  showPeopleForm('Registra misura',`<label>Valore misurato (${goal.unit})<input type="number" name="value" required min="0" step="${goal.unit==='casi'?'1':'0.01'}" value="${goalValue(goal)}"></label><label>Nota facoltativa<textarea name="note" maxlength="500" rows="3"></textarea></label>`,'Salva misura',form=>savePeopleAndOpen(next=>{
   (next.goals[id]||=[]).push({value:Number(form.get('value')),note:form.get('note').trim(),at:new Date().toISOString()});
   return 'Misura salvata.';
  }));
 }
 if(action==='meeting-form'){
  const options=portalPeople.filter(row=>row.id!=='francesco').map(row=>`<option value="${row.id}">${row.name}</option>`).join('');
  showPeopleForm('Prepara incontro 1:1',`<label>Collega<select name="person" required><option value="">Scegli una persona</option>${options}</select></label><div class="portal-form-pair"><label>Data<input type="date" name="date" min="${TimeVision.today}" required></label><label>Ora<input type="time" name="time" required></label></div><label>Punti da discutere<textarea name="agenda" required maxlength="1000" rows="4"></textarea></label>`,'Salva incontro',form=>{
   const meetingId=crypto.randomUUID();
   return savePeopleAndOpen(next=>{
    const agenda=form.get('agenda').trim();
    if(!agenda)throw Error('Inserisci almeno un punto da discutere.');
    const date=form.get('date'),time=form.get('time');
    if(next.meetings.some(row=>!row.closed&&row.date===date&&row.time===time))throw Error('Hai già un incontro pianificato a quest’ora.');
    next.meetings.push({id:meetingId,person:form.get('person'),date,time,agenda,closed:false});
    return 'Incontro salvato nel portale demo.';
   },'crescita/incontri/'+meetingId);
  });
 }
 if(action==='ticket-form'){
  const asset=portalAssets.find(row=>row.id===id);
  showPeopleForm('Nuova richiesta di assistenza',`<label>Categoria<select name="category" required><option value="">Scegli categoria</option><option ${asset?'selected':''}>Dotazioni</option><option>Accessi e applicazioni</option><option>Portale TimeVision</option></select></label>
  <label>Oggetto<input name="title" maxlength="100" required value="${asset?'Assistenza · '+asset.title:''}"></label><label>Descrizione<textarea name="description" maxlength="1500" rows="4" required>${asset?'Dotazione '+asset.serial+'\n':''}</textarea></label>`,'Crea richiesta',form=>{
   const ticketId=crypto.randomUUID();
   return savePeopleAndOpen(next=>{
    const title=form.get('title').trim(),description=form.get('description').trim();
    if(!title || !description)throw Error('Compila oggetto e descrizione.');
    const created=new Date().toISOString(),reference='IT-'+String(next.tickets.length+1).padStart(3,'0');
    next.tickets.push({id:ticketId,title,description,reference,category:form.get('category'),created,status:'Aperto',events:[{label:'Richiesta creata',at:created}]});
    return 'Richiesta '+reference+' creata nella coda demo.';
   },'servizi/ticket/'+ticketId);
  });
 }
 if(action==='ticket-reply-form'||action==='ticket-resolve-form'){
  const resolve=action==='ticket-resolve-form';
  showPeopleForm(resolve?'Risolvi richiesta':'Aggiungi risposta',`<label>${resolve?'Esito':'Risposta'}<textarea name="note" maxlength="1500" rows="4" required></textarea></label>`,resolve?'Registra risoluzione':'Salva risposta',form=>savePeopleAndOpen(next=>{
   const ticket=next.tickets.find(row=>row.id===id);
   if(!ticket||ticket.status==='Risolto'||(resolve&&(!['manager','it'].includes(role)||ticket.status!=='In lavorazione')))throw Error('Lo stato è cambiato. Riapri la richiesta.');
   const note=form.get('note').trim();
   if(!note)throw Error('Inserisci un testo.');
   if(resolve)ticket.status='Risolto';
   ticket.events.push({label:resolve?'Richiesta risolta':['manager','it'].includes(role)?'Risposta assistenza':'Risposta dipendente',note,at:new Date().toISOString()});
   return resolve?'Richiesta risolta.':'Risposta salvata.';
  }));
 }
}
function applyPeopleAction(action,id,expectedVersion){
 const now=new Date().toISOString();
 return updatePeopleState(next=>{
  switch(action){
   case 'onboard':
    if(!next.onboarding.includes(id))next.onboarding.push(id);
    return 'Attività di onboarding completata.';
   case 'event':
    next.eventAttendance=!next.eventAttendance;
    return next.eventAttendance?'Partecipazione confermata.':'Partecipazione annullata.';
   case 'document': {
    const doc=documentInfo(id),version=doc&&activeVersion(doc).version;
    if(role!=='employee'||!doc?.action||version!==expectedVersion)throw Error('Il documento è cambiato. Riapri la versione attuale.');
    if(!receiptAt(doc,next,version)){
     const ledger=next.documentReceipts||={};
     (ledger[id]||=[]).push({person:'francesco',version,at:now});
     if(version===doc.version)next.documents[id] ||= now;
    }
    return 'Conferma registrata nel portale demo.';
   }
   case 'lesson': {
    const [course,lesson]=id.split('|');
    const lessons=next.lessons[course] ||= [];
    if(!lessons.includes(lesson))lessons.push(lesson);
    return 'Modulo completato.';
   }
   case 'meeting-close': {
    const meeting=next.meetings.find(row=>row.id===id);
    if(!meeting||meeting.closed)throw Error('L’incontro è già concluso.');
    meeting.closed=true;
    return 'Incontro concluso.';
   }
   case 'ticket-assign': {
    const ticket=next.tickets.find(row=>row.id===id);
    if(!['manager','it'].includes(role)||!ticket||ticket.status!=='Aperto')throw Error('La richiesta non è più disponibile per la presa in carico.');
    ticket.status='In lavorazione';
    ticket.events.push({label:'Presa in carico dall’assistenza demo',at:now});
    return 'Richiesta presa in carico.';
   }
   default: throw Error('Azione non disponibile.');
  }
 });
}
document.addEventListener('click',event=>{
 const control=event.target.closest('[data-people-action]');
 if(!control)return;
 const {peopleAction:action,peopleId:id}=control.dataset;
 try{
  if(action.endsWith('-form'))configurePeopleForm(action,id);
  else refreshPeople(applyPeopleAction(action,id,control.dataset.documentVersion),`[data-people-action="${action}"][data-people-id="${id}"]`);
 }catch(error){peopleAnnounce(error.message);}
});
peopleForm.addEventListener('submit',async event=>{
 event.preventDefault();
 try{
  const submit=peopleForm.querySelector('[type="submit"]');
  if(submit.disabled)return;
  submit.disabled=true;
  let result;try{result=await peopleDialogSubmit(new FormData(peopleForm));}finally{submit.disabled=false;}
  const {message,path}=result;
  peopleDialog.close();
  if(path)location.hash=path;
  else refreshPeople(message);
  if(path)peopleAnnounce(message);
 }catch(error){peopleForm.querySelector('.portal-error').textContent=error.message;}
});
peopleDialog.querySelectorAll('[data-people-cancel]').forEach(button=>button.addEventListener('click',()=>peopleDialog.close()));
window.addEventListener('storage',event=>{
 if(event.key!==peopleKey)return;
 peopleStore=readPeopleStore();
 if(peoplePages[page]&&!peopleDialog.open)render();
});

// Narrow bridge for the original Kokonut editor: only personal open meetings.
window.TimeVisionKokonutMeetings={
 read(id){if(role!=='employee')return null;const item=readPeopleStore().meetings.find(row=>row.id===id);return item?{agenda:item.agenda,closed:item.closed}:null;},
 save(id,text){
  if(role!=='employee')throw Error('Apri l’incontro dalla tua vista dipendente.');
  if(!String(text).trim()||text.length>1000)throw Error('Inserisci da 1 a 1000 caratteri nei punti da discutere.');
  updatePeopleState(next=>{const item=next.meetings.find(row=>row.id===id);if(!item||item.closed)throw Error('L’incontro è concluso o non è più disponibile.');item.agenda=text;return 'Punti da discutere salvati.';});
 }
};
