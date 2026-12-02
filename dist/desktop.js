/* Desktop presentation; document validation and persistence remain in core. */
desktopTable=true;
languageRows.push(
 ['Assenze approvate','Approved leave','Genehmigte Abwesenheiten'],['Sola lettura','Read only','Schreibgeschützt'],['Modifiche non salvate','Unsaved changes','Ungespeicherte Änderungen'],['Vuoi salvare le modifiche prima di continuare?','Save your changes before continuing?','Änderungen vor dem Fortfahren speichern?'],['Salva e continua','Save and continue','Speichern und fortfahren'],['Continua senza salvare','Continue without saving','Ohne Speichern fortfahren'],['Rimani qui','Stay here','Hier bleiben'],['Apri','Open','Öffnen'],['Data','Date','Datum'],['Importo','Amount','Betrag'],['Stato','Status','Status'],['Giustificativi','Receipts','Belege'],
 ['Ore della quindicina','Period hours','Stunden im Zeitraum'],['Seleziona una cella per aprire le attività del giorno.','Select a cell to open the day’s activities.','Wähle eine Zelle, um die Tätigkeiten des Tages zu öffnen.'],
 ['Giornata selezionata','Selected day','Ausgewählter Tag'],['Chiudi dettaglio','Close details','Details schließen'],['Aggiungi attività','Add activity','Tätigkeit hinzufügen'],
 ['Il tuo spazio di lavoro','Your workspace','Dein Arbeitsbereich'],['Da usare su uno schermo orizzontale','Use a landscape screen','Auf einem Querformat-Bildschirm verwenden'],
 ['Allarga la finestra ad almeno 1024 pixel e usa l’orientamento orizzontale. Su iPhone trovi TimeVision nell’app.','Widen the window to at least 1024 pixels and use landscape orientation. On iPhone, use the TimeVision app.','Vergrößere das Fenster auf mindestens 1024 Pixel im Querformat. Auf dem iPhone nutze die TimeVision-App.'],
 ['Dettaglio documento','Document details','Dokumentdetails'],['Periodo','Period','Zeitraum'],['Responsabile','Manager','Verantwortliche Person'],['Annotazione mancante','Missing note','Fehlende Notiz'],['Nessun allegato','No attachment','Kein Anhang'],['giorno','day','Tag'],['giorni','days','Tage']
);
const desktopBaseExpenseList=expenseList,desktopBaseAbsenceList=absenceList,desktopBasePermissionList=permissionList;
function deskTable(headers,rows,label){return '<div class="desktop-table-scroll"><table class="desktop-record-table" aria-label="'+esc(label)+'"><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'<th scope="col"><span class="sr-only">Apri</span></th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';}
function deskOpen(attribute,id,label){return '<button class="desktop-open" data-i18n="off" '+attribute+'="'+esc(id)+'" aria-label="'+esc(translateUI('Apri')+' '+label)+'">'+icon('chevron')+'</button>';}
expenseList=function(){
 const node=document.createElement('div');node.innerHTML=desktopBaseExpenseList();
 const rows=expensePeriodRows().filter(x=>expenseStatus==='all'||x.status===expenseStatus).sort(compareExpenses);
 node.querySelector('.expenses-unified-list').innerHTML=rows.length?deskTable(['Data','Causale','Cliente / Commessa','Giustificativi','Stato','Importo'],rows.map(x=>'<tr'+(editId===x.id?' class="current-record"':'')+'><td class="date-cell">'+fmt(x.date,{day:'2-digit',month:'short',year:'numeric'})+'</td><td><button class="desktop-record-name" data-desktop-expense="'+esc(x.id)+'">'+expenseCategoryMark(x.category)+'<strong>'+esc(x.category||'Spesa da completare')+'</strong></button></td><td><strong>'+esc(client(x.client)?.name||'Cliente da selezionare')+'</strong><small>'+esc(projectText(x.client,x.project)||'—')+'</small></td><td class="receipt-cell">'+(x.files?.length?icon('clip')+' '+x.files.length:'<span class="muted">—</span>')+'</td><td>'+badge(x.status)+'</td><td class="amount-cell">'+(x.status==='Bozza'&&!x.amount?'—':euro(x.amount))+'</td><td>'+deskOpen('data-desktop-expense',x.id,translateUI('Spesa')+' '+fmt(x.date,{day:'numeric',month:'long',year:'numeric'})+' · '+(client(x.client)?.name||translateUI('Cliente da selezionare')))+'</td></tr>'),'Le mie spese'):'';
 return node.innerHTML;
};
absenceList=function(pending=false){
 const node=document.createElement('div');node.innerHTML=desktopBaseAbsenceList(pending);
 const status=pending?'In approvazione':absenceStatus,rows=db.absences.filter(x=>status==='all'||x.status===status).sort((a,b)=>pending?a.from.localeCompare(b.from):b.from.localeCompare(a.from)).slice(0,absenceLimit);
 node.querySelectorAll('.absence-month').forEach(x=>x.remove());
 if(rows.length){const table=deskTable(['Tipo di richiesta','Periodo','Durata','Approvatori','Stato'],rows.map(x=>'<tr'+(editId===x.id?' class="current-record"':'')+'><td><button class="desktop-record-name" data-detail="'+esc(x.id)+'"><span class="absence-type-icon '+(x.type==='Ferie'?'holiday':'permission')+'">'+icon(x.type==='Ferie'?'leave':'clock')+'</span><strong>'+esc(x.type||'Richiesta da completare')+'</strong></button></td><td>'+fmt(x.from,{day:'numeric',month:'short',year:'numeric'})+(x.to&&x.to!==x.from?' – '+fmt(x.to,{day:'numeric',month:'short',year:'numeric'}):'')+(x.type==='Permesso'?'<small>'+esc(x.start||'—')+'–'+esc(x.end||'—')+'</small>':'')+'</td><td>'+esc(x.type==='Ferie'?days(x.from,x.to||x.from)+' '+translateUI(days(x.from,x.to||x.from)===1?'giorno':'giorni'):num(timeHours(x.start,x.end))+'h')+'</td><td>'+esc(personNames(x.approver).join(', ')||'—')+'</td><td>'+badge(x.status)+'</td><td>'+deskOpen('data-detail',x.id,translateUI(x.type)+' '+fmt(x.from,{day:'numeric',month:'long',year:'numeric'}))+'</td></tr>'),'Assenze');
  const more=node.querySelector('.absence-more');if(more)more.insertAdjacentHTML('beforebegin',table);else node.insertAdjacentHTML('beforeend',table);
 }
 return node.innerHTML;
};
permissionList=function(){
 const node=document.createElement('div');node.innerHTML=desktopBasePermissionList();
 node.querySelector('.page-actions-header [data-action="back"]')?.remove();
 const rows=db.permissions.filter(x=>(permissionTab==='active'?x.status==='Attiva':permissionTab==='drafts'?x.status==='Bozza':x.status!=='Attiva'&&x.status!=='Bozza')&&((client(x.client)?.name||'')+' '+projectText(x.client,x.project)).toLowerCase().includes(search.toLowerCase()));
 if(rows.length)node.querySelector('#permission-results').innerHTML=deskTable(['Cliente','Commessa','Periodo','Responsabile','Stato'],rows.map(x=>'<tr'+(editId===x.id?' class="current-record"':'')+'><td><button class="desktop-record-name" data-detail="'+esc(x.id)+'"><strong>'+esc(client(x.client)?.name||'Cliente da selezionare')+'</strong></button></td><td>'+esc(projectText(x.client,x.project)||'—')+'</td><td>'+esc(x.unlimited?'Senza limiti':x.period||'—')+'</td><td>'+esc(x.manager||'—')+'</td><td>'+badge(x.status)+'</td><td>'+deskOpen('data-detail',x.id,(client(x.client)?.name||translateUI('Cliente da selezionare'))+' · '+projectText(x.client,x.project))+'</td></tr>'),'Abilitazioni commesse');
 return node.innerHTML;
};
desktopHome=function(){
 return '<div class="tv-home desktop-home">'+homeWelcome()+'<div class="desktop-home-top">'+periodHome().replace('period-home home-focus','period-home home-focus web-period-home')+'<aside class="context-column"><section class="watch"><h2>Da tenere d’occhio</h2>'+(homeWatch()||'<p class="muted">Nessun documento da completare.</p>')+'</section></aside></div><div class="desktop-home-bottom">'+webPerformance()+'<aside class="desktop-work-column">'+webWorkSummary()+TimeVisionHR.homeTasks()+'</aside></div></div>';
};
const desktopFoldedClients=new Set(),desktopMatrixPositions=new Map();
const desktopBaseTimesheetTable=desktopTimesheetTable;
desktopTimesheetTable=function(p){
 const node=document.createElement('div');node.innerHTML=desktopBaseTimesheetTable(p);node.querySelector('.web-table-panel').dataset.matrixPeriod=p.start;
 node.querySelector('.web-table-panel>.row')?.remove();
 node.querySelectorAll('thead th').forEach((th,i)=>{if(i>0&&i<=p.days.length){const d=p.days[i-1];th.innerHTML='<span>'+fmt(d.date,{weekday:'short'})+'</span><b>'+dt(d.date).getDate()+'</b>';if(!d.expected)th.classList.add('rest-day');if(d.date===date)th.classList.add('selected-day');}});
 node.querySelectorAll('[data-web-date]').forEach(button=>{
  const day=button.dataset.webDate;const row=button.closest('tr');const reference=[...db.entries,...db.expenses].find(e=>!(e.absenceId&&approvedDayAbsences(e.date).some(a=>a.id===e.absenceId))&&e.date>=p.start&&e.date<=p.end&&client(e.client)?.name===row.querySelector('th strong')?.textContent&&project(e.client,e.project)?.name===row.querySelector('th small')?.textContent&&(task(e.client,e.project,e.task)?.name||e.task||'')===row.querySelector('th>span')?.textContent);if(reference){button.dataset.desktopClient=reference.client;button.dataset.desktopProject=reference.project;button.dataset.desktopTask=reference.task||'';}const entry=db.entries.find(e=>!(e.absenceId&&approvedDayAbsences(e.date).some(a=>a.id===e.absenceId))&&e.date===day&&client(e.client)?.name===row.querySelector('th strong')?.textContent&&project(e.client,e.project)?.name===row.querySelector('th small')?.textContent&&(task(e.client,e.project,e.task)?.name||e.task||'')===row.querySelector('th>span')?.textContent);if(entry){button.dataset.desktopEntry=entry.id;if(screen==='form'&&draft.kind==='hours'&&editId===entry.id){button.classList.add('desktop-cell-active');button.setAttribute('aria-current','true');}}button.removeAttribute('data-web-date');button.dataset.desktopDay=day;
  if(!p.days.find(d=>d.date===day)?.expected)button.parentElement.classList.add('rest-day');
  if(day===date)button.parentElement.classList.add('selected-day');
  if(entry&&!String(entry.note||'').trim()){button.classList.add('desktop-cell-warning');button.setAttribute('aria-label',button.getAttribute('aria-label')+', '+translateUI('Annotazione mancante'));}
 });
 node.querySelector('thead th').textContent='Commessa / Task';
 const tbody=node.querySelector('tbody'),groups=new Map();
 [...tbody.children].filter(row=>!row.classList.contains('web-table-total')).forEach(row=>{const label=row.querySelector('th strong').textContent;if(!groups.has(label))groups.set(label,[]);groups.get(label).push(row);});
 const total=tbody.querySelector('.web-table-total');
 for(const [label,rows] of groups){const folded=desktopFoldedClients.has(label),group=document.createElement('tr');group.className='desktop-client-group';const th=document.createElement('th');th.colSpan=p.days.length+2;const button=document.createElement('button');button.type='button';button.dataset.clientGroup=label;button.setAttribute('aria-expanded',String(!folded));button.innerHTML=icon(folded?'chevron':'down')+'<strong data-i18n="off">'+esc(label)+'</strong><span>'+new Set(rows.map(row=>row.querySelector('th small').textContent)).size+' '+translateUI(new Set(rows.map(row=>row.querySelector('th small').textContent)).size===1?'Commessa':'Commesse')+'</span>';th.append(button);group.append(th);tbody.insertBefore(group,total);const shownProjects=new Set();for(const row of rows){const projectLabel=row.querySelector('th small'),projectName=projectLabel.textContent;row.classList.add(shownProjects.has(projectName)?'desktop-project-continuation':'desktop-project-start');if(shownProjects.has(projectName))projectLabel.classList.add('sr-only');else shownProjects.add(projectName);row.querySelector('th strong').remove();row.querySelector('th small').classList.add('desktop-project-label');row.hidden=folded;tbody.insertBefore(row,total);}}
 const approved=db.absences.filter(a=>a.status==='Approvata'&&p.days.some(d=>approvedDayAbsences(d.date).some(x=>x.id===a.id)));
 if(approved.length){
  const heading=document.createElement('tr');heading.className='desktop-client-group desktop-approved-absence-heading';heading.innerHTML='<th colspan="'+(p.days.length+2)+'"><span class="desktop-absence-heading">'+translateUI('Assenze approvate')+'</span></th>';tbody.insertBefore(heading,total);
  for(const absence of approved){const row=document.createElement('tr');row.className='desktop-approved-absence';row.dataset.absenceId=absence.id;const hours=p.days.map(d=>approvedDayAbsences(d.date).find(a=>a.id===absence.id)?.hours||0),sumHours=hours.reduce((a,b)=>a+b,0);row.innerHTML='<th scope="row"><strong>'+esc(translateUI(absence.type))+'</strong><small>'+esc(absence.type==='Ferie'?fmt(absence.from,{day:'numeric',month:'short'})+((absence.to||absence.from)!==absence.from?' – '+fmt(absence.to,{day:'numeric',month:'short'}):''):absence.start+'–'+absence.end)+'</small><span>'+translateUI('Approvata')+' · '+translateUI('Sola lettura')+'</span></th>'+p.days.map((d,i)=>'<td class="'+(!d.expected?'rest-day ':'')+(d.date===date?'selected-day':'')+'">'+(hours[i]?'<button data-timesheet-absence="'+esc(absence.id)+'" aria-label="'+esc(translateUI(absence.type)+' · '+fmt(d.date,{day:'numeric',month:'long'})+' · '+num(hours[i])+'h · '+translateUI('Approvata'))+'">'+num(hours[i])+'</button>':'<span class="muted">—</span>')+'</td>').join('')+'<td><b>'+num(sumHours)+'</b></td>';tbody.insertBefore(row,total);}
  node.querySelector('.web-table-panel>.empty')?.remove();
 }
 return node.innerHTML;
};
let desktopDayOpen=false,desktopOrigin=null;
function desktopDayPanel(){
 const account=dayAccounting(date),locked=periodLocked(date);
 return '<section class="desktop-day-panel"><header class="row"><div><h2>'+fmt(date,{weekday:'long',day:'numeric',month:'long'})+'</h2><p class="muted">'+num(account.total)+' / 8 ore</p></div><div class="row">'+(!locked&&hoursAvailable(date)>0?'<button class="primary" data-action="new">'+icon('plus')+'Aggiungi attività</button>':'')+'<button class="icon-btn" data-desktop-close-day aria-label="Chiudi dettaglio">'+icon('down')+'</button></div></header>'+account.entries.map(x=>'<button class="desktop-day-entry" data-edit="'+esc(x.id)+'"><span><strong>'+esc(task(x.client,x.project,x.task)?.name||'Attività')+'</strong><small>'+esc(client(x.client)?.name||'')+' · '+esc(projectText(x.client,x.project))+'</small></span><span class="desktop-entry-note '+(!x.note?.trim()?'note-missing':'')+'" data-i18n="'+(x.note?.trim()?'off':'on')+'">'+esc(x.note?.trim()||'Annotazione mancante')+'</span><b>'+num(x.hours)+'h</b>'+icon('chevron')+'</button>').join('')+timesheetAbsences(account)+(!account.entries.length&&!account.absences.length?empty('Nessuna attività','Apri il modulo per registrare le ore di questa giornata.'):'')+'</section>';
}
desktopTimesheet=function(editor=''){
 const p=getPeriod();
 const header='<header class="web-heading"><div><h1>Timesheet</h1></div><div class="row">'+(!periodLocked(date)&&hoursAvailable(date)>0?'<button class="secondary" data-action="new">'+icon('plus')+'Aggiungi attività</button>':'')+'<button class="secondary" data-action="timesheet-today">Oggi</button><button class="primary" data-action="period-review">'+icon('check')+'Controlla quindicina</button></div></header>';
 const toolbar='<div class="desktop-period-toolbar"><div class="row">'+periodNavigation()+periodBadge(p.status)+'</div><div class="desktop-period-status"><span>'+p.complete+' / '+p.working+' giorni completi</span>'+(p.missingNotes.length&&!p.sent?'<button class="desktop-note-warning" data-action="period-review">'+icon('info')+'Annotazioni mancanti: '+p.missingNotes.length+'</button>':'')+'</div></div>';
 const table='<div class="desktop-timesheet-workspace">'+header+toolbar+desktopTimesheetTable(p)+'</div>';
 if(editor)return desktopSplit(table,editor,'hours');
 if(screen==='main'&&(desktopDayOpen||!desktopTable))return '<div class="desktop-split desktop-day-split"><section class="desktop-context">'+table+'</section><aside class="desktop-inspector" aria-label="Giornata selezionata">'+desktopDayPanel()+'</aside></div>';
 return table+'<div class="web-editor-idle" hidden></div>';

};
function desktopSplit(context,body,kind){
 const content=document.createElement('div');content.innerHTML=body;
 content.querySelectorAll('p.small.muted').forEach(p=>{if(p.textContent.startsWith('Nel prototipo il periodo')||p.textContent.startsWith('L’invio crea una richiesta di test')||p.textContent.startsWith('Se torni indietro, le modifiche'))p.remove();});
 return '<div class="desktop-split"><section class="desktop-context" '+(kind==='hours'?'':'inert aria-hidden="true"')+'> '+context+'</section><section class="desktop-inspector web-editor is-editing" role="region" aria-label="Dettaglio documento" data-kind="'+esc(kind)+'">'+content.innerHTML+'</section></div>';
}
const desktopPreviousBody=desktopBody;
desktopBody=function(body){
 if(view==='personale')return TimeVisionHR.content(hrPath);
 if(view==='stats'&&screen==='main')return desktopHome();
 if(view==='timesheet'&&(screen==='main'||screen==='form'&&draft.kind==='hours'))return desktopTimesheet(screen==='form'?body:'');
 if(screen==='form'){
  const selectedPeriod=periodAnchor;if(desktopOrigin&&draft.kind!=='hours')periodAnchor=desktopOrigin.period;
  const context=activityExpenseContext?desktopTimesheet():draft.kind==='expense'?expenseList():draft.kind==='absence'?absenceList():permissionList();
  periodAnchor=selectedPeriod;
  return desktopSplit(context,body,draft.kind);
 }
 if(screen==='detail'){
  const item=db.absences.find(x=>x.id===editId);return desktopSplit(view==='timesheet'?desktopTimesheet():item?absenceList():permissionList(),body,view==='timesheet'?'hours':item?'absence':'permission');
 }
 if(screen==='period-review'){
  const node=document.createElement('div');node.innerHTML=body;
  const notes=node.querySelector('.period-missing-notes'),cta=node.querySelector('.period-inline-action');
  if(notes||cta){const side=document.createElement('aside');side.className='desktop-review-side';if(notes)side.append(notes);if(cta)side.append(cta);const main=document.createElement('section');main.className='desktop-review-calendar';const root=node.firstElementChild;main.append(...root.childNodes);root.append(main,side);root.classList.add('desktop-review-layout');}
  return '<div class="web-page web-page-period-review">'+node.innerHTML+'</div>';
 }
 if(view==='profile'&&screen==='main'){const node=document.createElement('div');node.innerHTML=body;node.querySelector('[data-action="permissions"]')?.remove();body=node.innerHTML;}
 const links=(screen==='main'||screen==='permissions')?TimeVisionHR.relatedNative(webRoute()):'';
 return desktopPreviousBody(body)+links;
};
const desktopPreviousRender=render;
let desktopLastPage='',desktopContextTop=0;
render=function(){
 const oldMatrix=document.querySelector('.web-table-scroll'),oldMatrixPeriod=document.querySelector('[data-matrix-period]')?.dataset.matrixPeriod;if(oldMatrix&&oldMatrixPeriod)desktopMatrixPositions.set(oldMatrixPeriod,{top:oldMatrix.scrollTop,left:oldMatrix.scrollLeft});
 const oldScroller=document.querySelector('.desktop-context')||document.querySelector('#app>.screen');
 const wasSplit=!!document.querySelector('.desktop-split');
 if(!wasSplit&&screen==='detail')desktopOrigin={view,screen:'main',period:periodAnchor,top:oldScroller?.scrollTop||0,id:editId,kind:db.absences.some(x=>x.id===editId)?'absence':'permission'};
 if(oldScroller&&(!wasSplit||desktopLastPage===view+':'+screen))desktopContextTop=oldScroller.scrollTop;
 const returning=wasSplit&&screen!=='form'&&screen!=='detail'&&desktopOrigin?.view===view;
 if(returning&&desktopOrigin.kind!=='hours')periodAnchor=desktopOrigin.period;
 desktopPreviousRender();
 const matrix=document.querySelector('.web-table-scroll'),matrixPosition=desktopMatrixPositions.get(document.querySelector('[data-matrix-period]')?.dataset.matrixPeriod);if(matrix&&matrixPosition){matrix.scrollTop=matrixPosition.top;matrix.scrollLeft=matrixPosition.left;}
 const split=document.querySelector('.desktop-split');document.querySelector('#app>.screen').classList.toggle('has-desktop-split',!!split);
 if(split){
  split.querySelector('.desktop-context').scrollTop=desktopContextTop;
  const inspector=split.querySelector('.desktop-inspector'),h=inspector.querySelector('h1');if(h){h.id='desktop-inspector-title';inspector.setAttribute('aria-labelledby',h.id);}
  const formNode=inspector.querySelector('#edit-form');
  if(formNode){const actions=document.createElement('div');actions.className='desktop-form-actions';for(const selector of [':scope>.primary[type="submit"]',':scope>.document-delete-button']){const button=formNode.querySelector(selector);if(button)actions.append(button);}formNode.append(actions);}
  const camera=inspector.querySelector('label:has(#camera)');if(camera)camera.remove();
  const files=inspector.querySelector('label:has(#attachments)');if(files)files.parentElement.classList.add('desktop-attachments');
 }
 if(split&&!wasSplit&&screen==='detail')queueMicrotask(()=>{const heading=document.querySelector('.desktop-inspector h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}});
 desktopLastPage=view+':'+screen;
 if(returning){const origin={...desktopOrigin};queueMicrotask(()=>{const page=document.querySelector('#app>.screen');if(page&&!page.classList.contains('has-desktop-split')){page.scrollTop=origin.top;const attr=origin.kind==='expense'?'data-desktop-expense':origin.kind==='hours'?'data-edit':'data-detail';const target=origin.id?[...page.querySelectorAll('['+attr+']')].find(el=>el.getAttribute(attr)===origin.id):page.querySelector('[data-action="new"],[data-action="permission-new"]');(target||page).focus({preventScroll:true});}});desktopOrigin=null;}
 document.querySelectorAll('.mobile-account').forEach(el=>el.remove());
 document.querySelectorAll('.web-demo-label').forEach(el=>el.hidden=true);
 const back=document.querySelector('.web-page-settings>.back');if(back)back.querySelector('button')?.remove();
 localizeUI(document.body);
};
let desktopHoursBaseline='';
function desktopHoursSignature(){return JSON.stringify({date:draft.date||'',client:draft.client||'',project:draft.project||'',task:draft.task||'',hours:String(draft.hours??''),note:draft.note||'',onsite:!!draft.onsite,activityExpenses});}
function desktopSwitchActivity(next){if(screen!=='form'||draft.kind!=='hours'){next();return;}captureDraft();if(desktopHoursSignature()===desktopHoursBaseline){next();return;}if(document.querySelector('.desktop-switch-dialog'))return;const dialog=document.createElement('dialog');dialog.className='desktop-switch-dialog';dialog.innerHTML='<h2>'+translateUI('Modifiche non salvate')+'</h2><p>'+translateUI('Vuoi salvare le modifiche prima di continuare?')+'</p><button class="primary" data-switch-save>'+translateUI('Salva e continua')+'</button><button class="secondary" data-switch-discard>'+translateUI('Continua senza salvare')+'</button><button class="text-btn" data-switch-stay>'+translateUI('Rimani qui')+'</button>';document.body.append(dialog);const close=()=>{dialog.close();dialog.remove();};dialog.querySelector('[data-switch-stay]').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.querySelector('[data-switch-discard]').onclick=()=>{close();const baseline=JSON.parse(desktopHoursBaseline);activityExpenses=structuredClone(baseline.activityExpenses||[]);delete baseline.activityExpenses;Object.assign(draft,baseline);next();};dialog.querySelector('[data-switch-save]').onclick=async()=>{if(busy)return;close();await save({preventDefault(){}});if(!error)next();};dialog.showModal();}
const desktopOriginalStartForm=startForm;
startForm=function(kind,id=null){
 desktopContextTop=(document.querySelector('.desktop-context')||document.querySelector('#app>.screen'))?.scrollTop||0;
 if(!document.querySelector('.desktop-split'))desktopOrigin={view,screen,period:periodAnchor,top:desktopContextTop,kind,id};
 desktopOriginalStartForm(kind,id);if(kind==='hours'&&screen==='form')desktopHoursBaseline=desktopHoursSignature();
 if(screen==='form')queueMicrotask(()=>document.querySelector('.desktop-inspector .back button')?.focus({preventScroll:true}));
};
document.addEventListener('click',event=>{
 const group=event.target.closest('[data-client-group]');if(group){const label=group.dataset.clientGroup;desktopFoldedClients.has(label)?desktopFoldedClients.delete(label):desktopFoldedClients.add(label);const scroller=document.querySelector('.web-table-scroll'),top=scroller.scrollTop,left=scroller.scrollLeft;const p=document.createElement('div');p.innerHTML=desktopTimesheetTable(getPeriod());document.querySelector('.web-table-panel').replaceWith(p.firstElementChild);document.querySelector('.web-table-scroll').scrollTop=top;document.querySelector('.web-table-scroll').scrollLeft=left;localizeUI(document.querySelector('.web-table-panel'));[...document.querySelectorAll('[data-client-group]')].find(x=>x.dataset.clientGroup===label)?.focus({preventScroll:true});return;}
 const expense=event.target.closest('[data-desktop-expense]');if(expense){startForm('expense',expense.dataset.desktopExpense);return;}
 const day=event.target.closest('[data-desktop-day]');if(day){const targetDate=day.dataset.desktopDay,targetId=day.dataset.desktopEntry,targetClient=day.dataset.desktopClient,targetProject=day.dataset.desktopProject,targetTask=day.dataset.desktopTask;if(screen==='form'&&draft.kind==='hours'&&targetId===editId)return;desktopSwitchActivity(()=>{date=targetDate;periodAnchor=date;desktopDayOpen=true;desktopTable=true;if(targetId&&!periodLocked(date)){startForm('hours',targetId);return;}if(!targetId&&targetClient&&!periodLocked(date)){if(hoursAvailable(date)<=0){toast('Hai già registrato 8 ore. Modifica o elimina un’attività.');return;}startForm('hours');Object.assign(draft,{client:targetClient,project:targetProject,task:targetTask});render();desktopHoursBaseline=desktopHoursSignature();queueMicrotask(()=>document.querySelector('#activity-hours')?.focus({preventScroll:true}));return;}screen='main';editId=null;render();});return;}
 if(event.target.closest('[data-desktop-close-day]')){desktopDayOpen=false;desktopTable=true;render();}
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&document.querySelector('.desktop-inspector')&&!document.querySelector('.picker-overlay,.entry-overlay,.draft-exit-overlay,dialog[open]')){event.preventDefault();document.querySelector('.desktop-inspector [data-action="back"]')?.click();}
});
// Use the same searchable selectors, positioned against their desktop trigger.
const desktopShowSheet=showSheet,desktopDismissSheet=dismissSheet;
showSheet=function(overlay){desktopShowSheet(overlay);if(overlay.classList.contains('picker-overlay'))requestAnimationFrame(()=>requestAnimationFrame(()=>overlay.querySelector('input[type="search"]')?.focus({preventScroll:true})));};
dismissSheet=function(overlay,done){if(overlay?.classList.contains('desktop-popover')){overlay.remove();done?.();}else desktopDismissSheet(overlay,done);};
document.addEventListener('click',event=>{
 const trigger=event.target.closest('.picker-trigger');if(!trigger||trigger.disabled)return;
 const rect=trigger.getBoundingClientRect();
 queueMicrotask(()=>{
  const overlay=document.querySelector('.picker-overlay');if(!overlay)return;
  const sheet=overlay.querySelector('.picker-sheet');if(!sheet)return;
  overlay.classList.add('desktop-popover');
  const width=Math.min(480,Math.max(320,rect.width)),below=innerHeight-rect.bottom-20,above=rect.top-20,useBelow=below>=240||below>=above;
  Object.assign(sheet.style,{position:'fixed',left:Math.max(12,Math.min(rect.left,innerWidth-width-12))+'px',right:'auto',top:useBelow?rect.bottom+6+'px':'auto',bottom:useBelow?'auto':innerHeight-rect.top+6+'px',margin:'0',width:width+'px',maxHeight:Math.min(480,Math.max(160,useBelow?below:above))+'px',transform:'none'});
 });
},true);
document.addEventListener('click',event=>{
 const toggle=event.target.closest('.tv-menu-toggle');
 if(toggle){
  const open=document.documentElement.classList.toggle('tv-menu-open');
  toggle.setAttribute('aria-expanded',String(open));
  document.querySelector('#content').inert=open;
  document.querySelector('.topbar-actions').inert=open;
  if(open)document.querySelector('.web-sidebar [aria-current="page"],.web-sidebar nav a')?.focus();
 }else if(event.target.closest('.tv-menu-dismiss')){
  document.documentElement.classList.remove('tv-menu-open');
  document.querySelector('#content').inert=false;
  document.querySelector('.topbar-actions').inert=false;
  const button=document.querySelector('.tv-menu-toggle');button.setAttribute('aria-expanded','false');button.focus();
 }
});
document.addEventListener('keydown',event=>{
 if(!document.documentElement.classList.contains('tv-menu-open'))return;
 if(event.key==='Tab'){
  const links=[...document.querySelectorAll('.tv-menu-toggle,.web-sidebar a,.web-sidebar summary')].filter(node=>node.getClientRects().length);
  if(event.shiftKey&&document.activeElement===links[0]){event.preventDefault();links.at(-1)?.focus();}
  if(!event.shiftKey&&document.activeElement===links.at(-1)){event.preventDefault();links[0]?.focus();}
 }
 if(event.key==='Escape'){
  document.documentElement.classList.remove('tv-menu-open');
  document.querySelector('#content').inert=false;document.querySelector('.topbar-actions').inert=false;
  const button=document.querySelector('.tv-menu-toggle');button.setAttribute('aria-expanded','false');button.focus();
 }
});
matchMedia('(max-width:1023px)').addEventListener('change',()=>{
 if(document.documentElement.classList.contains('tv-menu-open'))document.querySelector('.tv-menu-dismiss').click();
});
render();
