// The module renders in the same document. One store and validation engine;
// no iframe, external navigation, or API connection to the production systems.
const previewRender = render;
const originalHeading = heading;
heading = (title,sub,extra='') => originalHeading(title,sub,extra||`<span class="date">${new Date(TimeVision.today+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span>`);
function employeeHome(){
 const p=TimeVision.period(TimeVision.today),db=TimeVision.snapshot(),pct=Math.min(100,Math.round(p.recorded/(p.expected||1)*100));
 const pending=db.absences.filter(x=>x.status==='In approvazione').length;
 const drafts=db.expenses.filter(x=>x.status==='Bozza').length;
 const missing=p.missingNotes.length;
 const headline=p.sent?({'Elaborato':'Quindicina elaborata','In approvazione':'Quindicina inviata','Approvato':'Quindicina approvata','In errore':'Quindicina da verificare','Stornato':'Quindicina stornata'}[p.status]||p.status):p.missing?`Ti mancano ${p.missing} ore.`:missing?'Completa le note delle attività.':'La quindicina è pronta per l’invio.';
 const cta=p.sent?'Visualizza quindicina':p.missing?'Completa il Timesheet':missing?'Completa le note':'Controlla e invia';
 const period=`<section class="period"><div class="section-line"><span>Timesheet · ${p.label}</span><span class="badge">${p.status}</span></div><h2>${headline}</h2><p>${p.complete} di ${p.working} giorni completi.${missing?` ${missing} attività senza nota.`:''}</p><div class="period-bottom"><div class="progress-wrap"><div class="progress-label"><span>${p.recorded} di ${p.expected} ore registrate</span><span>${pct}%</span></div><div class="progress" role="progressbar" aria-label="Ore registrate nella quindicina" aria-valuemin="0" aria-valuemax="${p.expected}" aria-valuenow="${p.recorded}"><span style="width:${pct}%"></span></div></div><a class="primary" href="#timesheet" data-review-period>${cta} ${icon('arrow')}</a></div></section>`;
 const rows=`<section class="panel home-watch"><div class="section-line"><h2>Da tenere d’occhio</h2><span class="badge">Le tue richieste</span></div><div class="rows">${actionRow('receipt','',drafts?`${drafts} ${drafts===1?'spesa da completare':'spese da completare'}`:'Nessuna spesa in bozza','Le bozze restano salvate mentre cambi pagina',`<span class="badge">${drafts} bozze</span>`,'spese')}${actionRow('calendar','',pending?`${pending} ${pending===1?'richiesta di assenza':'richieste di assenza'} in attesa`:'Richieste di assenza aggiornate','Controlla esiti, ferie e permessi',`<span class="badge amber">${pending} in attesa</span>`,'assenze')}${actionRow('briefcase','','Le tue commesse','Clienti e progetti per registrare le attività',`<span class="badge pink">${db.permissions.filter(x=>x.status==='Attiva').length} attive</span>`,'commesse')}</div></section>`;
 const done=portalOnboarding.filter(item=>onboardingComplete(item)).length;
 const unread=portalDocuments.filter(doc=>doc.action&&!peopleStore.documents[doc.id]);
 const actions=`<section class="panel home-todo"><h2>Da fare in azienda</h2><div class="rows">
 ${actionRow('checklist','','Il mio onboarding',`${done} di ${portalOnboarding.length} attività completate`,'','persone/onboarding')}
 ${unread.map(doc=>actionRow('file','',doc.title,doc.action==='read'?'Presa visione richiesta':'Conferma di consegna richiesta','','documenti/'+doc.tab+'/'+doc.id)).join('')}
 </div></section>`;
 const news=`<section class="panel home-news"><h2>Community</h2><div class="rows">${actionRow('users','',portalEvent.title,`${portalDate(portalEvent.date)} · ${portalEvent.time}`,peopleStore.eventAttendance?portalBadge('Confermato','green'):'','persone/community')}</div></section>`;
 const quick=`<section class="home-quick"><h2 class="section-heading">Azioni rapide</h2><div class="quick-grid"><a class="quick" href="#assenze">${icon('calendar')}Richiedi un’assenza</a><a class="quick" href="#spese">${icon('receipt')}Registra una spesa</a><a class="quick" href="#servizi/ticket">${icon('help')}Chiedi supporto</a></div></section>`;
 return `${heading('Ciao Francesco,','Timesheet, richieste e attività da completare.')}<div class="dashboard employee-dashboard">
 <div class="stack">${period}${rows}${actions}${quick}</div><div class="stack">${chargeability()}${liveAgenda(db,p)}${news}</div></div>`;
}
function liveAgenda(db,p){
 const absences=db.absences.filter(item=>item.status==='Approvata'&&(item.to||item.from)>=TimeVision.today)
  .sort((a,b)=>a.from.localeCompare(b.from)).slice(0,2)
  .map(item=>({date:item.from,title:item.type==='Ferie'?'Le tue ferie':'Il tuo permesso',
   description:(item.type==='Ferie'?'Giornata intera':`${item.start} – ${item.end}`)+' · Approvato'}));
 const deadline={date:p.end,title:'Chiusura quindicina',description:'Completa ore e note prima dell’invio'};
 const events=(p.sent?absences:[...absences,deadline]).sort((a,b)=>a.date.localeCompare(b.date));
 return `<section class="panel home-agenda"><div class="section-line"><h2>In arrivo</h2>${icon('calendar')}</div>
 ${events.map(event=>`<div class="calendar-event"><div class="date-box"><small>${new Date(event.date+'T12:00:00').toLocaleDateString('it-IT',{month:'short'}).toUpperCase()}</small><strong>${Number(event.date.slice(8))}</strong></div><div><h3>${event.title}</h3><p>${portalEscape(event.description)}</p></div></div>`).join('')||portalEmpty('Nessuna scadenza in calendario.')}</section>`;
}
const timeVisionRoutes={timesheet:'timesheet',spese:'expenses',assenze:'absences',commesse:'permissions',impostazioni:'settings',profilo:'profile',supporto:'support'};
function workspaceHref(target,day='',review=false){
 const query=new URLSearchParams();
 if(day&&/^\d{4}-\d{2}-\d{2}$/.test(day))query.set('day',day);
 if(review)query.set('review','1');
 return '../index.html'+(query.size?'?'+query:'')+'#'+timeVisionRoutes[target];
}
render=function(){
 const settings=TimeVision.snapshot().settings;
 const dark=settings.appearance?settings.appearance==='dark'||settings.appearance==='system'&&matchMedia('(prefers-color-scheme: dark)').matches
  :typeof settings.darkMode==='boolean'?settings.darkMode:matchMedia('(prefers-color-scheme: dark)').matches;
 document.body.classList.toggle('portal-dark',dark);
 if(Object.hasOwn(timeVisionRoutes,page)&&canOpenBase(page,section)){
  location.replace(workspaceHref(page,section));return;
 }
 showSuiteIdentity();
 previewRender();
 for(const link of document.querySelectorAll('a[href^="#"]')){
  const [target,day]=link.getAttribute('href').slice(1).split('/');
  if(Object.hasOwn(timeVisionRoutes,target))link.href=workspaceHref(target,day,link.hasAttribute('data-review-period'));
 }
 document.querySelectorAll('#nav a').forEach(link=>{
  link.setAttribute('aria-label',link.querySelector('span')?.textContent||link.textContent);link.title=link.getAttribute('aria-label');
 });
};
const navFooter=document.querySelector('.sidebar-bottom');
navFooter.insertAdjacentHTML('afterbegin','<button data-page="impostazioni">'+icon('settings')+'Impostazioni</button>');
const identity=navFooter.querySelector('.identity');
identity.tabIndex=0;
identity.setAttribute('role','link');
identity.onclick=()=>{if(role==='employee')location.href=workspaceHref('profilo');else location.hash='home';};
identity.onkeydown=event=>{if(event.key==='Enter')identity.onclick();};
window.addEventListener('timevision:change',()=>{if(page==='home'||page==='statistiche')render();});
document.querySelector('#notifications').onclick=()=>{
 if(!staff.includes(role))return;
 const dialog=document.querySelector('#notice');
 dialog.querySelectorAll('.notice-item').forEach(item=>item.remove());
 const notices=localNotifications().filter(item=>!item.read).slice(0,4).map(item=>
  `<div class="notice-item"><a href="${item.href}">${portalEscape(item.title)}</a><small>${portalLabelDate(item.at)}</small></div>`);
 if(role==='employee')notices.push(...TimeVision.snapshot().absences.filter(item=>item.status==='Approvata').slice(0,2).map(item=>
  `<div class="notice-item"><a href="#assenze">${item.type==='Ferie'?'Ferie approvate':'Permesso approvato'}</a><small>${portalDate(item.from)}</small></div>`));
 dialog.insertAdjacentHTML('beforeend',notices.join('')+'<div class="notice-item"><a class="text-link" href="#moduli/notifiche">Apri centro notifiche</a></div>');
 dialog.showModal();
};
document.querySelector('#notice').addEventListener('click',event=>{if(event.target.closest('a'))document.querySelector('#notice').close();});
initializeSuiteControls();
route();
