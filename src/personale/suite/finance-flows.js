const eur=(key='amount',label='Importo EUR',min=.01)=>field(key,label,'money',{min,max:100000000});
const quantity=field('quantity','Quantità','number',{integer:true,min:1,max:100000});
const periodField=choice('period','Periodo di competenza',['2026-10','2026-11','2026-12','2027-01']);
const suppliers=['Dispositivi Nord · demo','Servizi Digitali · demo','Forniture Roma · demo'];
function expenseChoices(){
 return TimeVision.snapshot().expenses.filter(expense=>expense.status==='Registrata').map(expense=>[
  expense.id,expense.category+' · '+expense.date+' · '+cash(Math.round(expense.amount*100))
 ]);
}
function reviewExpense(id){
 return TimeVision.snapshot().expenses.find(item=>item.id===id&&item.status==='Registrata');
}
async function reviewSnapshot(expense){
 const payload=[expense.category,expense.date,expense.amount,expense.trace,expense.client,expense.project,expense.task,expense.note,expense.files||[]];
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)));
 return {title:expense.category,date:expense.date,amount:moneyCents(expense.amount),trace:expense.trace,files:expense.files?.length||0,receiptHash:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')};
}
function reviewReceipts(row){
 const expense=reviewExpense(row.data.expense);
 if(!expense)return portalEmpty('La spesa collegata non è più disponibile.');
 const attachments=(expense.files||[]).map(file=>{
  const safe=/^data:(application\/pdf|image\/(?:jpeg|png|webp|gif));base64,[A-Za-z0-9+/=\s]+$/i.test(file.data);
  return safe?`<a class="outline" href="${portalEscape(file.data)}" download="${portalEscape(file.name)}">${portalEscape(file.name)}</a>`:portalEscape(file.name);
 });
 return `<p>${cash(row.data.amount)} · ${portalDate(row.data.date)} · ${row.data.method==='Carta aziendale'?'Esclusa dal rimborso personale':'Pagamento personale'}</p>
 <h3>Giustificativi</h3>${attachments.length?suiteList(attachments):portalEmpty('Nessun giustificativo allegato alla spesa.')}
 ${expense.note?'<p>'+portalEscape(expense.note)+'</p>':''}`;
}
defineFlow('revisioni-spese','11','Revisione spese e rimborsi',{
 view:['employee','finance'],create:['employee'],own:['employee'],item:'revisione',start:'In verifica',display:['expense','method'],
 fields:[choice('expense','Spesa registrata',expenseChoices),choice('method','Modalità',['Personale','Carta aziendale']),noteField],
 describe:row=>row.data.title,
 async beforeCreate(data,state){
  const expense=reviewExpense(data.expense);
  if(!expense)throw Error('La spesa non è registrata o è stata modificata.');
  if(ownRecords('revisioni-spese',state).some(row=>row.data.expense===expense.id&&row.status!=='Respinta'))throw Error('Apri la revisione già presente per questa spesa.');
  if(ownRecords('transazioni',state).some(row=>row.data.expense===expense.id)&&data.method!=='Carta aziendale')throw Error('Questa spesa è collegata a una carta aziendale.');
  Object.assign(data,await reviewSnapshot(expense));
 },
 steps:[
  step('In verifica','Approvata','Approva giustificativo',['finance'],{async apply(row,d,state){
   const expense=reviewExpense(row.data.expense);
   if(!expense||row.data.receiptHash!==(await reviewSnapshot(expense)).receiptHash)throw Error('Richiedi una correzione per acquisire e verificare la versione corrente della spesa.');
   if(row.data.method==='Personale'&&ownRecords('transazioni',state).some(item=>item.data.expense===expense.id))throw Error('La spesa è collegata a una carta aziendale.');
  }}),
  step('In verifica','Da correggere','Chiedi correzione',['finance'],{fields:[decisionReason],apply:remember()}),
  step('Da correggere','In verifica','Ripresenta giustificativo',['employee'],{fields:[noteField],async apply(row,d){
   const expense=reviewExpense(row.data.expense);
   if(!expense)throw Error('La spesa registrata non è disponibile.');
   Object.assign(row.data,await reviewSnapshot(expense),d);
  }}),
  step('In verifica','Respinta','Respingi spesa',['finance'],{fields:[decisionReason],apply:remember()})
 ],extras:reviewReceipts
});
defineFlow('carte','12','Carte aziendali',{
 view:['employee','finance'],create:['employee','finance'],own:['employee'],item:'richiesta carta',start:'Richiesta',display:['title','limit','due'],
 canSee:(row,actor)=>actor==='finance'||row.owner==='employee'||row.data.person==='francesco',
 beforeCreate(data){if(role==='finance'&&!data.person)throw Error('Seleziona il titolare della carta.');if(role==='employee')data.person='francesco';},
 fields:[field('person','Titolare della carta','person',{optional:true}),choice('title','Tipo carta demo',['Virtuale di progetto','Fisica per trasferte']),eur('limit','Limite richiesto'),field('due','Validità fino al','date'),field('motivation','Motivo','textarea')],
 steps:[step('Richiesta','Approvata','Approva richiesta',['finance']),step('Richiesta','Respinta','Respingi',['finance'],{fields:[decisionReason],apply:remember()}),
 step('Approvata','Emissione simulata','Simula esito emissione',['finance'],{apply(row){row.data.providerRef='CARD-DEMO-'+row.id.slice(0,6).toUpperCase();}}),
 step('Emissione simulata','Sospensione richiesta','Registra richiesta blocco',['finance'],{fields:[decisionReason],apply:remember()})],
 extras:row=>row.data.providerRef?`<p>Riferimento demo ${portalEscape(row.data.providerRef)} · Limite ${cash(row.data.limit)}</p>`:''
});
defineFlow('transazioni','12','Transazioni e giustificativi',{
 view:['finance'],create:['finance'],item:'movimento',start:'Contabilizzata in demo',display:['title','amount','date','card'],
 description:'Il catalogo demo usa riferimenti mascherati. Il collegamento di una ricevuta preserva transazione e spesa come oggetti distinti.',
 fields:[field('title','Riferimento movimento fittizio'),choice('card','Carta di esempio',['•••• 0427','•••• 0911']),eur(),effectiveDate],
 beforeCreate(data,state){if(ownRecords('transazioni',state).some(row=>row.data.title===data.title))throw Error('Riferimento movimento già presente.');},
 steps:[step('Contabilizzata in demo','Riconciliata','Collega giustificativo',['finance'],{fields:[choice('expense','Spesa registrata',expenseChoices)],apply(row,data,state){
  const expense=TimeVision.snapshot().expenses.find(item=>item.id===data.expense&&item.status==='Registrata');
  if(!expense||moneyCents(expense.amount)!==row.data.amount)throw Error('L’importo della spesa deve coincidere con quello del movimento.');
  if(ownRecords('transazioni',state).some(item=>item.data.expense===expense.id))throw Error('Il giustificativo è già collegato a un altro movimento.');
  if(ownRecords('revisioni-spese',state).some(item=>item.status==='Approvata'&&item.data.expense===expense.id&&item.data.method==='Personale'))throw Error('Rettifica la revisione della spesa personale prima di riconciliare la carta.');
  row.data.expense=expense.id;
 }})]
});
defineFlow('variabili','31','Variabili per le paghe',{
 view:['hr','finance'],create:['hr'],item:'variabile',display:['title','person','period','amount'],
 description:'Prepara voci dimostrative per periodo e consulta gli esiti del passaggio simulato. Il cedolino resta una risorsa personale.',
 fields:[choice('title','Voce dimostrativa',['Premio variabile','Indennità trasferta']),personField,periodField,eur(),noteField],
 steps:[step('Bozza','Verificata','Verifica voce',['finance'],{separate:true}),
 step(['Verificata','Scartata'],'Pronta per export','Prepara export demo',['finance'],{apply(row){row.data.batchId||='PAY-DEMO-'+row.id.slice(0,8);}}),
 step('Pronta per export','Accettata in demo','Registra esito demo',['finance'],{fields:[choice('result','Esito',['Accettata in demo','Scartata'])],apply(row,d){return d.result;}})],
 extras:row=>row.data.batchId?`<p>Lotto ${portalEscape(row.data.batchId)} · ${cash(row.data.amount)} · ${row.data.period}</p>`:''
});
defineFlow('benefit','32','Benefit e adesioni',{
 view:['employee','hr'],create:['employee'],own:['employee'],item:'adesione',start:'Richiesto',display:['title','date'],
 description:'Catalogo dimostrativo per Italia. I servizi di esempio richiedono adesione e un esito di attivazione distinto.',
 fields:[choice('title','Servizio demo',['Supporto mobilità','Portale welfare','Buoni pasto']),effectiveDate,noteField],
 beforeCreate(data,state){
  if(ownRecords('benefit',state).some(row=>row.owner===role&&row.data.title===data.title&&row.status!=='Respinto'&&row.status!=='Cessato'))throw Error('Hai già una richiesta o un’adesione per questo servizio.');
 },
 steps:[step('Richiesto','Approvato','Approva adesione',['hr']),step('Richiesto','Respinto','Respingi adesione',['hr'],{fields:[decisionReason],apply:remember()}),
 step('Approvato','In attivazione','Prepara pratica provider',['hr']),
 step('In attivazione','Attivo in demo','Registra esito simulato',['hr']),step('Attivo in demo','Cessato','Registra cessazione',['hr'],{fields:[decisionReason],apply:remember()})]
});
defineFlow('organico','33','Pianificazione organico',{
 view:['hr','finance','director','manager','recruiter'],create:['hr','manager'],item:'posizione da coprire',display:['title','date','fte','cost'],
 summary(rows){
  const groups=new Map();
  for(const row of rows.filter(item=>['Posizione approvata','In ricerca','Assunta'].includes(item.status))){
   const value=groups.get(row.data.scenario)||{positions:0,fte:0,cents:0};
   value.positions++;value.fte+=row.data.fte;value.cents+=row.data.cost;groups.set(row.data.scenario,value);
  }
  return groups.size?specialPanel('Scenari approvati',suiteTable('Scenari',['Scenario','Posizioni','FTE contrattuale','Costo previsto annuo'],
   [...groups].map(([scenario,v])=>[portalEscape(scenario),v.positions,chargeNumber.format(v.fte),cash(v.cents)]))):'';
 },
 description:'Ogni posizione appartiene a uno scenario. L’avvio della ricerca crea un riferimento alla posizione approvata.',
 fields:[field('title','Posizione'),choice('scenario','Scenario',['Base 2027','Espansione 2027']),effectiveDate,field('fte','Quota contrattuale','number',{min:.01,max:1,unit:'FTE'}),eur('cost','Costo previsto annuo EUR')],
 steps:[step('Bozza','In revisione','Sottoponi il piano',['hr','manager']),step('In revisione','Posizione approvata','Approva posizione',['director']),step('In revisione','Respinta','Respingi posizione',['director'],{fields:[decisionReason],apply:remember()}),
 step('Posizione approvata','In ricerca','Apri riferimento recruiting',['recruiter','hr'],{apply(row){row.data.recruitingReference='HC-'+row.id.slice(0,8);}})],
 extras:row=>row.data.recruitingReference?`<p>Posizione ${portalEscape(row.data.recruitingReference)}</p>${suiteLink('recruiting','Apri pipeline')}`:''
});
defineFlow('acquisti','34','Richieste, ordini e ricezioni',{
 view:['employee','manager','procurement','finance'],create:['employee','manager'],own:['employee'],item:'richiesta acquisto',display:['title','supplier','quantity','price'],
 description:'Approva la richiesta, prepara un ordine demo e registra le consegne. Il residuo si aggiorna per ogni ricezione.',
 fields:[field('title','Articolo o servizio'),choice('supplier','Fornitore di esempio',suppliers),quantity,eur('price','Prezzo unitario EUR'),field('motivation','Esigenza','textarea')],
 steps:[step('Bozza','In approvazione','Invia richiesta',['employee','manager'],{allow:(row,actor)=>row.owner===actor}),
 step('In approvazione','Approvata','Approva richiesta',['finance'],{separate:true}),
 step('In approvazione','Respinta','Rifiuta richiesta',['finance'],{fields:[decisionReason],apply:remember()}),
 step('Approvata','Ordinata in demo','Registra ordine demo',['procurement'],{
 apply(row){row.data.order={id:'PO-DEMO-'+row.id.slice(0,6),ordered:row.data.quantity,unitPrice:row.data.price,receipts:[]};}
 }),step(['Ordinata in demo','Ricevuta parziale'],'Ricevuta completa','Registra ricezione',['procurement'],{
 fields:[field('received','Quantità ricevuta','number',{integer:true,min:1,max:100000}),field('deliveryRef','Riferimento consegna'),effectiveDate],
 apply(row,d){
  const {order}=row.data,total=order.receipts.reduce((sum,item)=>sum+item.quantity,0)+d.received;
  if(order.receipts.some(item=>item.reference===d.deliveryRef))throw Error('Consegna già registrata per questo ordine.');
  if(total>order.ordered)throw Error('La quantità supera il residuo dell’ordine.');
  order.receipts.push({quantity:d.received,reference:d.deliveryRef,date:d.date});
  return total<order.ordered?'Ricevuta parziale':'Ricevuta completa';
 }}),step('Ricevuta completa','Chiusa','Chiudi ordine',['procurement'])],
 extras(row){
  const order=row.data.order;
  if(!order)return `<p>Totale previsto ${cash(row.data.quantity*row.data.price)}</p>`;
  const received=order.receipts.reduce((sum,item)=>sum+item.quantity,0);
  return `<h3>${portalEscape(order.id)}</h3><p>${received} di ${order.ordered} unità ricevute · Residuo ${order.ordered-received}</p>
   <ul class="portal-history">${order.receipts.map(item=>`<li>${portalEscape(item.reference)} · ${item.quantity} unità · ${portalDate(item.date)}</li>`).join('')}</ul>`;
 }
});
defineFlow('vendite','35','Opportunità e preventivi',{
 view:['project','finance','director'],create:['project','finance'],item:'opportunità',start:'Nuova',layout:'pipeline',display:['title','client','value','date'],
 description:'Distingue opportunità commerciale, preventivo accettato e richiesta di bozza contabile.',
 fields:[field('title','Opportunità'),choice('client','Cliente',['Tanks International','Generative Bionics']),eur('value','Valore previsto EUR'),effectiveDate],
 steps:[step('Nuova','Qualificata','Qualifica opportunità',['project','finance']),step('Qualificata','Proposta','Prepara preventivo',['project','finance'],{
 fields:[eur('offer','Importo offerta EUR'),field('valid','Valido fino al','date')],
 apply(row,d){row.data.offerSnapshot={amount:d.offer,valid:d.valid,version:1};}
 }),step('Proposta','Vinta','Registra accettazione',['project','finance'],{apply(row){row.data.acceptedAt=demoNow();}}),
 step(['Qualificata','Proposta'],'Persa','Chiudi come persa',['project','finance'],{fields:[decisionReason],apply:remember()}),
 step('Vinta','Bozza contabile richiesta','Prepara richiesta a Finance',['finance'],{
 apply(row){row.data.draftReference='INV-DRAFT-'+row.id.slice(0,6);}
 })],
 extras(row){const offer=row.data.offerSnapshot;return offer?`<p>Preventivo v${offer.version} · ${cash(offer.amount)} · valido fino al ${portalDate(offer.valid)}</p>${row.data.draftReference?`<p>Riferimento ${portalEscape(row.data.draftReference)} · emissione preservata nel gestionale</p>`:''}`:'';}
});
defineFlow('tesoreria','43','Tesoreria e richieste pagamento',{
 view:['finance','director'],create:['finance'],item:'pagamento demo',start:'Preparata',display:['title','account','amount','document'],
 description:'I conti sono riferimenti fittizi. Autorizzazione ed esito del simulatore sono passaggi distinti.',
 fields:[field('title','Beneficiario fittizio'),choice('account','Conto demo',['Tesoreria EUR · Demo A','Tesoreria EUR · Demo B']),eur(),field('document','Riferimento documento demo')],
 beforeCreate(data,state){if(ownRecords('tesoreria',state).some(row=>row.data.document===data.document))throw Error('Esiste già una richiesta con questo documento.');},
 steps:[step('Preparata','Da autorizzare','Sottoponi autorizzazione',['finance']),
 step('Da autorizzare','Autorizzata','Autorizza simulazione',['director'],{separate:true}),
 step('Autorizzata','Simulazione in corso','Avvia simulazione',['finance'],{
 apply(row){row.data.simulationRef||='SIM-'+row.id.slice(0,8);}
 }),step(['Simulazione in corso','Errore simulazione'],'Confermata in demo','Registra risposta del simulatore',['finance'],{
 fields:[choice('result','Risposta simulatore',['Confermata in demo','Errore simulazione'])],
 apply(row,d){return d.result;}
 })],
 extras:row=>row.data.simulationRef?`<p>Correlazione simulatore ${portalEscape(row.data.simulationRef)}</p>`:''
});
function incentiveCents(data){
 return Math.round(data.base*(data.weightA*data.payoutA+data.weightB*data.payoutB)/10000);
}
defineFlow('incentivi','44','Incentivi e compensazione variabile',{
 view:['finance','hr'],create:['hr'],item:'piano incentivo',display:['title','period','base'],
 description:'Pondera i tassi di payout già trasformati dalla regola demo. Il consolidamento congela base, pesi, tassi e stima.',
 fields:[field('title','Piano di esempio'),periodField,eur('base','Base variabile EUR'),
 field('weightA','Peso obiettivo A (%)','number',{min:0,max:100,integer:true}),field('weightB','Peso obiettivo B (%)','number',{min:0,max:100,integer:true}),
 field('payoutA','Tasso payout A (%)','number',{min:0,max:100}),field('payoutB','Tasso payout B (%)','number',{min:0,max:100})],
 steps:[step('Bozza','Attivo','Verifica pesi e attiva',['hr'],{
 apply(row){if(row.data.weightA+row.data.weightB!==100)throw Error('La somma dei pesi deve essere 100%.');}
 }),step('Attivo','Consolidato','Consolida risultato demo',['finance'],{
 apply(row){const {title,period,base,weightA,weightB,payoutA,payoutB}=row.data;row.data.snapshot={title,period,base,weightA,weightB,payoutA,payoutB,result:incentiveCents(row.data),at:demoNow()};}
 }),step('Consolidato','Preparato per paghe','Prepara passaggio paghe',['finance'])],
 extras:row=>`<p>${row.data.snapshot?'Snapshot consolidato':'Stima dimostrativa'} · ${row.data.weightA+row.data.weightB===100?cash(row.data.snapshot?.result??incentiveCents(row.data)):'Completa la ponderazione al 100%'}</p>`
});
const salaryCycles=state=>ownRecords('cicli-retributivi',state);
const cyclePhase=row=>salaryCycles().find(cycle=>cycle.id===row.data.cycle)?.status;
defineFlow('cicli-retributivi','46','Cicli retributivi',{
 view:['hr','director'],create:['hr'],item:'ciclo',display:['title','period','deadline'],
 description:'Apertura, revisione e finalizzazione esplicita del ciclo. Il riepilogo mostra le proposte che bloccano la chiusura.',
 fields:[field('title','Nome ciclo demo'),periodField,field('deadline','Termine raccolta','date')],
 steps:[step('Bozza','Raccolta proposte','Apri raccolta',['hr']),
 step('Raccolta proposte','Revisione','Chiudi raccolta e avvia revisione',['hr']),
 step('Revisione','Da finalizzare','Verifica decisioni',['hr'],{apply(row,d,state){
  const proposals=ownRecords('revisioni',state).filter(item=>item.data.cycle===row.id);
  if(!proposals.length||proposals.some(item=>!['Approvata','Respinta','Ritirata'].includes(item.status)))throw Error('Servono proposte e tutti gli esiti prima di finalizzare.');
 }}),step('Da finalizzare','Chiuso','Finalizza ciclo demo',['hr'],{
 fields:[choice('confirm','Conferma importi e decorrenze',['Verificati'])],
 apply(row,d,state){
  const proposals=ownRecords('revisioni',state).filter(item=>item.data.cycle===row.id);
  if(proposals.some(item=>!['Approvata','Respinta','Ritirata'].includes(item.status)))throw Error('Esistono proposte ancora aperte.');
  const snapshot=[];
  for(const item of proposals.filter(item=>item.status==='Approvata')){
   const {person,amount,date,cycle}=item.data;
   item.data.finalSnapshot={person,amount,date,cycle,at:demoNow()};
   item.status='Finalizzata in demo';
   recordEvent(item,'Finalizzazione ciclo');
   snapshot.push({id:item.id,person,amount,date});
  }
  row.data.finalSnapshot=snapshot;
 }})],
 extras(row){
  const proposals=ownRecords('revisioni').filter(item=>item.data.cycle===row.id);
  return suiteTable('Proposte e decorrenze',['Proposta','Persona demo','Variazione','Decorrenza','Stato'],
   proposals.map(item=>[recordLink('revisioni',item,item.data.title),portalEscape(portalPerson(item.data.person).name),cash(item.data.amount),portalDate(item.data.date),portalEscape(item.status)]));
 }
});
defineFlow('revisioni','46','Revisioni salariali e promozioni',{
 view:['manager','hr','director'],create:['manager','hr'],own:['manager'],item:'proposta',display:['title','person','cycle','amount','date'],
 description:'Il proponente invia, il decisore valuta, il proprietario finalizza dal ciclo. Contratto e passaggio paghe hanno esiti separati.',
 fields:[choice('title','Motivazione',['Merito','Correzione di equità','Promozione']),personField,
 choice('cycle','Ciclo aperto',()=>salaryCycles().filter(row=>row.status==='Raccolta proposte').map(row=>[row.id,row.data.title+' · '+row.data.period])),
 eur('amount','Variazione annua simulata EUR'),effectiveDate,field('motivation','Motivazione dimostrativa','textarea')],
 beforeCreate(data,state){
  const cycle=salaryCycles(state).find(item=>item.id===data.cycle&&item.status==='Raccolta proposte');
  if(!cycle)throw Error('Il ciclo non accetta proposte.');
  if(ownRecords('revisioni',state).some(row=>row.data.cycle===data.cycle&&row.data.person===data.person&&row.status!=='Ritirata'))throw Error('Esiste già una proposta per la persona in questo ciclo.');
  data.cycleTitle=cycle.data.title;
 },
 editableStages:['Bozza'],
 steps:[step('Bozza','Presentata','Presenta proposta',['manager','hr'],{allow:(row,actor)=>row.owner===actor&&cyclePhase(row)==='Raccolta proposte'}),
 step('Bozza','Ritirata','Ritira bozza',['manager','hr'],{allow:(row,actor)=>row.owner===actor}),
 step('Presentata','Approvata','Approva proposta',['director'],{separate:true,allow:row=>cyclePhase(row)==='Revisione'}),
 step('Presentata','Respinta','Respingi proposta',['director'],{separate:true,allow:row=>cyclePhase(row)==='Revisione',fields:[decisionReason],apply:remember()})],
 extras:row=>`<p>Ciclo ${portalEscape(row.data.cycleTitle)}</p>${row.data.finalSnapshot?'<p>Proposta consolidata nella demo. Contratto e paghe in attesa dei rispettivi sistemi.</p>':''}`
});
defineFlow('costi','48','Pianificazione finanziaria e chiusure',{
 view:financeRoles,create:['finance'],item:'voce costo',display:['title','period','kind','amount','source'],
 summary(rows){
  const periods=[...new Set(rows.map(row=>row.data.period))].sort().reverse();
  if(!periods.length)return '';
  return specialPanel('Piano e consuntivo per competenza',suiteTable('Confronto costi',['Periodo','Piano','Consuntivo registrato','Scostamento'],
   periods.map(period=>{
    const group=rows.filter(row=>row.data.period===period);
    const total=kind=>{const found=group.filter(row=>row.data.kind===kind);return found.length?found.reduce((sum,row)=>sum+row.data.amount,0):null;};
    const plan=total('Scenario pianificato'),actual=total('Consuntivo');
    return [portalEscape(period),plan===null?'—':cash(plan),actual===null?'—':cash(actual),actual===null||plan===null?'—':cash(actual-plan)];
   })));
 },
 description:'Piano e consuntivo mantengono fonti, periodo di competenza e snapshot distinti.',
 fields:[field('title','Voce di costo'),periodField,choice('kind','Tipo',['Scenario pianificato','Consuntivo']),
 choice('source','Fonte di esempio',['Piano HR demo','Paghe demo','ERP demo']),eur(),field('reference','Riferimento fonte demo'),effectiveDate],
 beforeCreate(data,state){
  if(data.kind==='Consuntivo'&&data.source==='Piano HR demo')throw Error('Per un consuntivo serve una fonte paghe o ERP.');
  if(ownRecords('costi',state).some(row=>row.data.period===data.period&&row.data.kind===data.kind&&row.data.reference===data.reference))throw Error('Questo riferimento è già registrato nel periodo.');
 },
 steps:[step('Bozza','Riconciliato','Riconcilia fonte',['finance']),step('Riconciliato','Consolidato','Consolida snapshot',['director'],{separate:true,apply(row){row.data.closedSnapshot={...row.data,closedAt:demoNow()};}})],
 extras:row=>row.data.closedSnapshot?`<p>Snapshot consolidato · ${cash(row.data.closedSnapshot.amount)} · ${row.data.closedSnapshot.period}</p>`:''
});
