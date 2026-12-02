const presenceTransitions={
 'In servizio':[['pause','Inizia pausa'],['out','Registra uscita']],
 'In pausa':[['resume','Riprendi lavoro']],
 'Fuori servizio':[['in','Registra entrata']]
};
const presenceLabels={in:'Entrata',pause:'Inizio pausa',resume:'Fine pausa',out:'Uscita'};
const localPortalDay=date=>{
 const parts=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const part=type=>parts.find(item=>item.type===type).value;
 return [part('year'),part('month'),part('day')].join('-');
};
function presenceStatus(punches){
 const last=punches.at(-1)?.type;
 return last==='pause'?'In pausa':last==='in'||last==='resume'?'In servizio':'Fuori servizio';
}
function savePunch(type){
 return updatePeopleState(next=>{
  const state=presenceStatus(next.punches);
  if(!presenceTransitions[state].some(([action])=>action===type))throw Error('Lo stato della timbratura è cambiato.');
  const now=new Date();
  if(next.punches.length&&now<new Date(next.punches.at(-1).at))throw Error('L’orario attuale precede l’ultima timbratura.');
  next.punches.push({type,at:now.toISOString()});
  return presenceLabels[type]+' registrata.';
 });
}
const romeHourMinute=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit'});
const romeOffset=new Intl.DateTimeFormat('en',{timeZone:'Europe/Rome',timeZoneName:'longOffset'});
function correctedPunches(rows,state){
 const changes=new Map(ownRecords('rettifiche-presenza',state).filter(row=>row.status==='Accolta').reverse()
  .map(row=>[row.data.punchKey,row.data.correctedAt]));
 return rows.map(raw=>({...raw,originalAt:raw.at,at:changes.get(raw.type+'|'+raw.at)||raw.at}));
}
function revisedPunch(d,type,state){
 const punches=correctedPunches(peopleStore.punches,state);
 const matches=punches.map((event,index)=>({event,index})).filter(({event})=>{
  const time=new Date(event.at);
  return localPortalDay(time)===d.date&&romeHourMinute.format(time)===d.before&&presenceLabels[event.type]===type;
 });
 if(matches.length!==1)throw Error('L’orario deve identificare una registrazione univoca del registro.');
 const {event,index}=matches[0];
 const offset=romeOffset.formatToParts(new Date(event.at)).find(part=>part.type==='timeZoneName').value.replace('GMT','')||'Z';
 const next=new Date(d.date+'T'+d.after+':00'+offset);
 if(!Number.isFinite(next.getTime())||localPortalDay(next)!==d.date||romeHourMinute.format(next)!==d.after)throw Error('Orario non valido per il fuso di Roma.');
 if(next>new Date())throw Error('La rettifica non può indicare un orario futuro.');
 if((punches[index-1]&&next<=new Date(punches[index-1].at))||(punches[index+1]&&next>=new Date(punches[index+1].at)))throw Error('La rettifica altera l’ordine delle timbrature.');
 return {punchKey:event.type+'|'+event.originalAt,correctedAt:next.toISOString()};
}
function presencePage(){
 const punches=correctedPunches(peopleStore.punches,readSuite()),state=presenceStatus(punches);
 const today=localPortalDay(new Date());
 const displayTime=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'medium'});
 const netMs=punches.reduce((sum,row,index)=>{
  if(row.type!=='out'&&row.type!=='pause')return sum;
  const previous=punches[index-1];
  if(!previous)return sum;
  const start=new Date(previous.at),end=new Date(row.at);
  if(localPortalDay(end)!==today)return sum;
  return sum+Math.max(0,end-start);
 },0);
 const minutes=Math.floor(netMs/60000);
 return peopleWorkspace('Presenze','Registra entrata, pausa e uscita nella demo locale.','',`<section class="panel portal-detail"><div class="section-line"><h2>Timbratura</h2>${portalBadge(state,state==='In servizio'?'green':'')}</div>
 <p>${portalDate(today)} · Fuso orario di Roma</p><div class="portal-actions">${presenceTransitions[state].map(([type,title])=>`<button class="outline" type="button" data-punch="${type}">${title}</button>`).join('')}</div></section>
 <section class="panel portal-reviews"><div class="section-line"><h2>Registro presenze</h2>${portalBadge(`${Math.floor(minutes/60)} h ${minutes%60} min chiusi oggi`)}</div>
 ${punches.length?`<ul class="portal-history">${punches.slice().reverse().map(row=>`<li><strong>${presenceLabels[row.type]}</strong> · ${displayTime.format(new Date(row.at))}${row.originalAt!==row.at?' · Rettifica approvata':''}</li>`).join('')}</ul>`:portalEmpty('Nessuna timbratura registrata.')}
 <p class="portal-muted">Le timbrature sono salvate nel browser. Per imputare ore a cliente e commessa, apri il <a class="portal-inline-link" href="#timesheet">Timesheet</a>.</p></section>`);
}
const portalSpaces=[
 {id:'bologna-torri',name:'Sala Due Torri',place:'Bologna',capacity:10,equipment:'Schermo, videocamera e lavagna'},
 {id:'bologna-portici',name:'Scrivania Portici',place:'Bologna',capacity:1,equipment:'Monitor e docking station'},
 {id:'roma-atlas',name:'Sala Atlas',place:'Roma',capacity:6,equipment:'Schermo e videocamera'},
 {id:'roma-aurora',name:'Scrivania Aurora',place:'Roma',capacity:1,equipment:'Monitor e docking station'},
 {id:'milano-darsena',name:'Sala Darsena',place:'Milano',capacity:8,equipment:'Schermo e lavagna'},
 {id:'milano-isola',name:'Scrivania Isola',place:'Milano',capacity:1,equipment:'Monitor e docking station'}
];
const bookingActor=()=>role==='employee'?'francesco':role;
const bookingOwner=row=>row.owner||'francesco';
function lockedBooking(mutate,path){
 const save=()=>savePeopleAndOpen(mutate,path);
 return navigator.locks?.request('timevision-spazi',save)||Promise.resolve().then(save);
}
function spaces(id){
 const mine=peopleStore.bookings.filter(row=>bookingOwner(row)===bookingActor());
 const booking=(role==='facilities'?peopleStore.bookings:mine).find(row=>row.id===id);
 if(booking){
  const room=portalSpaces.find(row=>row.id===booking.space);
  return `${portalBack('servizi/spazi','Torna alle prenotazioni')}<section class="panel portal-detail"><div class="section-line"><h2>${room.name}</h2>${portalBadge(booking.cancelled?'Annullata':'Prenotata',booking.cancelled?'':'green')}</div>
  <p>${room.place} · ${portalDate(booking.date)} · ${booking.start}–${booking.end}</p><p>${room.equipment}</p>
  ${booking.cancelled||bookingOwner(booking)!==bookingActor()?'':`<button class="outline" data-booking-cancel="${booking.id}">Annulla prenotazione</button>`}</section>`;
 }
 return spaceExplorer()+`<section class="panel portal-detail"><div class="section-line"><h2>Sale e scrivanie</h2><button type="button" class="primary" data-booking-create>Prenota spazio</button></div>
 ${portalRows(portalSpaces.map(room=>`<div class="action-row"><span class="row-content"><strong>${room.name}</strong><small>${room.place} · ${room.equipment}</small></span>${portalBadge(room.capacity===1?'1 posto':room.capacity+' posti')}</div>`))}
 </section><section class="panel portal-reviews"><h2>Le mie prenotazioni</h2>${mine.length?portalRows(mine.slice().reverse().map(row=>{
  const room=portalSpaces.find(item=>item.id===row.space);
  return actionRow('calendar','',room.name,portalDate(row.date)+' · '+row.start+'–'+row.end,portalBadge(row.cancelled?'Annullata':'Prenotata',row.cancelled?'':'green'),'servizi/spazi/'+row.id);
 })):portalEmpty('Nessuna prenotazione.')}</section>`;
}
function showBookingForm(){
 const today=localPortalDay(new Date());
 const options=portalSpaces.map(room=>`<option value="${room.id}">${room.place} · ${room.name}</option>`).join('');
 showPeopleForm('Prenota spazio',`<label>Spazio<select name="space" required><option value="">Scegli sala o scrivania</option>${options}</select></label>
 <label>Data<input type="date" name="date" required min="${today}"></label>
 <div class="portal-form-pair"><label>Dalle<input name="start" type="time" required></label><label>Alle<input name="end" type="time" required></label></div>`,'Conferma prenotazione',form=>{
  const {space,date,start,end}=Object.fromEntries(form),id=crypto.randomUUID();
  return lockedBooking(next=>{
   if(date<localPortalDay(new Date())||end<=start)throw Error('Scegli un orario finale successivo all’inizio e una data valida.');
   if(!portalSpaces.some(item=>item.id===space))throw Error('Seleziona uno spazio disponibile.');
   const overlaps=next.bookings.filter(row=>!row.cancelled&&row.date===date&&start<row.end&&row.start<end);
   if(overlaps.some(row=>bookingOwner(row)===bookingActor()))throw Error('Hai già una prenotazione in questa fascia. Scegli un altro orario.');
   if(overlaps.some(row=>row.space===space)){
    const free=portalSpaces.filter(item=>!overlaps.some(row=>row.space===item.id)).map(item=>item.name);
    throw Error('Spazio occupato.'+(free.length?' Disponibili in questa fascia: '+free.join(', ')+'.':' Scegli un altro orario.'));
   }
   next.bookings.push({id,owner:bookingActor(),space,date,start,end,cancelled:false});
   return 'Prenotazione salvata nel portale demo.';
  },'servizi/spazi/'+id);
 });
}
document.addEventListener('click',event=>{
 const punch=event.target.closest('[data-punch]')?.dataset.punch;
 const booking=event.target.closest('[data-booking-cancel]')?.dataset.bookingCancel;
 try {
  if(punch)refreshPeople(savePunch(punch));
  if(event.target.closest('[data-booking-create]'))showBookingForm();
  if(booking)showPeopleForm('Annulla prenotazione','<p class="portal-muted">Lo spazio tornerà disponibile nella demo.</p>','Conferma annullamento',()=>lockedBooking(next=>{
   const row=next.bookings.find(item=>item.id===booking);
   if(!row||bookingOwner(row)!==bookingActor()||row.cancelled)throw Error('La prenotazione è già annullata.');
   row.cancelled=true;
   return 'Prenotazione annullata.';
  }));
 }catch(error){peopleAnnounce(error.message);}
});
peoplePages.presenze=presencePage;

let spaceSite='Roma',spaceDate=TimeVision.today,spaceSelected='',spaceFlat=false;
function spaceExplorer(){
 const rooms=portalSpaces.filter(r=>r.place===spaceSite);const selected=rooms.find(r=>r.id===spaceSelected)||rooms[0];
 const bookings=peopleStore.bookings.filter(r=>!r.cancelled&&r.date===spaceDate);
 const visible=bookings.filter(r=>r.space===selected.id);
 return `<section class="panel space-explorer"><div class="section-line"><div><h2>Esplora gli uffici</h2><p>Schema illustrativo delle sedi demo</p></div><button class="outline" data-space-flat aria-pressed="${spaceFlat}">${spaceFlat?'Vista 3D':'Vista dall’alto'}</button></div><div class="space-toolbar"><label>Sede<select id="space-site">${['Roma','Milano','Bologna'].map(v=>`<option ${v===spaceSite?'selected':''}>${v}</option>`).join('')}</select></label><label>Data<input id="space-date" type="date" value="${portalEscape(spaceDate)}"></label></div><div class="space-layout"><div class="space-scene"><div class="space-floor ${spaceFlat?'is-flat':''}"><div class="space-corridor">${portalEscape(spaceSite)} · AGIC</div>${rooms.map((r,i)=>`<button class="space-room room-${i} ${selected.id===r.id?'is-selected':''}" data-space-select="${r.id}" aria-pressed="${selected.id===r.id}"><span class="space-furniture">${Array.from({length:Math.min(r.capacity,6)},()=>'<i></i>').join('')}</span><strong>${r.capacity===1?'Scrivania':'Sala riunioni'}</strong><span>${bookings.filter(b=>b.space===r.id).length} prenotazioni</span></button>`).join('')}</div></div><div class="space-inspector"><h3>${portalEscape(selected.name)}</h3><p>${selected.capacity} posti · ${portalEscape(selected.equipment)}</p><p><strong>${visible.length?'Con prenotazioni':'Nessuna prenotazione'}</strong> il ${portalDate(spaceDate)}</p>${visible.map(r=>`<p>${r.start}–${r.end}${role==='facilities'||bookingOwner(r)===bookingActor()?` · <a class="text-link" href="#servizi/spazi/${r.id}">Apri prenotazione</a>`:''}</p>`).join('')}<button class="primary" data-space-book="${selected.id}">Prenota questo spazio</button><p class="portal-muted">La disponibilità oraria viene verificata alla conferma.</p></div></div><div class="space-list" aria-label="Spazi della sede">${rooms.map(r=>`<button class="outline" data-space-select="${r.id}" aria-pressed="${selected.id===r.id}">${portalEscape(r.name)} · ${r.capacity} posti</button>`).join('')}</div></section>`;
}
document.addEventListener('change',e=>{if(e.target.id==='space-site'){spaceSite=e.target.value;spaceSelected='';render();}if(e.target.id==='space-date'){spaceDate=e.target.value||TimeVision.today;render();}});
document.addEventListener('click',e=>{const pick=e.target.closest('[data-space-select]'),book=e.target.closest('[data-space-book]');if(pick){spaceSelected=pick.dataset.spaceSelect;render();}if(e.target.closest('[data-space-flat]')){spaceFlat=!spaceFlat;render();}if(book){showBookingForm();const form=document.querySelector('#people-dialog form')||document.querySelector('dialog[open] form');if(form){form.querySelector('[name=space]').value=book.dataset.spaceBook;form.querySelector('[name=date]').value=spaceDate;}}});
