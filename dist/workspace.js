const originalWebRender=render;
paths.moon='M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z';
paths.sun='M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0';
languageRows.push(['attività senza nota. Completa le annotazioni prima di inviare la quindicina.','activities without notes. Complete the notes before submitting the period.','Tätigkeiten ohne Notiz. Ergänze die Notizen vor dem Einreichen des Zeitraums.'],['annotazioni mancanti','missing notes','fehlende Notizen'],['Il riepilogo segue l’anno selezionato.','The summary follows the selected year.','Die Übersicht folgt dem ausgewählten Jahr.'],['Il tuo lavoro, a colpo d’occhio.','Your work at a glance.','Deine Arbeit auf einen Blick.'],['Navigazione principale','Main navigation','Hauptnavigation'],['Cambia aspetto','Change appearance','Darstellung ändern'],['Nessun documento da completare.','No documents to complete.','Keine Dokumente zu vervollständigen.']);
languageRows.push(['Automatico (sistema)','Automatic (system)','Automatisch (System)'],['Annotazioni da completare','Notes to complete','Notizen vervollständigen'],['Annotazioni mancanti','Missing notes','Fehlende Notizen'],['Nota mancante','Missing note','Fehlende Notiz'],['Torna al controllo quindicina','Back to period review','Zurück zur Zeitraumprüfung'],['Ambiente dimostrativo · dati locali','Demo environment · local data','Demo-Umgebung · lokale Daten'],['L’invio sarà disponibile quando ore e annotazioni saranno complete.','Submission will be available when hours and notes are complete.','Das Einreichen ist möglich, wenn Stunden und Notizen vollständig sind.']);
let webHistoryPopping=false;
function webRoute(){return ['permissions','settings','text-settings','app-info','demo-settings','notification-settings','support'].includes(screen)?screen:view;}
const routeNames={stats:'Home',timesheet:'Timesheet',expenses:'Spese',absences:'Assenze',profile:'Profilo',permissions:'Abilitazioni commesse',settings:'Impostazioni'};
function webNavigate(route){
 if(['permissions','settings','support','notification-settings','text-settings','app-info','demo-settings'].includes(route)){activateSectionPeriod('profile');view='profile';search='';go(route);}
 else{const next=['stats','timesheet','expenses','absences','profile'].includes(route)?route:'stats';activateSectionPeriod(next);view=next;editId=null;returnToPeriod=false;go('main');}
}
function webWorkSummary(){return '<section id="home-work-summary" class="work-summary"><h2>Commesse e clienti</h2><p class="muted">Lavoro registrato nel '+statYear+'</p>'+[['projects','Commesse'],['clients','Clienti']].map(([kind,label])=>'<button class="action-row" data-work-kind="'+kind+'"><span class="grow"><strong>'+label+'</strong></span><span class="work-count">'+annualWorkRows(kind).length+'</span>'+icon('chevron')+'</button>').join('')+'<p class="work-hint muted">Il riepilogo segue l’anno selezionato.</p></section>';}
function webPerformance(){const container=document.createElement('div');container.innerHTML=statistics();const result=container.querySelector('#home-performance');result.classList.add('performance');return result.outerHTML;}
function desktopHome(){
 const container=document.createElement('div');container.innerHTML=webHomeTemplate;
 container.querySelector('.period-panel').outerHTML=periodHome().replace('period-home home-focus','period-home home-focus web-period-home');
 container.querySelector('.performance').outerHTML=webPerformance();
 const watch=container.querySelector('.watch');watch.innerHTML='<h2>Da tenere d’occhio</h2>'+homeWatch();
 watch.querySelectorAll('.list-link').forEach(row=>row.classList.add('action-row'));
 if(!watch.querySelector('button'))watch.innerHTML+='<p class="muted">Nessun documento da completare.</p>';
 container.querySelector('.work-summary').outerHTML=webWorkSummary();
 return '<div class="tv-home">'+container.innerHTML+'</div>';
}
refreshPerformance=function(){
 const scroller=$('.screen'),top=scroller.scrollTop,container=document.createElement('div');container.innerHTML=webPerformance();
 $('#home-performance')?.replaceWith(container.firstElementChild);
 const summary=$('#home-work-summary');if(summary){const node=document.createElement('div');node.innerHTML=webWorkSummary();summary.replaceWith(node.firstElementChild);}
 enhancePickers();localizeUI($('#app'));scroller.scrollTop=top;
};
function desktopSidebar(){
 const route=screen==='permissions'||draft.kind==='permission'&&screen==='form'?'permissions':['settings','text-settings','app-info','demo-settings','notification-settings','support'].includes(screen)?'settings':view;
 const links=[['stats','home','Home'],['timesheet','clock','Timesheet'],['expenses','receipt','Spese'],['absences','leave','Assenze'],['permissions','briefcase','Abilitazioni commesse'],['settings','settings','Impostazioni']];
 return '<aside class="web-sidebar"><a class="web-brand" href="./"><img src="logo.png" alt=""><strong>TimeVision</strong></a><nav aria-label="Navigazione principale">'+links.map(([id,mark,label])=>'<button aria-label="'+label+'" '+(['permissions','settings'].includes(id)?'data-web-action="'+id+'"':'data-view="'+id+'"')+' class="'+(route===id?'selected':'')+'">'+icon(mark)+'<span>'+label+'</span></button>').join('')+'</nav><div class="web-sidebar-bottom"><button data-web-action="support">'+icon('book')+'<span>Guida e assistenza</span></button><p class="web-demo-label">Ambiente dimostrativo · dati locali</p><button data-view="profile" class="web-account">'+profileAvatar()+'<span><strong>Francesco Urilli</strong><small>AGIC Technology</small></span></button></div></aside>';
}
periodMissingNotesView=function(p){
 if(p.sent||!p.missingNotes.length)return '';
 return '<section class="period-missing-notes" aria-label="Annotazioni mancanti"><h2>Annotazioni da completare</h2><p>'+p.missingNotes.length+' attività senza nota. Completa le annotazioni prima di inviare la quindicina.</p>'+p.missingNotes.map(entry=>'<button class="missing-note-row" data-fix-note="'+esc(entry.id)+'"><span><strong>'+esc(task(entry.client,entry.project,entry.task)?.name||'Attività')+'</strong><small>'+esc(client(entry.client)?.name||'')+' · '+esc(projectText(entry.client,entry.project))+'</small><span>'+fmt(entry.date,{day:'numeric',month:'long'})+' · '+num(entry.hours)+' ore · Nota mancante</span></span>'+icon('chevron')+'</button>').join('')+'</section>';
};
const basePeriodReview=periodReview;
periodReview=function(){
 const p=getPeriod(),container=document.createElement('div');container.innerHTML=basePeriodReview();
 container.querySelectorAll('[data-period-date]').forEach(button=>{
  const n=p.missingNotes.filter(x=>x.date===button.dataset.periodDate).length;
  if(n){button.classList.add('has-missing-note');button.setAttribute('aria-label',button.getAttribute('aria-label')+', '+n+' annotazioni mancanti');button.insertAdjacentHTML('beforeend','<em>Nota mancante</em>');}
 });
 return container.innerHTML;
};
render=function(){
 originalWebRender();
 const route=['permissions','settings','text-settings','app-info','demo-settings','notification-settings','support'].includes(screen)?screen:view;
 const title=routeNames[route]||({support:'Guida e assistenza','text-settings':'Dimensione testo','app-info':'Informazioni sull’app','demo-settings':'Ambiente dimostrativo','notification-settings':'Notifiche'})[route]||'TimeVision';
 document.title=translateUI(title)+' · TimeVision';
 $('#web-topbar').innerHTML='<span class="breadcrumb">TimeVision <span>/</span><strong>'+esc(title)+'</strong></span><div class="topbar-actions"><button class="mobile-account" data-view="profile" aria-label="Profilo di Francesco Urilli">'+profileAvatar()+'<span data-i18n="off">Francesco Urilli</span></button><button class="icon-btn" data-web-theme aria-label="Cambia aspetto">'+icon(document.documentElement.classList.contains('dark-mode')?'sun':'moon')+'</button></div>';
 const scroller=$('.screen');scroller.id='content';
 if(view==='timesheet'&&screen==='main')document.querySelector('.web-period>.row')?.insertAdjacentHTML('beforeend','<button class="text-btn" data-action="timesheet-today">Oggi</button>');
 if(location.hash.slice(1)!==route&&!webHistoryPopping)history.pushState({route},'','#'+route);
 if(view==='timesheet'&&returnToPeriod){$('.web-heading')?.insertAdjacentHTML('beforebegin','<button class="period-return" data-action="period-return">'+icon('left')+' Torna al controllo quindicina</button>');}
 if(screen==='period-review'&&getPeriod().missingNotes.length)document.querySelector('.period-inline-action')?.insertAdjacentHTML('beforebegin','<p class="small muted">L’invio sarà disponibile quando ore e annotazioni saranno complete.</p>');
 localizeUI($('#web-topbar'));
};
document.addEventListener('click',event=>{
 const fix=event.target.closest('[data-fix-note]');
 if(fix){const entry=db.entries.find(x=>x.id===fix.dataset.fixNote);if(!entry)return;activateSectionPeriod('timesheet');date=entry.date;periodAnchor=date;view='timesheet';returnToPeriod=true;startForm('hours',entry.id);return;}
 if(event.target.closest('[data-web-theme]')){const next=structuredClone(db);next.settings.appearance=document.documentElement.classList.contains('dark-mode')?'light':'dark';try{persist(next);render();}catch(error){toast(error.message);}}
});
const oldWebTheme=localStorage.getItem('timevision-web-theme');
if(!db.settings.appearance&&['light','dark'].includes(oldWebTheme))db.settings.appearance=oldWebTheme;
const initialRoute=location.hash.slice(1).split('/')[0];
if(initialRoute)webNavigate(initialRoute);else render();
window.addEventListener('popstate',()=>{
 const target=location.hash.slice(1).split('/')[0];
 if(shouldConfirmDraftExit()){history.replaceState({route:webRoute()},'','#'+webRoute());pendingDraftNavigation=()=>webNavigate(target);openDraftExit();return;}
 webHistoryPopping=true;webNavigate(target);webHistoryPopping=false;
});
document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();$('#content').focus();});
let webChartResize=null;
window.addEventListener('resize',()=>{clearTimeout(webChartResize);webChartResize=setTimeout(()=>{if(view==='stats'&&screen==='main'&&!document.querySelector('.picker-overlay'))refreshPerformance();},100);});
