const paths={home:'m3 10 9-7 9 7v10H3z M9 20v-7h6v7',clock:'M12 8v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2',receipt:'M5 3h14v18l-3-2-4 2-4-2-3 2z M9 7h6 M9 11h6 M9 15h3',briefcase:'M3 7h18v13H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3',users:'M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3 M13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 3a4 4 0 0 1 0 8 M22 21v-3a4 4 0 0 0-3-4',check:'m5 12 4 4L19 6',checklist:'M8 5h13 M8 12h13 M8 19h13 M2 5h1 M2 12h1 M2 19h1',file:'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h6',growth:'M4 20V4 M4 20h17 M7 15l5-6 4 3 5-8',help:'M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 18h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',close:'m6 6 12 12 M6 18 18 6',arrow:'M5 12h14 m-5-5 5 5-5 5',chevron:'m9 5 7 7-7 7',plus:'M12 5v14 M5 12h14',book:'M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1z M12 5v15',settings:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6',cup:'M6 3h12v5a6 6 0 0 1-12 0z M6 5H2v3a4 4 0 0 0 5 4 M18 5h4v3a4 4 0 0 1-5 4 M12 14v6 M7 21h10'};
function icon(n){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]||paths.file}"/></svg>`}
function hydrate(){document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))}
let role='employee',page='home',section='',detail='',filter='all';
const nav=[['','home','home','Home'],['Il mio lavoro','timesheet','clock','Timesheet'],['','presenze','check','Presenze'],['','assenze','calendar','Assenze'],['','spese','receipt','Spese e trasferte'],['','commesse','briefcase','Commesse'],['In azienda','persone','users','Persone'],['','documenti','file','Documenti'],['','crescita','growth','Crescita e obiettivi'],['','servizi','help','Servizi e supporto'],['','moduli','book','Moduli']];
function renderNav(){document.querySelector('#nav').innerHTML=nav.filter(([,target])=>canOpenBase(target)).map(([group,key,i,label])=>`${group?`<p>${group}</p>`:''}<a href="#${key}" class="${key===page?'active':''}" ${key===page?'aria-current="page"':''}>${icon(i)}<span>${label}</span></a>`).join('')+(role==='manager'?`<p>Il mio team</p><a href="#approvazioni" class="${page==='approvazioni'?'active':''}" ${page==='approvazioni'?'aria-current="page"':''}>${icon('checklist')}<span>Approvazioni</span><span class="nav-count">${pendingReviewCount()}</span></a>`:'')}
const requests=[{name:'Giulia Rossi',initials:'GR',type:'Ferie',detail:'30 novembre – 4 dicembre · 5 giorni',status:'In attesa'},{name:'Luca Bianchi',initials:'LB',type:'Nota spese',detail:'Trasferta Milano · 86,50 €',status:'In attesa'},{name:'Marco Conti',initials:'MC',type:'Timesheet',detail:'1–15 novembre 2026 · 80 ore',status:'In attesa'}];
function heading(title,sub,extra=''){return `<div class="intro"><div><h1>${title}</h1><p>${sub}</p></div>${extra||'<span class="date">Mercoledì 18 novembre 2026</span>'}</div>`}
function actionRow(i,color,title,sub,end,href){return `<a class="action-row" href="#${href}"><span class="icon-tile ${color}">${icon(i)}</span><span class="row-content"><strong>${title}</strong><small>${sub}</small></span><span class="row-tail">${end}${icon('chevron')}</span></a>`}
function agenda(){return `<section class="panel"><div class="section-line"><h2>In arrivo</h2>${icon('calendar')}</div><div class="calendar-event"><div class="date-box"><small>NOV</small><strong>20</strong></div><div><h3>Il tuo permesso</h3><p>15:00 – 17:00 · Approvato</p></div></div><div class="calendar-event"><div class="date-box"><small>NOV</small><strong>30</strong></div><div><h3>Chiusura quindicina</h3><p>Completa ore e note prima dell’invio</p></div></div></section>`}
function managerHome(){let pending=pendingReviewCount(),review=TimeVision.reviewRequests().filter(r=>r.status==='In approvazione');return `${heading('Il tuo team, a colpo d’occhio.','Le decisioni da prendere e le persone da accompagnare.')}<div class="dashboard"><div class="stack"><section class="period"><div class="section-line"><span>Il mio team · Business Central</span><span class="badge pink">${pending} da gestire</span></div><h2>${pending?'Ci sono richieste che aspettano te.':'Tutto aggiornato, grazie.'}</h2><p>Ferie, spese e Timesheet raccolti in un unico punto.</p><div class="team-strip"><div><strong>${portalPeople.filter(person=>person.team==='Business Central').length}</strong><small>Persone nel team</small></div><div><strong>${requests.filter(r=>r.status==='In attesa').length}</strong><small>Richieste di esempio</small></div><div><strong>${review.length}</strong><small>Richieste dal portale</small></div></div></section><section class="panel"><div class="section-line"><h2>In attesa del tuo controllo</h2><a class="text-link" href="#approvazioni">Vedi tutte ${icon('arrow')}</a></div><div class="rows">${review.slice(0,2).map(r=>actionRow('checklist','','Francesco Urilli · '+r.type,r.summary,portalBadge(r.status,'amber'),'approvazioni/'+r.kind+'/'+r.id)).join('')}${requests.filter(r=>r.status==='In attesa').map(r=>actionRow(r.type==='Ferie'?'calendar':r.type==='Timesheet'?'clock':'receipt','pink',r.name+' · '+r.type,r.detail,'<span class="badge amber">In attesa</span>','approvazioni')).join('')||'<p class="page-info">Non ci sono richieste in attesa.</p>'}</div></section><section class="panel"><h2>Questa settimana nel team</h2><div class="rows">${actionRow('calendar','green','Giulia Rossi · Ferie','19–20 novembre · 2 giorni','<span class="badge green">Approvato</span>','persone')}${actionRow('book','','Benvenuta, Sara','Onboarding · 4 di 6 attività completate','','persone')}</div></section></div><div class="stack"><section class="panel"><h2>Priorità del team</h2><div class="rows">${actionRow('clock','orange',pending+' richieste da verificare','Ferie, quindicine e commesse','','approvazioni')}${actionRow('growth','pink','Un incontro da preparare','Feedback e obiettivi · Luca Bianchi','','moduli/feedback')}</div></section>${agenda()}<a class="quick" href="#home" id="personal-view">${icon('home')}Vai alla mia Home personale ${icon('arrow')}</a></div></div>`}
function pendingReviewCount(){return requests.filter(r=>r.status==='In attesa').length+TimeVision.reviewRequests().filter(r=>r.status==='In approvazione').length;}
function approvals(){if(section&&detail)return reviewDetail(section,detail);let rows=requests.filter(r=>filter==='all'||r.status==='In attesa');return `${heading('Approvazioni','Controlla i dettagli prima di decidere. Le azioni sono simulate.')}<div class="filterbar"><button data-filter="all" class="${filter==='all'?'selected':''}">Tutte</button><button data-filter="pending" class="${filter==='pending'?'selected':''}">In attesa</button></div><section class="panel"><div class="table-wrap"><table><thead><tr><th>Persona</th><th>Richiesta</th><th>Dettaglio</th><th>Stato</th><th>Azione demo</th></tr></thead><tbody>${rows.map(r=>`<tr><td><span class="inline-person"><span class="avatar">${r.initials}</span>${r.name}</span></td><td>${r.type}</td><td>${r.detail}</td><td><span class="badge ${r.status==='Approvato'?'green':'amber'}">${r.status}</span></td><td>${r.status==='In attesa'?`<button class="outline" data-approve="${requests.indexOf(r)}">Simula approvazione</button>`:'Completata'}</td></tr>`).join('')||'<tr><td colspan="5">Nessuna richiesta in attesa.</td></tr>'}</tbody></table></div></section><p class="page-info">Le tre richieste del team sono esempi. Le richieste sotto provengono dai flussi locali del portale.</p>${reviewList()}`}
function reviewList(){
 const rows=TimeVision.reviewRequests().filter(row=>filter==='all'||row.status==='In approvazione');
 return `<section class="panel portal-reviews"><h2>Richieste dal portale</h2>${rows.length?portalRows(rows.map(row=>actionRow('checklist','',portalEscape(row.type),portalEscape(row.summary),portalBadge(row.status,row.status==='In approvazione'?'amber':''),'approvazioni/'+row.kind+'/'+row.id))):portalEmpty('Nessuna richiesta in questa vista.')}</section>`;
}
function reviewDetail(kind,id){
 const row=TimeVision.reviewRequests().find(item=>item.kind===kind&&item.id===id);
 return `${heading('Dettaglio richiesta','Vista Responsabile · dati locali')}${portalBack('approvazioni','Torna alle approvazioni')}${row?`<section class="panel portal-detail">
 <div class="section-line"><h2>${portalEscape(row.type)}</h2>${portalBadge(row.status,row.status==='In approvazione'?'amber':'')}</div>
 <p>Francesco Urilli · ${portalEscape(row.summary)}</p>${row.note?`<p class="portal-preserve">${portalEscape(row.note)}</p>`:''}
 ${row.reason?`<p>Motivo della decisione · ${portalEscape(row.reason)}</p>`:''}
 ${row.status==='In approvazione'?`<div class="portal-actions"><button type="button" class="primary" data-review-decision="approve">Approva</button><button type="button" class="outline" data-review-decision="reject">Respingi</button></div>`:''}</section>`:portalEmpty('La richiesta non è disponibile.')}`;
}

function render(){
 renderNav();
 const permitted=canOpenBase(page,section);
 const view=!permitted?suiteNoAccess():page==='home'?(role==='manager'?managerHome():role==='employee'?employeeHome():workspaceHome())
  :page==='approvazioni'?(role==='manager'?approvals():heading('Approvazioni','Disponibile nella vista Responsabile.'))
  :page==='statistiche'?chargeabilityPage()
  :peoplePages[page]?.(section,detail);
 document.querySelector('#main').innerHTML=(view||'')+(permitted?suitePageLinks(page,section):'');
 hydrate();
}
function route(){
 [page,section='',detail='']=location.hash.slice(1).split('/');
 const pages=[...nav.map(n=>n[1]),'approvazioni','supporto','impostazioni','profilo','statistiche'];
 if(!pages.includes(page))page='home';
 render();
}
document.querySelector('#role').addEventListener('change',event=>{
 role=event.target.value;
 peopleAnnounce('');
 if(suiteDialog.open)suiteDialog.close();
 if(peopleDialog.open)peopleDialog.close();
 if(page==='moduli'||page==='servizi'&&canOpenBase('servizi',section)||location.hash==='#home')render();
 else location.hash='home';
});
document.addEventListener('click',event=>{
 const control=event.target.closest('[data-page],[data-approve],[data-filter],#personal-view');
 if(!control)return;
 const {page:target,approve,filter:nextFilter}=control.dataset;
 if(target)location.hash=target;
 if(approve!==undefined)decidePreviewRequest(Number(approve));
 if(nextFilter){filter=nextFilter;render();}
 if(control.id==='personal-view'){role='employee';document.querySelector('#role').value=role;render();}
});
function decidePreviewRequest(index){
 requests[index].status='Approvato';
 render();
}
document.addEventListener('click',event=>{
 const decision=event.target.closest('[data-review-decision]')?.dataset.reviewDecision;
 if(role!=='manager' || !decision || page!=='approvazioni')return;
 const kind=section,id=detail,approve=decision==='approve';
 showPeopleForm(approve?'Conferma approvazione':'Motiva il rifiuto',approve?'<p class="portal-muted">La decisione aggiorna la richiesta nei dati locali del portale.</p>':'<label>Motivo<textarea name="reason" rows="4" required maxlength="500"></textarea></label>',
  approve?'Conferma approvazione':'Conferma rifiuto',form=>{
   if(role!=='manager')throw Error('Passa alla vista Responsabile.');
   TimeVision.decideReview(kind,id,approve,form.get('reason')||'');
   return {message:approve?'Richiesta approvata.':'Richiesta respinta.'};
  });
});
document.querySelector('#close-notice').onclick=()=>document.querySelector('#notice').close();
window.addEventListener('hashchange',route);
