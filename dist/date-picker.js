/* Shared desktop calendar for every date field. ISO values stay in the form. */
languageRows.push(['Obbligatorio','Required','Erforderlich'],['Cancella','Clear','Löschen'],['Chiudi','Close','Schließen'],['Calendario','Calendar','Kalender'],['Scegli mese e anno','Choose month and year','Monat und Jahr wählen'],['Scegli anno','Choose year','Jahr wählen'],['Anno precedente','Previous year','Vorheriges Jahr'],['Anno successivo','Next year','Nächstes Jahr'],['Scegli una data valida.','Choose a valid date.','Wähle ein gültiges Datum.']);
let tvCalendar=null;
function tvCalendarAllowed(input,value){return !!value&&(!input.min||value>=input.min)&&(!input.max||value<=input.max);}
function tvCalendarFocusField(input){const current=input.isConnected?input:[...document.querySelectorAll('#app input[type="date"]')].find(x=>input.id?x.id===input.id:input.name&&x.name===input.name);current?.tvDateButton?.focus({preventScroll:true});}
function tvCloseCalendar(restore=true){const state=tvCalendar;if(!state)return;tvCalendar=null;state.panel.remove();state.trigger.setAttribute('aria-expanded','false');if(restore)tvCalendarFocusField(state.input);}
function tvDateLabel(input){return input.closest('.field')?.querySelector(':scope>span')?.textContent||input.getAttribute('aria-label')||input.labels?.[0]?.firstChild?.textContent.trim()||translateUI('Data');}
function tvUpdateDateButton(input){const button=input.tvDateButton;if(!button)return;const value=input.value?fmt(input.value,{day:'numeric',month:'long',year:'numeric'}):translateUI('Seleziona');button.innerHTML='<span>'+esc(value)+'</span>'+icon('calendar');button.setAttribute('aria-label',tvDateLabel(input)+': '+value+(input.dataset.calendarRequired==='true'?' · '+translateUI('Obbligatorio'):''));}
function tvEnhanceDates(){
 document.querySelectorAll('#app input[type="date"],.tv-hr dialog input[type="date"]').forEach(input=>{
  if(input.tvDateButton){tvUpdateDateButton(input);return;}
  input.dataset.calendarRequired=String(input.required);input.required=false;input.hidden=true;input.classList.add('tv-native-date');
  const button=document.createElement('button');button.type='button';button.className='tv-date-trigger';button.disabled=input.disabled;button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');
  input.tvDateButton=button;input.after(button);tvUpdateDateButton(input);
  button.addEventListener('click',()=>tvCalendar?.input===input?tvCloseCalendar():tvOpenCalendar(input));
  input.addEventListener('input',()=>tvUpdateDateButton(input));
 });
}
function tvCalendarMonthBounds(year,month){return [iso(new Date(year,month,1,12)),iso(new Date(year,month+1,0,12))];}
function tvCalendarPeriodAllowed(input,year,month){const [from,to]=tvCalendarMonthBounds(year,month);return (!input.min||to>=input.min)&&(!input.max||from<=input.max);}
function tvDrawCalendar(focus=false){
 const state=tvCalendar;if(!state)return;const {panel,input,year,month,view}=state,monthName=new Date(year,month,1,12).toLocaleDateString(uiLocale(),{month:'long'});
 const base=state.yearBase??Math.max(1,Math.floor(year/12)*12),heading=view==='years'?base+'–'+Math.min(9999,base+11):view==='months'?String(year):monthName+' '+year;
 let body='';
 if(view==='days'){
  const start=new Date(year,month,1,12),offset=(start.getDay()+6)%7;start.setDate(1-offset);
  body='<div class="tv-calendar-weekdays" aria-hidden="true">'+Array.from({length:7},(_,i)=>'<span>'+new Date(2026,10,2+i,12).toLocaleDateString(uiLocale(),{weekday:'short'})+'</span>').join('')+'</div><div class="tv-calendar-grid" role="group" aria-label="'+esc(translateUI('Calendario'))+'">'+Array.from({length:42},(_,i)=>{const day=new Date(start);day.setDate(start.getDate()+i);const value=iso(day),selected=value===input.value,today=value===homeReferenceDay();return '<button type="button" class="tv-calendar-day '+(day.getMonth()!==month?'outside-month ':'')+(today?'is-today ':'')+(selected?'selected':'')+'" data-calendar-date="'+value+'" aria-label="'+esc(fmt(value,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+'" aria-pressed="'+selected+'" tabindex="'+(selected?'0':'-1')+'" '+(!tvCalendarAllowed(input,value)?'disabled':'')+'>'+day.getDate()+'</button>';}).join('')+'</div>';
 }else if(view==='months'){
  body='<div class="tv-calendar-choices">'+Array.from({length:12},(_,i)=>'<button type="button" data-calendar-month="'+i+'" aria-pressed="'+(input.value&&dt(input.value).getFullYear()===year&&dt(input.value).getMonth()===i)+'" '+(!tvCalendarPeriodAllowed(input,year,i)?'disabled':'')+'>'+esc(new Date(year,i,1,12).toLocaleDateString(uiLocale(),{month:'short'}))+'</button>').join('')+'</div>';
 }else{
  body='<div class="tv-calendar-choices">'+Array.from({length:12},(_,i)=>{const y=base+i,allowed=y<=9999&&(!input.min||y>=dt(input.min).getFullYear())&&(!input.max||y<=dt(input.max).getFullYear());return '<button type="button" data-calendar-year="'+y+'" aria-pressed="'+(input.value&&dt(input.value).getFullYear()===y)+'" '+(!allowed?'disabled':'')+'>'+y+'</button>';}).join('')+'</div>';
 }
 const previous=view==='days'?tvCalendarPeriodAllowed(input,year,month-1):view==='months'?year>1&&(!input.min||year>dt(input.min).getFullYear()):base>1&&(!input.min||base>dt(input.min).getFullYear());
 const next=view==='days'?tvCalendarPeriodAllowed(input,year,month+1):view==='months'?year<9999&&(!input.max||year<dt(input.max).getFullYear()):base+12<=9999&&(!input.max||base+12<=dt(input.max).getFullYear());
 panel.innerHTML='<header class="tv-calendar-header"><button type="button" data-calendar-prev aria-label="'+esc(translateUI(view==='days'?'Mese precedente':'Anno precedente'))+'" '+(!previous?'disabled':'')+'>'+icon('left')+'</button><button type="button" id="tv-calendar-title" class="tv-calendar-title" data-calendar-heading aria-label="'+esc(translateUI(view==='days'?'Scegli mese e anno':'Scegli anno'))+'">'+esc(heading)+(view!=='years'?icon('down'):'')+'</button><button type="button" data-calendar-next aria-label="'+esc(translateUI(view==='days'?'Mese successivo':'Anno successivo'))+'" '+(!next?'disabled':'')+'>'+icon('chevron')+'</button></header>'+body+'<footer class="tv-calendar-footer"><button type="button" data-calendar-today '+(!tvCalendarAllowed(input,homeReferenceDay())?'disabled':'')+'>'+translateUI('Oggi')+'</button>'+((input.dataset.calendarRequired!=='true')?'<button type="button" data-calendar-clear>'+translateUI('Cancella')+'</button>':'')+'<button type="button" data-calendar-close>'+translateUI('Chiudi')+'</button></footer>';
 if(view==='days'&&!panel.querySelector('.tv-calendar-day[tabindex="0"]')){const first=panel.querySelector('.tv-calendar-day:not(.outside-month):not(:disabled)')||panel.querySelector('.tv-calendar-day:not(:disabled)');if(first)first.tabIndex=0;}
 if(focus)(panel.querySelector('[aria-pressed="true"]:not(:disabled)')||panel.querySelector('.tv-calendar-day[tabindex="0"]')||panel.querySelector('.tv-calendar-choices button:not(:disabled)')||panel).focus({preventScroll:true});
}
function tvChooseDate(value){
 const state=tvCalendar;if(!state||value&&!tvCalendarAllowed(state.input,value))return;const input=state.input;tvCloseCalendar(false);input.value=value;
 input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));if(input.isConnected)tvUpdateDateButton(input);queueMicrotask(()=>tvCalendarFocusField(input));
}
function tvOpenCalendar(input){
 if(input.disabled||document.querySelector('.picker-overlay,.draft-exit-overlay'))return;tvCloseCalendar(false);
 let chosen=input.value||homeReferenceDay();if(input.min&&chosen<input.min)chosen=input.min;if(input.max&&chosen>input.max)chosen=input.max;
 const day=dt(chosen),panel=document.createElement('section');panel.className='tv-calendar-popover';panel.tabIndex=-1;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');panel.setAttribute('aria-labelledby','tv-calendar-title');
 tvCalendar={input,trigger:input.tvDateButton,panel,year:day.getFullYear(),month:day.getMonth(),view:'days'};input.tvDateButton.setAttribute('aria-expanded','true');panel.popover='manual';(input.closest('dialog')||document.body).append(panel);panel.showPopover();tvDrawCalendar();
 const rect=input.tvDateButton.getBoundingClientRect(),width=Math.min(336,innerWidth-24),height=Math.min(panel.scrollHeight,innerHeight-24);panel.style.width=width+'px';panel.style.left=Math.max(12,Math.min(rect.left,innerWidth-width-12))+'px';panel.style.top=Math.max(12,Math.min(rect.bottom+height+20>innerHeight&&rect.top>height+12?rect.top-height-8:rect.bottom+8,innerHeight-height-12))+'px';
 panel.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button||button.disabled)return;const state=tvCalendar;if(!state)return;
  if(button.hasAttribute('data-calendar-close')){tvCloseCalendar();return;}
  if(button.hasAttribute('data-calendar-clear')){tvChooseDate('');return;}
  if(button.hasAttribute('data-calendar-today')){tvChooseDate(homeReferenceDay());return;}
  if(button.dataset.calendarDate){tvChooseDate(button.dataset.calendarDate);return;}
  if(button.hasAttribute('data-calendar-month')){state.month=Number(button.dataset.calendarMonth);state.view='days';tvDrawCalendar(true);return;}
  if(button.hasAttribute('data-calendar-year')){state.year=Number(button.dataset.calendarYear);state.view='months';tvDrawCalendar(true);return;}
  if(button.hasAttribute('data-calendar-heading')){state.view=state.view==='days'?'months':'years';state.yearBase=Math.max(1,Math.floor(state.year/12)*12);tvDrawCalendar(true);return;}
  const direction=button.hasAttribute('data-calendar-prev')?-1:1;
  if(state.view==='days'){const next=new Date(state.year,state.month+direction,1,12);state.year=next.getFullYear();state.month=next.getMonth();}else if(state.view==='months')state.year+=direction;else state.yearBase=Math.max(1,state.yearBase+direction*12);tvDrawCalendar();const control=panel.querySelector(direction<0?'[data-calendar-prev]':'[data-calendar-next]');(control?.disabled?panel.querySelector('[data-calendar-heading]'):control)?.focus({preventScroll:true});
 });
 panel.addEventListener('keydown',event=>{
  const state=tvCalendar;if(!state)return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();tvCloseCalendar();return;}
  if(event.key==='Tab'){const controls=[...panel.querySelectorAll('button:not(:disabled)')].filter(x=>x.tabIndex>=0),first=controls[0],last=controls.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}return;}
  const active=event.target.closest('[data-calendar-date]');if(!active)return;
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7},current=dt(active.dataset.calendarDate);let target;
  if(event.key in delta){current.setDate(current.getDate()+delta[event.key]);target=iso(current);}else if(event.key==='Home'||event.key==='End'){current.setDate(current.getDate()-(current.getDay()+6)%7+(event.key==='End'?6:0));target=iso(current);}else if(event.key==='PageUp'||event.key==='PageDown'){const month=current.getMonth()+(event.key==='PageUp'?-1:1),last=new Date(current.getFullYear(),month+1,0,12).getDate();target=iso(new Date(current.getFullYear(),month,Math.min(current.getDate(),last),12));}else return;
  event.preventDefault();if(!tvCalendarAllowed(input,target))return;const next=dt(target);state.year=next.getFullYear();state.month=next.getMonth();tvDrawCalendar();panel.querySelectorAll('[data-calendar-date]').forEach(x=>x.tabIndex=x.dataset.calendarDate===target?0:-1);panel.querySelector('[data-calendar-date="'+target+'"]')?.focus({preventScroll:true});
 });
 queueMicrotask(()=>{if(tvCalendar?.panel===panel)(panel.querySelector('.tv-calendar-day[tabindex="0"]')||panel).focus({preventScroll:true});});
}
document.addEventListener('pointerdown',event=>{if(tvCalendar&&!tvCalendar.panel.contains(event.target)&&event.target!==tvCalendar.trigger&&!tvCalendar.trigger.contains(event.target))tvCloseCalendar(false);},true);
document.addEventListener('submit',event=>{for(const input of event.target.querySelectorAll('input.tv-native-date')){if(input.disabled)continue;if((input.dataset.calendarRequired==='true'&&!input.value)||input.value&&!tvCalendarAllowed(input,input.value)){event.preventDefault();event.stopImmediatePropagation();input.tvDateButton.focus();const error=event.target.querySelector('.portal-error');if(error)error.textContent=translateUI('Scegli una data valida.');else toast('Scegli una data valida.');return;}}},true);
window.addEventListener('resize',()=>tvCloseCalendar(false));
const tvCalendarRender=render;
render=function(){tvCloseCalendar(false);tvCalendarRender();tvEnhanceDates();};
tvEnhanceDates();
