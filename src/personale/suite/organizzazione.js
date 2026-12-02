// Read employment as of an effective date. Approvals and assignments stay immutable in their own records.
const orgCorrectionFields = {'Contatto aziendale':'contact','Sede di lavoro':'location','Qualifica':'job'};
const orgWorkFields = {contact:'Contatto aziendale',location:'Sede di lavoro',job:'Qualifica',manager:'Responsabile',team:'Team',entity:'Entità legale',level:'Livello',positionId:'Posizione'};
const orgStart = '2026-09-01';
const orgAsOf = () => TimeVision.today;
function orgValidDate(value) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < orgStart || value > '9999-12-31')return false;
 const date=new Date(value+'T12:00:00Z');
 return Number.isFinite(date.valueOf()) && date.toISOString().slice(0,10)===value;
}
function orgBaseline(id) {
 const seed=portalPeople.find(person=>person.id===id);
 if(!seed)return null;
 const alias=seed.name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll(' ','.');
 return {...seed,entity:'AGIC Technology',contact:alias+'@agic.example',workHours:40,level:seed.level||'Consultant',positionId:seed.positionId||(id==='francesco'?'demo-posizione-bc':null)};
}
function orgVersions(state) {
 const changes=[];
 for(const row of ownRecords('rettifiche',state)) {
  const d=row.data, key=orgCorrectionFields[d.title];
  if(row.status==='Accolta' && key && orgValidDate(d.date))changes.push({id:row.id,person:d.person||'francesco',date:d.date,from:'rettifiche',patch:{[key]:d.value}});
 }
 for(const row of ownRecords('struttura',state)) {
  const d=row.data;
  if(row.status==='Confermata'&&d.assignment)changes.push({id:row.id,person:d.person,date:d.date,from:'struttura',patch:d.assignment});
 }
 return changes.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
}
function orgPersonAt(id,date=orgAsOf(),versions=orgVersions(readSuite())) {
 const person=orgBaseline(id);
 if(!person||date<orgStart)return null;
 for(const v of versions)if(v.person===id&&v.date<=date)Object.assign(person,v.patch);
 return person;
}
function orgRoster(date,versions) {
 return portalPeople.map(person=>orgPersonAt(person.id,date,versions)).filter(Boolean);
}
function orgCheckVersion(state,person,date,patch,original) {
 if(!orgValidDate(date))throw Error('Scegli una decorrenza dal 1 settembre 2026.');
 const versions=orgVersions(state),snapshot=orgPersonAt(person,date,versions);
 if(!snapshot)throw Error('Il rapporto di lavoro non è disponibile.');
 for(const key of Object.keys(patch)) {
  if(versions.some(v=>v.person===person&&v.date===date&&Object.hasOwn(v.patch,key)))throw Error('Esiste già una variazione di '+orgWorkFields[key]+' con questa decorrenza.');
  if(original && original[key]!==snapshot[key])throw Error('Il dato originale è cambiato. Valore alla decorrenza: '+(snapshot[key]||'nessuno')+'. Rivedi la proposta.');
 }
 return snapshot;
}
function orgValidateCorrection(data) {
 if(!Object.hasOwn(orgCorrectionFields,data.title))throw Error('Il campo non è rettificabile.');
 if(data.title==='Contatto aziendale' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$|^\+?[\d ()-]{6,30}$/.test(data.value))throw Error('Inserisci una e-mail di lavoro o un numero di telefono aziendale valido.');
 if(!data.value||data.value.length>140)throw Error('Il valore proposto deve contenere da 1 a 140 caratteri.');
 return orgCorrectionFields[data.title];
}
const orgCorrections=suiteWorkflows.get('rettifiche');
orgCorrections.view=['employee','hr'];
orgCorrections.beforeCreate=(data,state)=>{
 const key=orgValidateCorrection(data);
 const current=orgCheckVersion(state,'francesco',data.date,{[key]:data.value});
 if(data.value===current[key])throw Error('Il valore proposto coincide con il dato alla decorrenza.');
 Object.assign(data,{person:'francesco',original:{[key]:current[key]}});
};
orgCorrections.steps.find(item=>item.to==='Accolta').apply=(row,_values,state)=>{
 const d=row.data,key=orgValidateCorrection(d);
 orgCheckVersion(state,d.person||'francesco',d.date,{[key]:d.value},d.original);
};
const orgRefusal=orgCorrections.steps.find(item=>item.to==='Rifiutata');
orgRefusal.fields=[field('decisionNote','Motivo del rifiuto','textarea')];
orgRefusal.apply=(row,data)=>{row.data.decisionNote=data.decisionNote;};
orgCorrections.extras=row=>{
 const d=row.data,key=orgCorrectionFields[d.title],before=d.original?.[key];
 return (before!==undefined?`<p>Valore alla richiesta · ${portalEscape(before||'—')}</p>`:'')+(row.status==='Accolta'?`<p>${d.date>orgAsOf()?'Aggiornamento programmato per il':'Aggiornamento valido dal'} ${portalDate(d.date)}.</p>`:'');
};
const orgManagerOptions=()=>[['nessuno','Nessun responsabile'],...portalPeople.map(p=>[p.id,p.name])];
const orgPositions=()=>ownRecords('posizioni').filter(row=>row.status==='Attiva').map(row=>[row.id,row.data.title+' · '+row.data.level]);
function orgAssignmentPatch(data,state) {
 const pos=data.position?ownRecords('posizioni',state).find(row=>row.id===data.position&&row.status==='Attiva'&&row.data.date<=data.date):null;
 if(data.position&&!pos)throw Error('La posizione deve essere attiva alla decorrenza.');
 return {...(data.team?{team:data.team}:{}),...(data.manager?{manager:data.manager==='nessuno'?null:data.manager}:{}),...(data.site?{location:data.site}:{}),...(pos?{positionId:pos.id,job:pos.data.title,level:pos.data.level}:{})};
}
function orgCheckHierarchy(state,person,date,patch) {
 const versions=orgVersions(state);
 const dates=new Set([date,...versions.filter(v=>v.date>date&&Object.hasOwn(v.patch,'manager')).map(v=>v.date)]);
 if(!Object.hasOwn(patch,'manager'))return;
 const all=[...versions,{person,date,patch,id:'',from:'struttura'}].sort((a,b)=>a.date.localeCompare(b.date));
 for(const day of dates){
  const byId=new Map(orgRoster(day,all).map(p=>[p.id,p]));
  for(const p of byId.values()){
   const seen=new Set();let current=p;
   while(current){
    if(seen.has(current.id))throw Error('La relazione crea un ciclo nell’organigramma al '+portalDate(day)+'.');
    seen.add(current.id);current=byId.get(current.manager);
   }
  }
 }
}
defineFlow('struttura','03','Assegnazioni organizzative',{
 view:['hr'],create:['hr'],item:'assegnazione',display:['person','date','team'],
 description:'Aggiorna team, sede, responsabile o posizione con una decorrenza. La conferma aggiorna rapporto e organigramma.',
 fields:[personField,effectiveDate,choice('team','Nuovo team',[...new Set(portalPeople.map(person=>person.team))],{optional:true}),choice('manager','Nuovo responsabile',orgManagerOptions,{optional:true}),choice('site','Nuova sede',['Roma','Milano','Bologna'],{optional:true}),choice('position','Nuova posizione',orgPositions,{optional:true}),decisionReason],
 describe:row=>portalPerson(row.data.person)?.name||'Assegnazione',
 beforeCreate(data,state){
  const patch=orgAssignmentPatch(data,state),current=orgCheckVersion(state,data.person,data.date,patch);
  if(!Object.keys(patch).some(k=>patch[k]!==current[k]))throw Error('Indica almeno una variazione rispetto alla situazione alla decorrenza.');
  orgCheckHierarchy(state,data.person,data.date,patch);
  data.original=Object.fromEntries(Object.keys(patch).map(k=>[k,current[k]]));
 },
 steps:[step('Bozza','Confermata','Conferma assegnazione',['hr'],{apply(row,_,state){
  const d=row.data,patch=orgAssignmentPatch(d,state);
  orgCheckVersion(state,d.person,d.date,patch,d.original);orgCheckHierarchy(state,d.person,d.date,patch);
  d.assignment=patch;
 }}),step('Bozza','Annullata','Annulla proposta',['hr'])]
});
const orgArchivePosition=suiteWorkflows.get('posizioni').steps.find(t=>t.to==='Archiviata');
orgArchivePosition.apply=(row,_,state)=>{
 const versions=orgVersions(state),today=orgAsOf();
 const relevant=[today,...versions.filter(v=>v.date>today).map(v=>v.date)];
 if(relevant.some(day=>orgRoster(day,versions).some(p=>p.positionId===row.id)))throw Error('La posizione ha assegnazioni attuali o future. Riassegna le persone prima di archiviarla.');
};

const orgLinks=(items)=>`<div class="portal-actions">${items.map(([href,label])=>`<a class="outline" href="${href}">${portalEscape(label)}</a>`).join('')}</div>`;
const orgFields=items=>`<dl class="portal-fields">${items.map(([k,v])=>`<div><dt>${portalEscape(k)}</dt><dd>${portalEscape(v??'—')}</dd></div>`).join('')}</dl>`;
const orgPersonLink=(p)=>`<a class="portal-inline-link" href="#persone/directory/${portalEscape(p.id)}">${portalEscape(p.name)}</a>`;
const orgDateMemory=new Map();
function orgAsOfInput(id,date){
 return `<label class="portal-search">Situazione al<input type="date" data-org-as-of="${portalEscape(id)}" min="${orgStart}" value="${portalEscape(date)}"></label>`;
}
document.addEventListener('change',event=>{
 const control=event.target.closest('[data-org-as-of]');
 if(!control)return;
 if(!orgValidDate(control.value)){control.setCustomValidity('Scegli una data dal 1 settembre 2026.');control.reportValidity();control.setCustomValidity('');return;}
 orgDateMemory.set(control.dataset.orgAsOf,control.value);render();
 document.querySelector('[data-org-as-of]')?.focus({preventScroll:true});
});
const orgPrivateFields=[field('personalEmail','E-mail personale','email',{optional:true}),field('phone','Telefono personale','tel',{optional:true}),field('emergencyName','Referente di emergenza','text',{optional:true}),field('emergencyPhone','Telefono di emergenza','tel',{optional:true})];
function orgSaveContacts(state,values,revision){
 if(role!=='employee')throw Error('I recapiti personali si modificano dal proprio profilo.');
 const current=state.preferences.personalContacts?.francesco||{};
 if((current.revision||0)!==revision)throw Error('I recapiti sono stati aggiornati. Riapri il modulo per confrontarli.');
 if(values.personalEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.personalEmail))throw Error('Inserisci un indirizzo e-mail valido.');
 for(const number of [values.phone,values.emergencyPhone])if(number&&!/^\+?[\d ()-]{6,30}$/.test(number))throw Error('Controlla il numero di telefono.');
 if(Boolean(values.emergencyName)!==Boolean(values.emergencyPhone))throw Error('Compila insieme nome e telefono del contatto di emergenza.');
 (state.preferences.personalContacts||={}).francesco={...values,revision:revision+1,at:demoNow()};
 addSuiteEvent(state,'dati-personali','francesco','Aggiornamento recapiti personali');
 return {message:'Recapiti personali salvati.'};
}
suiteCommand('org-contacts',()=>{
 if(role!=='employee')return;
 const previous=readSuite().preferences.personalContacts?.francesco||{};
 openSuiteDialog('Modifica recapiti personali',orgPrivateFields.map(f=>inputMarkup(f,previous[f.id])).join(''),'Salva recapiti',form=>{
  const values=parseSuiteFields(form,orgPrivateFields);
  return suiteCommit(state=>orgSaveContacts(state,values,previous.revision||0));
 });
});
defineScreen('dati-personali','02','Dati personali',['employee'],()=>{
 const contact=readSuite().preferences.personalContacts?.francesco||{};
 const shared=orgPersonAt('francesco');
 return specialPanel('Recapiti personali',orgFields(orgPrivateFields.map(f=>[f.label,contact[f.id]]))+
  (contact.at?`<p class="portal-muted">Ultimo aggiornamento · ${portalLabelDate(contact.at)}</p>`:'<p class="portal-muted">Puoi aggiungere un recapito personale e un referente di emergenza.</p>'),specialButton('Modifica recapiti','org-contacts','','primary'))+
  specialPanel('Dati di lavoro',orgFields([['Contatto aziendale',shared.contact],['Sede',shared.location],['Qualifica',shared.job]])+orgLinks([['#moduli/rettifiche','Rettifiche dei dati'],['#moduli/rapporto','Rapporto e storico']]));
});
function orgEmployment(personId){
 if(role==='employee'&&personId&&personId!=='francesco')return suiteNoAccess();
 if(!['employee','hr'].includes(role))return suiteNoAccess();
 const id=personId||'francesco',state=readSuite(),versions=orgVersions(state);
 const date=orgDateMemory.get(id)||orgAsOf(),p=orgPersonAt(id,date,versions);
 if(!p)return portalEmpty('Il rapporto richiesto non è disponibile.');
 const manager=p.manager?portalPerson(p.manager):null;
 const events=versions.filter(v=>v.person===id);
 const entries=[{date:orgStart,action:'Apertura rapporto',fields:'Fonte anagrafica iniziale'},...events.map(v=>({date:v.date,action:v.from==='rettifiche'?'Rettifica accolta':'Assegnazione confermata',fields:Object.entries(v.patch).filter(([k])=>k!=='positionId').map(([k,val])=>orgWorkFields[k]+' · '+(k==='manager'?(portalPerson(val)?.name||'Nessuno'):(val||'—'))).join(' / ')}))];
 const updated=events.filter(v=>v.date<=date).at(-1)?.date||orgStart;
 const links=role==='employee'? [['#moduli/dati-personali','I miei recapiti'],['#moduli/rettifiche','Richiedi una rettifica'],['#documenti/personali/contract','Contratto di lavoro']]:[['#moduli/struttura','Assegnazioni organizzative'],['#moduli/rettifiche','Rettifiche da verificare']];
 return specialPanel(p.name,orgAsOfInput(id,date)+orgFields([['Entità legale',p.entity],['Team',p.team],['Qualifica',p.job],['Livello',p.level],['Responsabile',manager?.name],['Sede',p.location],['Orario',p.workHours+' ore settimanali'],['Contatto aziendale',p.contact],['Fonte','Anagrafica del portale'],['Decorrenza dell’ultimo aggiornamento',portalDate(updated)]])+orgLinks(links))+
  specialPanel('Storico del rapporto',suiteTable('Storico del rapporto',['Decorrenza','Variazione','Dettaglio'],entries.toReversed().map(e=>[portalDate(e.date)+(e.date>orgAsOf()?' · programmata':''),portalEscape(e.action),portalEscape(e.fields)])));
}
Object.assign(suiteSpecial.get('rapporto'),{view:['employee','hr'],draw:orgEmployment});

function orgPublicDirectory(){
 if(!staff.includes(role))return suiteNoAccess();
 const roster=orgRoster(orgAsOf(),orgVersions(readSuite())).sort((a,b)=>a.name.localeCompare(b.name,'it'));
 const options=(key,any)=>`<option value="">${any}</option>`+[...new Set(roster.map(p=>p[key]))].sort().map(v=>`<option>${portalEscape(v)}</option>`).join('');
 const destinations=role==='employee'?[['#moduli/dati-personali','I miei recapiti'],['#moduli/rapporto','Il mio rapporto']]:role==='hr'?[['#moduli/struttura','Assegnazioni organizzative'],['#moduli/posizioni','Posizioni e livelli'],['#moduli/rettifiche','Rettifiche dei dati']]:[];
 return `<section class="panel"><div class="section-line"><h2>Directory</h2>${portalBadge(roster.length+' persone')}</div>
 <div class="portal-filters">${portalSearch('Cerca colleghi','Nome, ruolo o competenza')}
 <label>Team<select data-people-filter="team">${options('team','Tutti')}</select></label><label>Sede<select data-people-filter="location">${options('location','Tutte')}</select></label></div>
 <div class="desktop-table-scroll"><table class="desktop-record-table tv-directory-table" aria-label="Directory">
 <thead><tr><th>Persona</th><th>Team</th><th>Sede</th><th><span class="sr-only">Dettaglio</span></th></tr></thead>
 <tbody>${roster.map(p=>{
  const href='#persone/directory/'+encodeURIComponent(p.id);
  return `<tr data-people-result data-team="${portalEscape(p.team)}" data-location="${portalEscape(p.location)}" data-match="${portalEscape([p.name,p.job,p.team,p.location,...p.skills].join(' '))}">
  <td><a class="desktop-record-name" href="${href}">${portalAvatar(p)}<span><strong>${portalEscape(p.name)}</strong><small>${portalEscape(p.job)}</small></span></a></td>
  <td>${portalEscape(p.team)}</td><td>${portalEscape(p.location)}</td><td>${icon('chevron')}</td></tr>`;
 }).join('')}</tbody></table></div>
 <p class="portal-empty" data-people-no-results hidden>Nessun collega corrisponde ai filtri.</p></section>`+(destinations.length?orgLinks(destinations):'');
}
function orgPublicPerson(raw){
 if(!staff.includes(role))return suiteNoAccess();
 const versions=orgVersions(readSuite()),p=raw&&orgPersonAt(raw.id,orgAsOf(),versions);
 if(!p)return portalEmpty('Scheda collega non disponibile.');
 const reports=orgRoster(orgAsOf(),versions).filter(r=>r.manager===p.id),manager=p.manager&&portalPerson(p.manager);
 const links=[];
 if(role==='hr'||role==='employee'&&p.id==='francesco')links.push(['#moduli/rapporto/'+p.id,'Rapporto e storico']);
 return portalBack('persone/directory','Torna alla directory')+specialPanel(p.name,orgFields([['Qualifica',p.job],['Team',p.team],['Sede',p.location],['Entità legale',p.entity],['Contatto aziendale',p.contact]])+
  (manager?`<p>Responsabile · ${orgPersonLink(manager)}</p>`:'')+`<h3>Competenze</h3><div class="portal-badges">${p.skills.map(s=>portalBadge(s)).join('')}</div>`+
  (reports.length?'<h3>Riporti diretti</h3>'+suiteList(reports.map(orgPersonLink)):'')+(links.length?orgLinks(links):''));
}
function orgChartNode(person,current,reports){
 const selected=person.id===current.id;
 return `<a class="tv-org-node ${unitClass(person.team)}" href="#persone/organigramma/${portalEscape(person.id)}" ${selected?'aria-current="true"':''}>
  ${portalAvatar(person)}<span class="tv-org-node-name"><strong>${portalEscape(person.name)}</strong><small>${portalEscape(person.job)}</small><small class="tv-org-unit">${portalEscape(person.team)} · ${portalEscape(person.level||'Consultant')}</small></span>
  ${reports?'<span class="tv-org-count" aria-label="'+reports+' riporti diretti">'+reports+'</span>':''}</a>`;
}
function orgPublicChart(id){
 if(!staff.includes(role))return suiteNoAccess();
 const date=orgDateMemory.get('chart')||orgAsOf();
 const roster=orgRoster(date,orgVersions(readSuite()));
 const people=new Map(roster.map(person=>[person.id,person]));
 if(!id){
  const executives=roster.filter(p=>['ceo','cto','cfo'].includes(p.id));
  const top='<div class="tv-company-top tv-bu-corporate"><h3>Direzione aziendale</h3><div class="tv-company-root">'+executives.filter(p=>p.id==='ceo').map(p=>orgChartNode(p,{id:''},roster.filter(r=>r.manager===p.id).length)).join('')+'</div><div class="tv-company-executives">'+executives.filter(p=>p.id!=='ceo').map(p=>orgChartNode(p,{id:''},roster.filter(r=>r.manager===p.id).length)).join('')+'</div></div>';
  const shared=roster.filter(p=>!businessUnits.some(([unit])=>unit===p.team)&&!executives.includes(p));
  const support=shared.length?'<section class="tv-company-support"><h3>Funzioni aziendali condivise</h3><div class="tv-company-executives">'+shared.map(p=>orgChartNode(p,{id:''},roster.filter(r=>r.manager===p.id).length)).join('')+'</div></section>':'';
  const tools='<div class="tv-org-toolbar">'+orgAsOfInput('chart',date)+'<label>Vai a una persona<select data-org-person><option value="">Seleziona un collega</option>'+roster.map(p=>'<option value="'+portalEscape(p.id)+'">'+portalEscape(p.name)+'</option>').join('')+'</select></label></div>';
  return specialPanel('Organigramma per business unit',tools+'<p class="portal-muted">Livelli dall’alto verso il basso. Apri una persona per esplorare responsabile e riporti diretti.</p><div class="tv-company-chart">'+top+companyUnitLanes(roster)+support+'</div>',role==='hr'?suiteLink('struttura','Gestisci assegnazioni'):'');
 }
 const current=people.get(id)||people.get(people.get('francesco')?.manager)||people.get('francesco')||roster[0];
 if(!current)return specialPanel('Organigramma',portalEmpty('Nessuna persona alla data selezionata.'));
 const reports=person=>roster.filter(item=>item.manager===person.id);
 const node=person=>orgChartNode(person,current,reports(person).length);
 const ancestors=[];
 const seen=new Set([current.id]);
 for(let parent=people.get(current.manager);parent&&!seen.has(parent.id);parent=people.get(parent.manager)){
  ancestors.unshift(parent);
  seen.add(parent.id);
 }
 const children=reports(current);
 const tools=`<div class="tv-org-toolbar"><label>Vai a una persona<select data-org-person>
  ${[...roster].sort((a,b)=>a.name.localeCompare(b.name,'it')).map(person=>`<option value="${portalEscape(person.id)}" ${person.id===current.id?'selected':''}>${portalEscape(person.name)}</option>`).join('')}
 </select></label>${orgAsOfInput('chart',date)}<a class="outline" href="#persone/directory/${portalEscape(current.id)}">Apri scheda persona</a></div>`;
 const tree=`<div class="tv-org-tree" aria-label="Gerarchia di ${portalEscape(current.name)}">
  ${ancestors.length?`<h3>Linea gerarchica</h3><div class="tv-org-ancestors">${ancestors.map(node).join('')}</div>`:''}
  <div class="tv-org-current">${node(current)}</div>
  ${children.length?`<div class="tv-org-branch"><h3>Riporti diretti <span>${children.length}</span></h3><div class="tv-org-children">${children.map(node).join('')}</div></div>`:
   '<p class="tv-org-leaf">Nessun riporto diretto</p>'}
 </div>`;
 return specialPanel('Organigramma',portalBack('persone/organigramma','Torna alla struttura aziendale')+tools+tree,role==='hr'?suiteLink('struttura','Gestisci assegnazioni'):'');
}
document.addEventListener('change',event=>{
 if(event.target.matches('[data-org-person]'))location.hash='persone/organigramma/'+encodeURIComponent(event.target.value);
});
// These three presenters are called by the original Persone tabs and keep their existing routes.
directory=orgPublicDirectory;
showPerson=orgPublicPerson;
orgChart=orgPublicChart;
