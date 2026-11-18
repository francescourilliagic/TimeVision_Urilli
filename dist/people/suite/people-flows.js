const personField=field('person','Persona','person');
const effectiveDate=field('date','Data di decorrenza','date');
const noteField=field('note','Nota','textarea',{optional:true});
const decisionReason=field('reason','Motivo','textarea');
const financeReviewer=['finance','director'];
const teamActors=['manager','hr'];
const humanResources=['hr'];
const ownTitle='title';
const yesNo=['Sì','No'];
const remember=(key='reason')=>(row,values)=>{row.data[key]=values[key];};

defineFlow('rettifiche','02','Rettifiche dei dati personali',{
 view:peopleRoles,create:['employee'],own:['employee','manager'],item:'richiesta',display:['title','date'],
 description:'Richiedi una correzione e segui la decisione HR. Il dato di origine conserva la sua decorrenza.',
 fields:[choice('title','Campo',['Contatto aziendale','Sede di lavoro','Qualifica']),field('value','Valore proposto'),effectiveDate,decisionReason],
 steps:[step('Bozza','Inviata','Invia a HR',['employee']),step('Inviata','Accolta','Accogli',['hr'],{separate:true}),step('Inviata','Rifiutata','Rifiuta',['hr'],{separate:true,fields:[decisionReason],apply:remember()})]
});
defineFlow('posizioni','03','Catalogo posizioni e livelli',{
 view:['hr','manager','recruiter','director'],create:['hr'],item:'posizione',display:['title','family','level','date'],
 description:'Consulta la famiglia professionale, le aspettative di ruolo e le versioni con decorrenza.',
 fields:[field('title','Posizione'),field('family','Famiglia professionale'),field('level','Livello'),effectiveDate,field('expectation','Competenze attese','textarea')],
 beforeCreate(data,state){if(ownRecords('posizioni',state).some(row=>row.data.title===data.title&&row.data.date===data.date))throw Error('Esiste già una versione con questa decorrenza.');},
 steps:[step('Bozza','Attiva','Pubblica versione',['hr']),step('Attiva','Archiviata','Archivia versione',['hr'])]
});
defineFlow('deleghe','04','Deleghe operative',{
 view:['manager','hr','admin'],create:['manager','hr'],own:['manager'],item:'delega',display:['title','person','from','to'],
 description:'Registra una proposta di sostituzione per periodo e risorsa. Il simulatore dei privilegi rimane separato.',
 fields:[choice('title','Perimetro',['Assenze','Presenze','Formazione']),personField,field('from','Dal','date'),field('to','Al','date')],
 beforeCreate(data){if(data.from>data.to)throw Error('La fine deve essere successiva o uguale all’inizio.');},
 steps:[step('Bozza','Proposta','Proponi delega',['manager','hr']),step('Proposta','Verificata','Verifica perimetro',['admin']),step('Verificata','Revocata','Revoca',['admin','hr'])]
});
defineFlow('rettifiche-presenza','05','Rettifiche di presenza',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'rettifica',display:['title','date'],
 start:'Richiesta',description:'Confronta l’orario registrato con l’orario richiesto. La timbratura originaria resta consultabile.',
 fields:[choice('title','Tipo di rettifica',['Entrata','Inizio pausa','Fine pausa','Uscita']),effectiveDate,field('before','Ora registrata','time'),field('after','Ora proposta','time'),decisionReason],
 beforeCreate(data,state){
  if(data.before===data.after)throw Error('Scegli un orario diverso da quello registrato.');
  Object.assign(data,revisedPunch(data,data.title,state));
 },
 steps:[step('Richiesta','Accolta','Valida rettifica',teamActors,{separate:true,apply(row,values,state){
  const proposal=revisedPunch(row.data,row.data.title,state);
  if(proposal.punchKey!==row.data.punchKey||proposal.correctedAt!==row.data.correctedAt)throw Error('La timbratura originale è cambiata.');
 }}),step('Richiesta','Rifiutata','Rifiuta rettifica',teamActors,{separate:true,fields:[decisionReason],apply:remember()})]
});
const shiftIntervalsOverlap=(a,b)=>a.from<b.to&&b.from<a.to;
function shiftInterval(date,start,end){
 if(start===end)throw Error('Entrata e uscita non possono coincidere.');
 const dayNext=new Date(date+'T12:00:00Z');dayNext.setUTCDate(dayNext.getUTCDate()+1);
 return {from:date+'T'+start,to:(end>start?date:dayNext.toISOString().slice(0,10))+'T'+end};
}
defineFlow('turni','06','Turni e copertura',{
 view:['employee','manager','hr','facilities'],create:teamActors,item:'turno',display:['date','person','from','to','site'],
 description:'Il piano conserva le bozze. Solo i turni pubblicati entrano nel calendario personale.',
 canSee:(row,actor)=>actor!=='employee'||(row.status==='Pubblicato'&&row.data.person==='francesco'),
 fields:[field('title','Nome turno'),personField,effectiveDate,field('from','Inizio','time'),field('to','Fine','time'),choice('site','Sede',['Roma','Milano'])],
 beforeCreate(data){shiftInterval(data.date,data.from,data.to);},
 steps:[step('Bozza','Pubblicato','Pubblica turno',teamActors,{apply(row,data,state){
  const d=row.data,slot=shiftInterval(d.date,d.from,d.to);
  if(ownRecords('turni',state).some(other=>other.id!==row.id&&other.status==='Pubblicato'&&other.data.person===d.person&&shiftIntervalsOverlap(slot,shiftInterval(other.data.date,other.data.from,other.data.to))))throw Error('La persona ha già un turno in questa fascia.');
  if(d.person==='francesco'&&TimeVision.snapshot().absences.some(absence=>absence.status==='Approvata'&&absence.type==='Ferie'&&absence.from<=d.date&&(absence.to||absence.from)>=d.date))throw Error('Il turno cade in una giornata di ferie approvate.');
 }}),step('Pubblicato','Annullato','Annulla turno',teamActors,{fields:[decisionReason],apply:remember()})]
});
defineFlow('cambi-turno','06','Richieste di cambio turno',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'cambio',start:'Richiesto',display:['title','date','from','to'],
 fields:[choice('title','Turno pubblicato',()=>ownRecords('turni').filter(r=>r.status==='Pubblicato'&&r.data.person==='francesco').map(r=>[r.id,`${r.data.title} · ${r.data.date} ${r.data.from}–${r.data.to}`])),effectiveDate,field('from','Inizio proposto','time'),field('to','Fine proposta','time'),decisionReason],
 describe:row=>row.data.shiftLabel,
 beforeCreate(data,state){
  const shift=ownRecords('turni',state).find(r=>r.id===data.title&&r.status==='Pubblicato'&&r.data.person==='francesco');
  if(!shift)throw Error('Il turno non è disponibile.');
  shiftInterval(data.date,data.from,data.to);
  data.shiftLabel=shift.data.title;
  data.shiftRevision=shift.revision;
 },
 steps:[step('Richiesto','Approvato','Approva cambio',teamActors,{separate:true,apply(row,values,state){
  const original=ownRecords('turni',state).find(r=>r.id===row.data.title);
  if(original?.status!=='Pubblicato'||original.revision!==row.data.shiftRevision)throw Error('Il turno originale è cambiato.');
  const {date,from,to}=row.data;
  const slot=shiftInterval(date,from,to);
  if(ownRecords('turni',state).some(other=>other.id!==original.id&&other.status==='Pubblicato'&&other.data.person===original.data.person&&shiftIntervalsOverlap(slot,shiftInterval(other.data.date,other.data.from,other.data.to))))throw Error('Il nuovo orario è già occupato.');
  if(TimeVision.snapshot().absences.some(absence=>absence.status==='Approvata'&&absence.type==='Ferie'&&absence.from<=date&&(absence.to||absence.from)>=date))throw Error('La data proposta coincide con ferie approvate.');
  Object.assign(original.data,{date,from,to});recordEvent(original,'Cambio turno approvato');
 }}),step('Richiesto','Rifiutato','Rifiuta cambio',teamActors,{fields:[decisionReason],apply:remember()})]
});
defineFlow('variazioni-assenze','08','Variazioni di assenze approvate',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'variazione',start:'In approvazione',display:['title','change','from','to'],
 description:'La richiesta conserva le date originali fino alla decisione. I periodi chiusi richiedono una rettifica dedicata.',
 fields:[choice('title','Assenza approvata',()=>TimeVision.snapshot().absences.filter(x=>x.status==='Approvata').map(x=>[x.id,`${x.type} · ${x.from}`])),choice('change','Variazione',['Annullamento','Spostamento']),field('from','Nuovo inizio','date',{optional:true}),field('to','Nuova fine','date',{optional:true}),decisionReason],
 describe:row=>row.data.absenceLabel,
 beforeCreate(data){
  const item=TimeVision.snapshot().absences.find(x=>x.id===data.title&&x.status==='Approvata');
  if(!item)throw Error('L’assenza selezionata non è più disponibile.');
  if(data.change==='Spostamento'&&(!data.from||!data.to||data.from>data.to||(item.type==='Permesso'&&data.from!==data.to)))throw Error('Indica un intervallo valido per il tipo di assenza.');
  data.original={from:item.from,to:item.to||item.from};
  data.absenceLabel=item.type+' · '+item.from;
 },
 steps:[step('In approvazione','Rifiutata','Rifiuta variazione',teamActors,{fields:[decisionReason],apply:remember()}),
 step('In approvazione','Applicata','Approva e aggiorna assenza',teamActors,{separate:true,apply(row){
  const {title,original,change,from,to}=row.data;
  TimeVision.applyAbsenceVariation(row.id,title,original,change,from,to);
 }})],
 extras:row=>`<p>Intervallo confermato all’apertura: ${portalDate(row.data.original.from)} → ${portalDate(row.data.original.to)}</p>`
});
defineFlow('assegnazioni','10','Assegnazioni di commessa',{
 view:['manager','project','finance'],create:['project'],item:'assegnazione',display:['title','person','from','to'],
 description:'Definisci perimetro e validità. L’abilitazione nel motore TimeVision segue il flusso Commesse.',
 fields:[choice('title','Commessa',['26/0921 · Progetto assistenza','26/1217 · Implementazione BC','26/0940 · Evolutive Shopware']),personField,
 choice('scope','Ruolo',['Consulente','Project manager','Approvatore commessa']),field('from','Valida dal','date'),field('to','Valida al','date')],
 beforeCreate(data){if(data.from>data.to)throw Error('Intervallo di validità non valido.');},
 steps:[step('Bozza','Attiva','Conferma assegnazione',['project']),step('Attiva','Revocata','Registra revoca',['project'],{fields:[decisionReason],apply:remember()})]
});
defineFlow('ingressi','13','Ingressi e preboarding',{
 view:['hr','tutor'],create:['hr'],item:'percorso',start:'Preparazione',display:['title','date','tutor'],
 description:'Prepara il percorso HR con un referente. L’accesso regolare e la verifica delle attività sono due passaggi distinti.',
 fields:[field('title','Persona di esempio'),effectiveDate,field('tutor','Tutor','person'),noteField],
 steps:[step('Preparazione','Preboarding','Attiva preboarding',['hr']),step('Preboarding','Ingresso','Conferma verifica HR',['hr']),
 step('Ingresso','In corso','Avvia inserimento',['hr','tutor']),step('In corso','Completato','Conferma completamento',['hr'])]
});
defineFlow('uscite','14','Uscite e cambi di ruolo',{
 view:['hr','it'],create:['hr'],item:'piano',start:'Pianificato',display:['title','person','date'],
 fields:[choice('title','Tipo',['Uscita','Trasferimento']),personField,effectiveDate,field('handover','Attività di passaggio HR','textarea')],
 mask:(row,actor)=>actor==='it'?['handover']:[],
 steps:[step('Pianificato','Attivo','Attiva piano',['hr']),step('Attivo','In verifica','Registra riconsegna',['it']),step(['In verifica','Errore servizi'],'Esito servizi verificato','Registra esito simulato',['it'],{
 fields:[choice('result','Esito controllo',['Confermato in demo','Errore']),field('reference','Riferimento del caso demo')],
 apply(row,data){row.data.serviceResult=data.result;row.data.serviceReference=data.reference;return data.result==='Errore'?'Errore servizi':null;}
 }),step('Esito servizi verificato','Concluso','Finalizza piano',['hr'])]
});
defineFlow('recruiting','15','Pipeline candidati',{
 view:hrRoles,create:hrRoles,item:'candidatura',start:'Nuovo',layout:'pipeline',display:['title','vacancy','source'],
 fields:[field('title','Nome candidato fittizio'),field('vacancy','Posizione'),choice('source','Origine',['Pipeline demo','Referral interno','Posizione approvata']),
 choice('opening','Riferimento organico',()=>ownRecords('organico').filter(row=>row.status==='In ricerca').map(row=>[row.id,row.data.recruitingReference+' · '+row.data.title]),{optional:true})],
 beforeCreate(data,state){
  if(data.source==='Posizione approvata'&&!data.opening)throw Error('Seleziona una posizione approvata in ricerca.');
  if(data.opening&&!ownRecords('organico',state).some(row=>row.id===data.opening&&row.status==='In ricerca'))throw Error('Il riferimento di organico non è più disponibile.');
  if(ownRecords('recruiting',state).some(row=>row.data.title.toLocaleLowerCase()===data.title.toLocaleLowerCase()&&row.data.vacancy.toLocaleLowerCase()===data.vacancy.toLocaleLowerCase()))throw Error('Esiste una candidatura con stesso nome e posizione. Controlla i duplicati.');
 },
 steps:[step('Nuovo','Screening','Avvia screening',hrRoles),step('Screening','Colloqui','Passa a colloqui',hrRoles),
 step('Colloqui','Offerta','Prepara offerta',hrRoles,{fields:[field('deadline','Scadenza proposta','date')],apply(row,d){row.data.deadline=d.deadline;}}),
 step('Offerta','Assunto','Trasferisci al preboarding',['hr'],{
 fields:[effectiveDate,field('tutor','Tutor','person')],apply(row,d,state){
  if(row.data.journeyId)throw Error('Il percorso è già stato creato.');
  const record={id:suiteId(),data:{title:row.data.title,date:d.date,tutor:d.tutor,source:row.id},owner:role,status:'Preparazione',revision:0,history:[]};
  if(row.data.opening){
   const opening=ownRecords('organico',state).find(item=>item.id===row.data.opening);
   if(opening?.status!=='In ricerca')throw Error('Questa posizione è già stata coperta o non è più in ricerca.');
   opening.status='Assunta';
   opening.data.hireReference=row.id;
   recordEvent(opening,'Assunzione registrata da Recruiting');
  }
  recordEvent(record,'Creato dalla candidatura');appendRecord(state,'ingressi',record);row.data.journeyId=record.id;
 }}),step(['Screening','Colloqui','Offerta'],'Non selezionato','Chiudi candidatura',hrRoles,{fields:[decisionReason],apply:remember()})],
 extras:row=>row.data.journeyId?suiteLink('ingressi/'+row.data.journeyId,'Apri percorso d’ingresso'):''
});
defineFlow('firme','16','Richieste di firma',{
 view:['employee','hr'],create:['hr'],item:'richiesta',start:'Da inviare',display:['title','version','due','signer'],
 fields:[choice('title','Facsimile da verificare',portalDocuments.filter(d=>d.tab!=='cedolini').map(doc=>doc.title)),
 field('version','Versione'),field('due','Scadenza','date'),choice('signer','Firmatario di esempio',[['francesco','Francesco Urilli']])],
 steps:[step('Da inviare','In attesa','Assegna nel portale demo',['hr']),step('In attesa','Verificata in demo','Conferma lettura per prova',['employee']),step('In attesa','Rifiutata','Rifiuta proposta',['employee'],{fields:[decisionReason],apply:remember()})],
 description:'Percorso su facsimile. La conferma locale permette di provare gli stati. Il provider di firma richiede configurazione aziendale.'
});
defineFlow('evidenze','18','Evidenze di competenza',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'evidenza',start:'Proposta',display:['title','date'],
 fields:[choice('title','Competenza',['Processi ERP','Business Central']),effectiveDate,field('evidence','Evidenza dimostrativa','textarea')],
 steps:[step('Proposta','Verificata','Valida evidenza',teamActors),step('Proposta','Respinta','Respingi evidenza',teamActors,{fields:[decisionReason],apply:remember()})]
});
const trainingSeats=['Fondamenti di Business Central','Sicurezza digitale'];
defineFlow('richieste-formazione','19','Richieste e iscrizioni formazione',{
 view:peopleRoles,create:['employee'],own:['employee'],item:'richiesta',display:['title','date','fee'],
 fields:[choice('title','Corso',trainingSeats),effectiveDate,field('fee','Costo simulato','money',{min:0}),field('motivation','Motivazione','textarea')],
 steps:[step('Bozza','In approvazione','Invia richiesta',['employee']),step('In approvazione','Approvata','Approva richiesta',teamActors,{separate:true}),
 step('In approvazione','Respinta','Respingi richiesta',teamActors,{fields:[decisionReason],apply:remember()}),
 step('Approvata','Assegnata','Assegna ultimo posto demo',['hr'],{apply(row,data,state){
  if(ownRecords('richieste-formazione',state).some(other=>other.id!==row.id&&other.status==='Assegnata'&&other.data.title===row.data.title&&other.data.date===row.data.date))throw Error('Il gruppo ha già esaurito i posti demo.');
 }})],
 extras:row=>row.status==='Assegnata'?'<a class="text-link" href="#crescita/formazione">Apri la formazione →</a>':''
});
defineFlow('performance','20','Cicli di valutazione',{
 view:['employee','manager','hr'],create:['hr'],item:'ciclo',display:['title','from','due','reviewer'],
 canSee:(row,actor)=>actor==='hr'||row.status!=='Bozza',
 fields:[field('title','Ciclo demo'),field('from','Inizio','date'),field('due','Scadenza','date'),field('reviewer','Valutatore','person'),field('question','Domanda','textarea')],
 beforeCreate(data){if(data.from>data.due)throw Error('Controlla le date del ciclo.');},
 steps:[step('Bozza','Aperto','Avvia ciclo',['hr'],{apply(row){row.data.frozenReviewer=row.data.reviewer;}}),
 step('Aperto','Risposta raccolta','Invia autovalutazione',['employee'],{fields:[field('answer','Autovalutazione demo','textarea')],apply:remember('answer')}),
 step('Risposta raccolta','In calibrazione','Verifica risposta',['manager'],{fields:[field('score','Valutazione da 1 a 5','number',{min:1,max:5,integer:true})],apply:remember('score')}),
 step('In calibrazione','Risultati pubblicati','Pubblica risultato',['hr']),step('Risultati pubblicati','Archiviato','Archivia ciclo',['hr'])],
 mask(row,actor){return actor==='employee'&&!['Risultati pubblicati','Archiviato'].includes(row.status)?['score']:[];}
});
defineFlow('obiettivi-team','21','Obiettivi di team',{
 view:['manager','hr','director'],create:['manager'],item:'obiettivo',display:['title','target','date'],
 fields:[field('title','Obiettivo'),field('initial','Valore di partenza','number'),field('target','Target','number'),effectiveDate],
 steps:[step('Bozza','Attivo','Attiva obiettivo',['manager']),
 step('Attivo','Attivo','Registra misura',['manager'],{fields:[field('measure','Valore rilevato','number')],apply:remember('measure')}),
 step('Attivo','Concluso','Concludi',['manager'])],
 extras(row){if(row.data.measure===undefined)return '';return `<p>Progresso ${percentLabel(goalProgress({start:row.data.initial,target:row.data.target},row.data.measure))}</p>`;}
});
defineFlow('feedback','22','Feedback e colloqui',{
 view:['employee','manager'],create:['employee','manager'],own:['employee','manager'],item:'feedback',
 display:['title','person','visibility'],
 canSee:(row,actor)=>row.owner===actor||(row.status==='Inviato'&&actor==='employee'&&row.data.person==='francesco'),
 fields:[field('title','Tema'),personField,choice('visibility','Visibilità',['Solo destinatario']),field('feedback','Feedback dimostrativo','textarea')],
 steps:[step('Bozza','Inviato','Conferma e condividi',['employee','manager'])],
 description:'Il testo è visibile al mittente e al destinatario nel contesto demo. Gli appunti degli incontri 1:1 restano nella loro sezione.'
});
defineFlow('bacheca','24','Bacheca e comunicazioni',{
 view:staff,create:['hr','manager'],item:'comunicazione',display:['title','audience','date'],
 canSee:(row,actor)=>row.owner===actor||row.status==='Pubblicata'&&(row.data.audience==='Tutti'||['employee','manager','project'].includes(actor)),
 fields:[field('title','Titolo'),choice('audience','Destinatari',['Tutti','Business Central']),effectiveDate,field('text','Comunicazione di esempio','textarea')],
 steps:[step('Bozza','Pubblicata','Pubblica al gruppo scelto',['hr','manager']),step('Pubblicata','Archiviata','Archivia comunicazione',['hr','manager'],{allow:(row,actor)=>row.owner===actor})]
});
defineFlow('kudos','25','Kudos e riconoscimenti',{
 view:staff,create:staff,item:'ringraziamento',display:['title','person','visibility'],
 canSee:(row,actor)=>row.owner===actor||(row.status==='Pubblicato'&&(row.data.visibility==='Community'||(actor==='employee'&&row.data.person==='francesco'))),
 fields:[field('title','Motivo del ringraziamento'),personField,choice('visibility','Visibilità',['Community','Solo destinatario']),field('message','Messaggio dimostrativo','textarea')],
 beforeCreate(data){if(role==='employee'&&data.person==='francesco')throw Error('Seleziona un collega a cui inviare il kudos.');},
 steps:[step('Bozza','Pubblicato','Pubblica ringraziamento',staff,{allow:(row,actor)=>row.owner===actor}),
 step('Pubblicato','Rimosso','Ritira ringraziamento',staff,{allow:(row,actor)=>row.owner===actor})],
 description:'Scegli l’audience prima di pubblicare. I riconoscimenti non alimentano graduatorie o valutazioni.'
});
