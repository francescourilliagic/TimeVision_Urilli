/* Period overview: approved business rule, quiet matrix and expense navigation. */
languageRows.push(['Commessa / Task','Project / Task','Projekt / Aufgabe'],['Totale spese','Total expenses','Gesamtausgaben'],['Controlla quindicina','Review period','Zeitraum prüfen'],['Totale ore','Total hours','Gesamtstunden'],['Totale del giorno','Day total','Tagessumme'],['Spese del giorno','Expenses for this day','Ausgaben dieses Tages'],['Spese della quindicina','Period expenses','Ausgaben im Zeitraum'],['Spese collegate','Linked expenses','Verknüpfte Ausgaben'],['Nessuna spesa per questo giorno','No expenses for this day','Keine Ausgaben für diesen Tag'],['Celle vuote: aggiungi ore','Empty cells: add hours','Leere Zellen: Stunden hinzufügen'],['Spese presenti','Expenses available','Ausgaben vorhanden']);
let tvExpenseDay='',tvExpenseReturnDay='';
function tvPeriodHourTotals(p=getPeriod()){
 let chargeable=0,unchargeable=0;
 for(const day of p.days){const accounting=dayAccounting(day.date);for(const entry of accounting.entries){if(entry.client!=='agic'&&!entry.absenceId&&client(entry.client))chargeable+=Number(entry.hours)||0;else unchargeable+=Number(entry.hours)||0;}unchargeable+=accounting.absenceHours;}
 return {total:chargeable+unchargeable,chargeable,unchargeable};
}
function tvPeriodSummary(p){const totals=tvPeriodHourTotals(p);return '<footer class="tv-period-summary" aria-label="'+esc(translateUI('Totale del periodo'))+'"><div class="tv-period-total"><span>Totale ore</span><strong data-total-hours="'+totals.total+'">'+num(totals.total)+'<small>h</small></strong></div><div><span>Chargeable</span><strong data-chargeable-hours="'+totals.chargeable+'">'+num(totals.chargeable)+'<small>h</small></strong></div><div><span>Unchargeable</span><strong data-unchargeable-hours="'+totals.unchargeable+'">'+num(totals.unchargeable)+'<small>h</small></strong></div></footer>';}
const tvOverviewBaseTable=desktopTimesheetTable;
desktopTimesheetTable=function(p){
 const container=document.createElement('div');container.innerHTML=tvOverviewBaseTable(p);const panel=container.firstElementChild,entriesById=new Map(db.entries.map(x=>[x.id,x])),periodExpenses=expensePeriodRows(p.start),expensesByDate=new Map(),expensesByActivity=new Map();for(const expense of periodExpenses){if(!expensesByDate.has(expense.date))expensesByDate.set(expense.date,[]);expensesByDate.get(expense.date).push(expense);if(expense.activityId){if(!expensesByActivity.has(expense.activityId))expensesByActivity.set(expense.activityId,[]);expensesByActivity.get(expense.activityId).push(expense);}}
 container.querySelectorAll('[data-desktop-day]').forEach(button=>{
  const entry=entriesById.get(button.dataset.desktopEntry);
  if(!entry){button.classList.add('tv-empty-hour');button.innerHTML=icon('plus');button.setAttribute('aria-label',translateUI('Aggiungi attività')+' · '+fmt(button.dataset.desktopDay,{day:'numeric',month:'long'})+' · '+(client(button.dataset.desktopClient)?.name||'')+' · '+(task(button.dataset.desktopClient,button.dataset.desktopProject,button.dataset.desktopTask)?.name||''));button.title=button.getAttribute('aria-label');}
  else{
   button.classList.add('tv-recorded-hour');button.innerHTML='<span class="tv-hour-value">'+esc(button.textContent.trim())+'</span>';
   const attached=(expensesByActivity.get(entry.id)||[]).filter(x=>x.date===entry.date);
   const missing=button.classList.contains('desktop-cell-warning');
   if(attached.length||missing){const marks=document.createElement('span');marks.className='tv-hour-markers';marks.setAttribute('aria-hidden','true');if(missing)marks.innerHTML='<i class="tv-note-key"></i>';if(attached.length)marks.insertAdjacentHTML('beforeend',icon('receipt'));button.append(marks);button.classList.add('tv-marked-hour');button.title=[missing?translateUI('Nota mancante'):'',attached.length?translateUI('Spese collegate')+': '+attached.length:''].filter(Boolean).join(' · ');if(attached.length)button.setAttribute('aria-label',button.getAttribute('aria-label')+' · '+translateUI('Spese collegate')+': '+attached.length);}

  }
 });
 container.querySelectorAll('thead th').forEach((th,index)=>{
  if(index<1||index>p.days.length)return;const day=p.days[index-1],expenses=expensesByDate.get(day.date)||[];
  if(dt(day.date).getDay()===1)th.classList.add('tv-week-start');
  if(expenses.length){const button=document.createElement('button');button.type='button';button.className='tv-day-expenses';button.dataset.timesheetExpenseDay=day.date;button.innerHTML=icon('receipt');button.setAttribute('aria-label',translateUI('Spese del giorno')+' · '+fmt(day.date,{day:'numeric',month:'long'})+': '+expenses.length);button.title=button.getAttribute('aria-label');th.append(button);}
 });
 if(container.querySelector('.tv-day-expenses'))container.querySelectorAll('thead th').forEach((th,i)=>{if(i>0&&i<=p.days.length&&!th.querySelector('.tv-day-expenses'))th.insertAdjacentHTML('beforeend','<span class="tv-day-expense-placeholder" aria-hidden="true"></span>');});
 container.querySelectorAll('.desktop-approved-absence td>span.muted').forEach(x=>x.textContent='');
 const totalCells=container.querySelectorAll('.web-table-total td');p.days.forEach((day,i)=>{if(!day.recorded&&totalCells[i]){totalCells[i].textContent='';totalCells[i].setAttribute('aria-label','0h');}});
 const totalLabel=container.querySelector('.web-table-total th');if(totalLabel)totalLabel.textContent=translateUI('Totale del giorno');
 const legend=document.createElement('div');legend.className='tv-matrix-legend';legend.innerHTML=(periodExpenses.length?'<span>'+icon('receipt')+translateUI('Spese presenti')+'</span>':'')+(p.missingNotes.length?'<span><i class="tv-note-key" aria-hidden="true"></i>'+translateUI('Nota mancante')+'</span>':'')+'<span class="tv-empty-key">'+translateUI('Celle vuote: aggiungi ore')+'</span>';
 panel.insertAdjacentHTML('beforeend',tvPeriodSummary(p));panel.after(legend);
 return container.innerHTML;
};
function tvExpenseDayPanel(){
 const rows=expensePeriodRows(tvExpenseDay).filter(x=>x.date===tvExpenseDay).sort(compareExpenses);
 return '<header class="back"><button class="icon-btn" data-action="back" aria-label="Indietro">'+icon('left')+'</button><h1>Spese del giorno</h1></header><p class="tv-expense-day-label">'+fmt(tvExpenseDay,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'</p><div class="tv-expense-day-total"><span>Totale spese</span><strong>'+euro(rows.reduce((sum,x)=>sum+Number(x.amount||0),0))+'</strong></div>'+rows.map(x=>'<button type="button" class="tv-timesheet-expense-row" data-desktop-expense="'+esc(x.id)+'">'+expenseCategoryMark(x.category)+'<span><strong>'+esc(x.category||'Spesa da completare')+'</strong><small>'+esc(client(x.client)?.name||'Cliente da selezionare')+'</small><small>'+esc(projectText(x.client,x.project)||'')+'</small>'+badge(x.status)+'</span><b>'+euro(x.amount||0)+'</b>'+icon('chevron')+'</button>').join('')+(rows.length?'':empty('Nessuna spesa per questo giorno',''));
}
const tvOverviewBody=desktopBody;
desktopBody=function(body){
 if(view==='timesheet'&&screen==='timesheet-expenses')return desktopSplit(desktopTimesheet(),tvExpenseDayPanel(),'hours');
 if(view==='timesheet'&&screen==='form'&&draft.kind==='expense'&&!activityExpenseContext)return desktopSplit(desktopTimesheet(),body,'expense');
 return tvOverviewBody(body);
};
document.addEventListener('click',event=>{if(view==='timesheet'&&screen==='timesheet-expenses'&&event.target.closest('[data-desktop-expense]'))tvExpenseReturnDay=tvExpenseDay;},true);
const tvOverviewRender=render;
render=function(){if(view!=='timesheet')tvExpenseReturnDay='';if(view==='timesheet'&&screen==='main'&&tvExpenseReturnDay&&draft.kind==='expense'){tvExpenseDay=tvExpenseReturnDay;tvExpenseReturnDay='';screen='timesheet-expenses';}tvOverviewRender();};
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-timesheet-expense-day]');if(!button)return;
 const day=button.dataset.timesheetExpenseDay,next=()=>{tvExpenseDay=day;go('timesheet-expenses');};
 if(shouldConfirmDraftExit()){pendingDraftNavigation=next;openDraftExit();return;}
 desktopSwitchActivity(next);
});
render();
