'use strict';
const $=selector=>document.querySelector(selector);
const paths={home:'m3 10 9-7 9 7v11h-6v-7H9v7H3V10',clock:'M12 8v5l3 2M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0',receipt:'M5 3h14v19l-3-2-4 2-4-2-3 2V3zm4 5h6m-6 4h6m-6 4h3',calendar:'M8 2v4m8-4v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z',arrow:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',down:'m5 9 7 7 7-7',moon:'M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z',sun:'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',close:'m6 6 12 12M6 18 18 6',check:'m5 12 4 4L19 6'};
function icon(name){return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=value=>Number(value).toLocaleString('it-IT',{maximumFractionDigits:2});
const dateLabel=date=>date.toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'});
let now=new Date(),periodStart,periodEnd,periodDates=[],completedDays=0;
function refreshPeriod(){
 const previous=periodStart?.getTime();
 periodStart=new Date(now.getFullYear(),now.getMonth(),now.getDate()<=15?1:16,12);
 periodEnd=new Date(now.getFullYear(),now.getMonth(),now.getDate()<=15?15:new Date(now.getFullYear(),now.getMonth()+1,0).getDate(),12);
 periodDates=[];
 for(let day=new Date(periodStart);day<=periodEnd;day.setDate(day.getDate()+1))periodDates.push(new Date(day));
 const working=periodDates.filter(day=>![0,6].includes(day.getDay())).length;
 completedDays=Math.min(3,periodDates.filter(day=>![0,6].includes(day.getDay())&&day.getDate()<=now.getDate()).length);
 $('.period-complete').innerHTML='<strong>'+completedDays+'</strong> '+(completedDays===1?'giornata completata':'giornate completate');
 $('#period-progress').value=completedDays;
 $('#period-label').textContent=periodStart.getDate()+'–'+dateLabel(periodEnd);
 $('#period-days').textContent='su '+working+' previste';
 $('#period-hours').textContent=completedDays*8+' di '+working*8+' ore registrate';
 $('#period-progress').max=working;
 if(previous&&previous!==periodStart.getTime()&&$('#detail-dialog').open&&$('#detail-dialog').dataset.kind==='period')openPeriod();
}
refreshPeriod();
document.addEventListener('visibilitychange',()=>{if(!document.hidden){now=new Date();refreshPeriod();}});
const monthly=[null,null,6,64,69,60,72,75,85,91,94,null];
const months=Array.from({length:12},(_,i)=>new Date(2026,i,1).toLocaleDateString('it-IT',{month:'long'}));
let year=2026,selectedMonth=10;
const work=[
 {client:'TANKS INTERNATIONAL SRL',project:'Tanks · Progetto assistenza',code:'26/0921',hours:542,active:true},
 {client:'GENERATIVE BIONICS SRL',project:'GBionics · Implementazione Business Central',code:'24/1183',hours:3,active:true},
 {client:'AGIC TECHNOLOGY SRL',project:'Meeting interni ed esterni',code:'18/0015',hours:1,active:false}
];
function curve(points){
 if(!points.length)return '';
 const slopes=points.slice(1).map((p,i)=>(p.y-points[i].y)/(p.x-points[i].x));
 const tangent=points.map((p,i)=>!i?(slopes[0]||0):i===points.length-1?(slopes.at(-1)||0):slopes[i-1]*slopes[i]<=0?0:2/(1/slopes[i-1]+1/slopes[i]));
 return 'M'+points[0].x+','+points[0].y+points.slice(1).map((p,i)=>{const step=(p.x-points[i].x)/3;return ' C'+(points[i].x+step)+','+(points[i].y+tangent[i]*step)+' '+(p.x-step)+','+(p.y-tangent[i+1]*step)+' '+p.x+','+p.y;}).join('');
}
function drawChart(){
 const width=Math.max(240,$('#chart').clientWidth),values=monthly.map(v=>year===2026?v:null),value=values[selectedMonth],x=i=>40+i*(width-56)/11,y=v=>218-v*1.98;
 $('#chart-svg').setAttribute('viewBox','0 0 '+width+' 245');
 const segments=[];let points=[];
 values.forEach((v,i)=>{if(v===null){if(points.length)segments.push(points);points=[];}else points.push({x:x(i),y:y(v)});});if(points.length)segments.push(points);
 const line=segments.map(curve).join(' ');
 const area=segments.map(p=>curve(p)+' L'+p.at(-1).x+',218 L'+p[0].x+',218 Z').join('');
 $('#chart-svg').innerHTML='<defs><linearGradient id="trend"><stop stop-color="#f65b2a"/><stop offset=".48" stop-color="#f23e46"/><stop offset="1" stop-color="#e5007d"/></linearGradient><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#e5007d" stop-opacity=".09"/><stop offset="1" stop-color="#e5007d" stop-opacity="0"/></linearGradient></defs>'+
 [0,25,50,75,100].map(v=>'<line class="grid" x1="40" x2="'+(width-16)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="28" y="'+(y(v)+4)+'" text-anchor="end">'+v+'%</text>').join('')+
 '<line class="target" x1="40" x2="'+(width-16)+'" y1="'+y(85)+'" y2="'+y(85)+'"/><path d="'+area+'" fill="url(#area)"/><path class="series" d="'+line+'"/>'+
 (value!==null?'<line class="cursor" x1="'+x(selectedMonth)+'" x2="'+x(selectedMonth)+'" y1="12" y2="218"/><circle class="point" cx="'+x(selectedMonth)+'" cy="'+y(value)+'" r="5"/>':'');
 $('#selected-month').textContent=months[selectedMonth]+' '+year;
 $('#charge-value').textContent=value===null?'—':num(value)+'%';
 $('#uncharge-value').textContent=value===null?'—':num(100-value)+'%';
 $('#chart-note').textContent=year!==2026?'Nessun dato disponibile per questo anno.':value===null?'Nessun dato per questo mese.':selectedMonth===10?'Novembre parziale · dati fino all’11 novembre.':'Percentuali dimostrative del mese selezionato.';
 $('#previous-month').disabled=selectedMonth===0;$('#next-month').disabled=selectedMonth===11;
 $('#annual-value').innerHTML=year===2026?'70,83<span>%</span>':'—';
 $('.annual-target p').innerHTML=year===2026?'85<span>%</span>':'—';
 $('#goal-gap').innerHTML=year===2026?'14,17 punti percentuali<br>all’obiettivo':'Nessun dato annuale';
 $('#work-year').textContent='Lavoro registrato nel '+year;
 $('#project-count').textContent=year===2026?work.length:0;$('#client-count').textContent=year===2026?new Set(work.map(x=>x.client)).size:0;
 $('#chart').setAttribute('aria-valuenow',selectedMonth+1);
 $('#chart').setAttribute('aria-valuetext',months[selectedMonth]+' '+year+': '+(value===null?'nessun dato':num(value)+'% chargeable'));
 $('#year-label').textContent=year;
 $('#year-menu').innerHTML=[2027,2026,2025,2024].map(v=>'<button type="button" data-year="'+v+'" aria-pressed="'+(year===v)+'">'+v+(year===v?icon('check'):'')+'</button>').join('');
}
$('#month-labels').innerHTML=months.map(m=>'<span>'+esc(m.slice(0,3))+'</span>').join('');
drawChart();
new ResizeObserver(drawChart).observe($('#chart'));
function chooseMonth(value){selectedMonth=Math.max(0,Math.min(11,value));drawChart();}
$('#previous-month').onclick=()=>chooseMonth(selectedMonth-1);
$('#next-month').onclick=()=>chooseMonth(selectedMonth+1);
$('#chart').addEventListener('keydown',event=>{const action={ArrowLeft:selectedMonth-1,ArrowRight:selectedMonth+1,Home:0,End:11}[event.key];if(action!==undefined){event.preventDefault();chooseMonth(action);}});
function monthAt(event){const box=$('#chart').getBoundingClientRect();return Math.round((event.clientX-box.left-40)/((box.width-56)/11));}
let dragging=false;
$('#chart').addEventListener('pointerdown',event=>{if(event.button!==0)return;dragging=true;event.currentTarget.setPointerCapture(event.pointerId);chooseMonth(monthAt(event));});
$('#chart').addEventListener('pointermove',event=>{if(dragging)chooseMonth(monthAt(event));});
for(const name of ['pointerup','pointercancel'])$('#chart').addEventListener(name,()=>dragging=false);
$('#year-menu').addEventListener('click',event=>{const button=event.target.closest('[data-year]');if(!button)return;year=Number(button.dataset.year);drawChart();$('.year-select').open=false;$('.year-select summary').focus();});
document.addEventListener('click',event=>{if(!event.target.closest('.year-select'))$('.year-select').open=false;});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&$('.year-select').open){$('.year-select').open=false;$('.year-select summary').focus();}});
const dialog=$('#detail-dialog');let dialogTrigger=null;
function openDetail(title,content,kind){
 if(!dialog.open)dialogTrigger=document.activeElement;
 dialog.dataset.kind=kind;$('#dialog-title').textContent=title;$('#dialog-content').innerHTML=content;
 if(!dialog.open)dialog.showModal();
 $('#close-dialog').focus();
}
function openPeriod(){
 let workDay=0;
 const offset=(periodStart.getDay()+6)%7;
 const cells=Array.from({length:offset},()=>'<span></span>').join('')+periodDates.map(day=>{const rest=[0,6].includes(day.getDay());if(!rest)workDay++;const hours=!rest&&workDay<=completedDays?8:0;return '<div class="calendar-cell '+(rest?'rest':hours?'complete':'')+'"><strong>'+day.getDate()+'</strong><small>'+(rest?'Riposo':hours+'/8h')+'</small></div>';}).join('');
 openDetail('La tua quindicina','<p class="muted">'+$('#period-label').textContent+'</p><p><strong>'+$('#period-hours').textContent+'</strong></p><div class="calendar-grid">'+['L','M','M','G','V','S','D'].map(v=>'<span class="calendar-weekday">'+v+'</span>').join('')+cells+'</div><p class="next-step">Anteprima del riepilogo. L’inserimento delle ore nel Timesheet web sarà il prossimo passaggio.</p>','period');
}
$('#open-period').onclick=openPeriod;
$('#close-dialog').onclick=()=>dialog.close();
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{if(dialogTrigger?.isConnected)dialogTrigger.focus();});
document.querySelectorAll('[data-panel]').forEach(button=>button.onclick=()=>{
 const kind=button.dataset.panel;
 if(kind==='projects'||kind==='clients'){
  const title=(kind==='projects'?'Commesse':'Clienti')+' · '+year;
  const rows=year===2026?work:[];
  openDetail(title,'<p class="muted">Lavoro registrato nell’anno selezionato.</p>'+rows.map(row=>'<div class="detail-row"><strong>'+esc(kind==='projects'?row.project:row.client)+'</strong><p class="muted">'+esc(kind==='projects'?row.client+' · '+row.code:'Commessa: '+row.project)+'<br>'+num(row.hours)+(row.hours===1?' ora registrata':' ore registrate')+'</p><span class="detail-meta"><i class="dot '+(row.active?'active':'')+'" aria-hidden="true"></i>'+(row.active?'Abilitazione attiva':'Nessuna abilitazione attiva')+'</span></div>').join('')+(!rows.length?'<p>Nessuna attività registrata per questo anno.</p>':''),kind);
 }else if(kind==='expenses'){
  openDetail('Spese in bozza','<p class="muted">'+$('#period-label').textContent+'</p>'+[['Pranzo di lavoro','TANKS INTERNATIONAL SRL','28,50 €'],['Trasporto','GENERATIVE BIONICS SRL','45,00 €']].map(row=>'<div class="detail-row"><div class="detail-top"><strong>'+row[0]+'</strong><span>'+row[2]+'</span></div><p class="muted">'+row[1]+'</p><span class="badge neutral">Bozza</span></div>').join('')+'<p class="next-step">L’elenco completo e la modifica delle spese arriveranno nella prossima fase.</p>',kind);
 }else openDetail('Richieste in attesa','<div class="detail-row"><div class="detail-top"><strong>Ferie</strong><span class="badge pending">In approvazione</span></div><p class="muted">23–24 novembre 2026 · 2 giornate</p><p>Approvatori: Alessio Cona, Franco Belli</p></div><p class="next-step">La gestione delle assenze web arriverà nella prossima fase.</p>',kind);
});
let theme;
try{theme=localStorage.getItem('timevision-web-theme')||'system';}catch{theme='system';}
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
 const dark=theme==='dark'||theme==='system'&&systemTheme.matches;
 document.documentElement.classList.toggle('dark',dark);
 $('#theme-toggle').innerHTML=icon(dark?'sun':'moon');
 $('#theme-toggle').setAttribute('aria-label',dark?'Attiva modalità chiara':'Attiva modalità scura');
 document.querySelector('meta[name="theme-color"]').content=dark?'#171719':'#fafafa';
}
$('#theme-toggle').onclick=()=>{theme=document.documentElement.classList.contains('dark')?'light':'dark';try{localStorage.setItem('timevision-web-theme',theme);}catch{}applyTheme();};
systemTheme.addEventListener('change',applyTheme);applyTheme();

