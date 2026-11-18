const chargeTarget = 85;
const referenceYear = Number(TimeVision.today.slice(0,4));
let chargeYear = referenceYear;
let chargeMonth = Number(TimeVision.today.slice(5,7))-1;
const chargeNumber = new Intl.NumberFormat('it-IT',{maximumFractionDigits:2});
const chargeMonthName = (month,style='long') => new Intl.DateTimeFormat('it-IT',{month:style}).format(new Date(referenceYear,month,1));
const percentLabel = value => value===null ? '—' : chargeNumber.format(value)+'%';
const hoursLabel = value => chargeNumber.format(value)+' h';

function chargeability(){
 const report=TimeVision.chargeability(chargeYear);
 const {annual,months}=report;
 const month=months[chargeMonth];
 const years=new Set([referenceYear,referenceYear-1,chargeYear,...TimeVision.snapshot().entries.map(e=>Number(e.date?.slice(0,4))).filter(y=>y>=1900&&y<=9999)]);
 const gap=annual.percent===null?null:Math.round((annual.percent-chargeTarget)*100)/100;
 return `<section class="panel charge-panel" aria-labelledby="charge-title">
 <div class="section-line"><h2 id="charge-title">Chargeability</h2><select id="charge-year" aria-label="Anno chargeability">${[...years].sort((a,b)=>b-a).map(year=>`<option${year===chargeYear?' selected':''}>${year}</option>`).join('')}</select></div>
 <div class="charge-kpis"><div><span>Chargeability annua</span><strong data-annual-rate>${percentLabel(annual.percent)}</strong></div><div><span>Obiettivo annuo</span><strong>${percentLabel(chargeTarget)}</strong></div></div>
 <p class="charge-gap">${gap===null?'Nessuna ora classificata nell’anno.':gap===0?'Obiettivo raggiunto.':`${chargeNumber.format(Math.abs(gap))} punti percentuali ${gap<0?'all’obiettivo':'sopra l’obiettivo'}`}</p>
 <h3>Andamento mensile</h3>
 ${chargeChart(months)}
 <div class="charge-legend"><span><i></i>Chargeable</span><span><i></i>Non chargeable</span></div>
 <div class="charge-month-control"><button type="button" data-charge-step="-1" aria-label="Mese precedente" ${chargeMonth===0?'disabled':''}>‹</button><label><span class="portal-sr-only">Mese chargeability</span><select id="charge-month">${months.map((_,i)=>`<option value="${i}" ${i===chargeMonth?'selected':''}>${chargeMonthName(i)} ${chargeYear}</option>`).join('')}</select></label><button type="button" data-charge-step="1" aria-label="Mese successivo" ${chargeMonth===11?'disabled':''}>›</button></div>
 <div class="charge-values" aria-live="polite" aria-atomic="true">
  <div><span>Chargeable</span><strong>${month.classified?hoursLabel(month.chargeable):'—'}</strong><small>${percentLabel(month.percent)}</small></div>
  <div><span>Non chargeable</span><strong>${month.classified?hoursLabel(month.nonChargeable):'—'}</strong><small>${percentLabel(month.percent===null?null:(10000-Math.round(month.percent*100))/100)}</small></div>
 </div>
 ${month.percent===null?'<p class="charge-note">Nessuna ora classificata per questo mese.</p>':''}
 ${annual.unclassified?`<p class="charge-note">Ore da classificare: ${hoursLabel(month.unclassified)} nel mese, ${hoursLabel(annual.unclassified)} nell’anno.</p>`:''}
 ${page==='statistiche'?'':`<a class="text-link charge-link" href="#statistiche">Dettaglio ore ${icon('arrow')}</a>`}
 </section>`;
}

function chargeChart(months){
 const x=i=>i*20,y=p=>100-p;
 const categoryValue=(month,key)=>key==='chargeable'?month.percent:100-month.percent;
 const plot=key=>{
  let path='',connected=false;
  for(const [i,month] of months.entries()){
   if(month.percent===null){connected=false;continue;}
   path+=`${connected?'L':'M'} ${x(i)} ${y(categoryValue(month,key))} `;
   connected=true;
  }
  return `<path class="charge-series ${key}" d="${path}"/>`;
 };
 return `<div class="charge-plot" aria-hidden="true">
 <div class="charge-y-labels"><span>100%</span><span>50%</span><span>0%</span></div>
 <div class="charge-plot-area"><svg viewBox="0 0 220 100" preserveAspectRatio="none">
 ${[100,50,0].map(v=>`<line class="charge-gridline" x1="0" x2="220" y1="${y(v)}" y2="${y(v)}"/>`).join('')}
 <line class="charge-target-line" x1="0" x2="220" y1="${y(chargeTarget)}" y2="${y(chargeTarget)}"/>
 <line class="charge-cursor" x1="${x(chargeMonth)}" x2="${x(chargeMonth)}" y1="0" y2="100"/>
 ${plot('chargeable')}${plot('nonChargeable')}</svg>
 ${['chargeable','nonChargeable'].flatMap(key=>months.map((month,index)=>month.percent===null?'':`<span class="charge-point ${key} ${index===chargeMonth?'selected':''}" style="left:${index/11*100}%;top:${y(categoryValue(month,key))}%"></span>`)).join('')}
 <div class="charge-hit">${months.map((_,i)=>`<span data-charge-point="${i}" title="${chargeMonthName(i)} · ${percentLabel(months[i].percent)}"></span>`).join('')}</div>
 <div class="charge-x-labels">${months.map((_,i)=>i%2===0?`<span style="left:${i/11*100}%">${chargeMonthName(i,'short').replace('.','')}</span>`:'').join('')}</div>
 </div></div>`;
}

function chargeabilityPage(){
 const {months,annual}=TimeVision.chargeability(chargeYear);
 const month=months[chargeMonth];
 const category={chargeable:'Chargeable',nonChargeable:'Non chargeable',unclassified:'Da classificare'};
 return `${heading('Ore e chargeability','Analisi delle ore registrate nel Timesheet.')}
 <div class="charge-detail-layout">${chargeability()}<section class="panel portal-table-panel"><div class="section-line"><h2>Ore per commessa</h2><span class="badge">${chargeMonthName(chargeMonth)} ${chargeYear}</span></div>
 ${month.projects.length?`<div class="table-wrap" tabindex="0" aria-label="Ore per commessa"><table><thead><tr><th>Commessa</th><th>Classificazione</th><th class="numeric">Ore</th></tr></thead><tbody>${month.projects.slice().sort((a,b)=>b.hours-a.hours).map(row=>`<tr><th scope="row"><a class="portal-inline-link" href="#timesheet/${portalEscape(row.firstDay)}">${portalEscape(row.project)}</a><small>${portalEscape(row.client)}</small></th><td>${category[row.category]}</td><td class="numeric">${hoursLabel(row.hours)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="portal-empty">Nessuna attività registrata per questo mese.</p>'}
 <p class="page-info">Calcolo dimostrativo dalle ore del Timesheet. La percentuale divide le ore chargeable per le ore di lavoro classificate. Le ore su clienti esterni sono chargeable. Le ore AGIC e le assenze approvate sono non chargeable. Le ore del periodo aperto sono provvisorie.</p></section></div>
 <section class="panel portal-table-panel charge-annual"><h2>Riepilogo per mese · ${chargeYear}</h2><div class="table-wrap" tabindex="0" aria-label="Riepilogo per mese"><table><thead><tr><th>Mese</th><th class="numeric">Chargeable</th><th class="numeric">Non chargeable</th><th class="numeric">Da classificare</th><th class="numeric">Chargeability</th></tr></thead><tbody>
 ${months.map((m,i)=>`<tr><th scope="row"><button class="portal-inline-link" data-charge-table="${i}" aria-pressed="${i===chargeMonth}">${chargeMonthName(i)}</button></th><td class="numeric">${hoursLabel(m.chargeable)}</td><td class="numeric">${hoursLabel(m.nonChargeable)}</td><td class="numeric">${hoursLabel(m.unclassified)}</td><td class="numeric">${percentLabel(m.percent)}</td></tr>`).join('')}
 </tbody><tfoot><tr><th scope="row">Totale annuo</th><td class="numeric">${hoursLabel(annual.chargeable)}</td><td class="numeric">${hoursLabel(annual.nonChargeable)}</td><td class="numeric">${hoursLabel(annual.unclassified)}</td><td class="numeric">${percentLabel(annual.percent)}</td></tr></tfoot></table></div></section>`;
}

function changeChargePeriod(control){
 render();
 document.querySelector(control)?.focus({preventScroll:true});
}
document.addEventListener('change',event=>{
 if(event.target.id==='charge-year'){
  chargeYear=Number(event.target.value);
  changeChargePeriod('#charge-year');
 }
 if(event.target.id==='charge-month'){
  chargeMonth=Number(event.target.value);
  changeChargePeriod('#charge-month');
 }
});
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-charge-step],[data-charge-point],[data-charge-table]');
 if(!button)return;
 const {chargeStep,chargePoint,chargeTable}=button.dataset;
 chargeMonth=chargeStep?chargeMonth+Number(chargeStep):Number(chargePoint??chargeTable);
 changeChargePeriod(chargeTable!==undefined?`[data-charge-table="${chargeMonth}"]`:chargeStep&&chargeMonth>0&&chargeMonth<11?`[data-charge-step="${chargeStep}"]`:'#charge-month');
});
