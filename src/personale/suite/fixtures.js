function suiteInitialTables(){
 const at='2026-11-18T09:00:00.000Z';
 const sample=(id,owner,status,data)=>({id,owner,status,data,revision:1,history:[{text:'Dati dimostrativi iniziali',actor:owner,at}]});
 return {
  posizioni:[sample('demo-posizione-bc','hr','Attiva',{title:'Consulente Business Central',family:'Delivery ERP',level:'Specialist',date:'2026-09-01',expectation:'Configura, testa e documenta i flussi funzionali.'})],
  turni:[
   sample('demo-turno-roma','manager','Pubblicato',{title:'Supporto rilascio',person:'francesco',date:'2026-11-30',from:'09:00',to:'13:00',site:'Roma'}),
   sample('demo-turno-bozza','manager','Bozza',{title:'Copertura pomeridiana',person:'marco',date:'2026-11-30',from:'14:00',to:'18:00',site:'Milano'})
  ],
  ingressi:[sample('demo-ingresso-riva','hr','Preboarding',{title:'Adele Costa · scenario demo',date:'2026-12-01',tutor:'elena',note:'Colloquio di benvenuto e verifica prima dell’ingresso.'})],
  recruiting:[sample('demo-candidatura-test','recruiter','Screening',{title:'Daria Neri · scenario demo',vacancy:'Analista applicativo',source:'Pipeline demo'})],
  performance:[sample('demo-review','hr','Aperto',{title:'Confronto di fine semestre',from:'2026-11-18',due:'2026-12-18',reviewer:'giulia',question:'Quale risultato di progetto vuoi discutere nel prossimo colloquio?',frozenReviewer:'giulia'})],
  bacheca:[sample('demo-bacheca-bc','hr','Pubblicata',{title:'Incontro community Business Central',audience:'Business Central',date:'2026-11-20',text:'Il team condivide i casi di test riutilizzabili e le novità del progetto.'})],
  inventario:[sample('demo-asset-monitor','it','Disponibile',{title:'Monitor per nuova postazione',serial:'DEMO-MON-041',category:'Monitor'})],
  applicazioni:[sample('demo-accesso','employee','Richiesta',{title:'Power BI · Lettura',due:'2026-12-18',motivation:'Consultazione dei report di progetto di esempio.'})],
  acquisti:[sample('demo-ordine-acquisto','employee','Approvata',{title:'Accessori per postazione demo',supplier:'Forniture Roma · demo',quantity:4,price:1250,motivation:'Sostituzione materiale di test.'})],
  vendite:[sample('demo-opportunita','project','Qualificata',{title:'Supporto al rilascio ERP',client:'Tanks International',value:250000,date:'2026-11-18'})],
  costi:[
   sample('demo-piano-costi','finance','Riconciliato',{title:'Costi ERP previsti',period:'2026-11',kind:'Scenario pianificato',source:'Piano HR demo',amount:150000,reference:'PIANO-ERP-DEMO',date:'2026-11-18'}),
   sample('demo-consuntivo','finance','Riconciliato',{title:'Costi ERP a consuntivo',period:'2026-11',kind:'Consuntivo',source:'ERP demo',amount:132000,reference:'ERP-GEN-DEMO',date:'2026-11-18'})
  ],
  report:[sample('demo-report-costi','finance','Disponibile',{title:'Consuntivo economico · Novembre',dataset:'finance',period:'2026-11'})],
  redazione:[sample('demo-procedura-it','it','Pubblicata',{title:'Verifica tecnica dispositivo demo',version:'1.0',date:'2026-11-18',audience:'Solo IT',text:'Verifica tecnica AGIC per il catalogo dispositivi di prova.'})],
  sondaggi:[sample('demo-enps','hr','Pubblicato',{
   title:'Clima e modalità di lavoro',question:'Quanto consiglieresti AGIC come luogo in cui lavorare?',due:'2026-12-31',threshold:3,scores:[7,8],answered:['tutor','it']
  })]
 };
}
