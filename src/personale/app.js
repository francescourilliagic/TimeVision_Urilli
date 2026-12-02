const paths={home:'m3 10 9-7 9 7v10H3z M9 20v-7h6v7',clock:'M12 8v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2',receipt:'M5 3h14v18l-3-2-4 2-4-2-3 2z M9 7h6 M9 11h6 M9 15h3',briefcase:'M3 7h18v13H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3',users:'M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3 M13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 3a4 4 0 0 1 0 8 M22 21v-3a4 4 0 0 0-3-4',check:'m5 12 4 4L19 6',checklist:'M8 5h13 M8 12h13 M8 19h13 M2 5h1 M2 12h1 M2 19h1',file:'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h6',growth:'M4 20V4 M4 20h17 M7 15l5-6 4 3 5-8',help:'M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 18h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',close:'m6 6 12 12 M6 18 18 6',arrow:'M5 12h14 m-5-5 5 5-5 5',chevron:'m9 5 7 7-7 7',plus:'M12 5v14 M5 12h14',book:'M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1z M12 5v15',settings:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6',cup:'M6 3h12v5a6 6 0 0 1-12 0z M6 5H2v3a4 4 0 0 0 5 4 M18 5h4v3a4 4 0 0 1-5 4 M12 14v6 M7 21h10'};
function icon(n){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]||paths.file}"/></svg>`}
function hydrate(){document.querySelectorAll('.tv-hr [data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))}
let role='employee',page='home',section='',detail='',filter='all';

function heading(title,sub='',extra=''){
 return `<header class="intro"><div><h1>${title}</h1>${sub?'<p>'+sub+'</p>':''}</div>${extra}</header>`;
}
function actionRow(i,color,title,sub,end,href){return `<a class="action-row" href="#${href}"><span class="icon-tile ${color}">${icon(i)}</span><span class="row-content"><strong>${title}</strong><small>${sub}</small></span><span class="row-tail">${end}${icon('chevron')}</span></a>`}
function reviewList(){
 const rows=TimeVision.reviewRequests().filter(row=>managerBusinessUnit==='Business Central'&&(filter==='all'||row.status==='In approvazione'));
 return `<section class="panel portal-reviews"><h2>Richieste dal portale</h2>${rows.length?portalRows(rows.map(row=>actionRow('checklist','',portalEscape(row.type),portalEscape(row.summary),portalBadge(row.status,row.status==='In approvazione'?'amber':''),'approvazioni/'+row.kind+'/'+row.id))):portalEmpty('Nessuna richiesta in questa vista.')}</section>`;
}
function reviewDetail(kind,id){
 const row=managerBusinessUnit==='Business Central'?TimeVision.reviewRequests().find(item=>item.kind===kind&&item.id===id):null;
 return `${heading('Dettaglio richiesta','Vista Responsabile · dati locali')}${portalBack('approvazioni','Torna alle approvazioni')}${row?`<section class="panel portal-detail">
 <div class="section-line"><h2>${portalEscape(row.type)}</h2>${portalBadge(row.status,row.status==='In approvazione'?'amber':'')}</div>
 <p>Francesco Urilli · ${portalEscape(row.summary)}</p>${row.note?`<p class="portal-preserve">${portalEscape(row.note)}</p>`:''}
 ${row.reviewedAt?'<p>Decisione del responsabile · '+portalLabelDate(row.reviewedAt)+'</p>':''}
 ${row.reason?`<p>Motivo della decisione · ${portalEscape(row.reason)}</p>`:''}
 ${row.status==='In approvazione'?`<div class="portal-actions"><button type="button" class="primary" data-review-decision="approve">Approva</button><button type="button" class="outline" data-review-decision="reject">Respingi</button></div>`:''}</section>`:portalEmpty('La richiesta non è disponibile.')}`;
}

document.addEventListener('click',event=>{
 const decision=event.target.closest('[data-review-decision]')?.dataset.reviewDecision;
 if(role!=='manager' || !decision || page!=='approvazioni')return;
 const kind=section,id=detail,approve=decision==='approve';
 showPeopleForm(approve?'Conferma approvazione':'Motiva il rifiuto',approve?'<p class="portal-muted">La decisione aggiorna la richiesta nei dati locali del portale.</p>':'<label>Motivo<textarea name="reason" rows="4" required maxlength="500"></textarea></label>',
  approve?'Conferma approvazione':'Conferma rifiuto',async form=>{
   if(role!=='manager'||managerBusinessUnit!=='Business Central')throw Error('La richiesta appartiene a un’altra business unit.');
   const save=()=>TimeVision.decideReview(kind,id,approve,form.get('reason')||'');
   await (navigator.locks?.request('timevision-review',save)||Promise.resolve().then(save));
   return {message:approve?'Richiesta approvata.':'Richiesta respinta.'};
  });
});
