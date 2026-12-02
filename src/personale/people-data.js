const portalPeople = [
 {id:'francesco',name:'Francesco Urilli',job:'Consulente Business Central',team:'Business Central',location:'Roma',manager:'giulia',skills:['Processi ERP','Business Central'],tint:0},
 {id:'giulia',name:'Giulia Rossi',job:'Responsabile Business Central',team:'Business Central',location:'Roma',manager:null,skills:['Delivery','Gestione progetti'],tint:1},
 {id:'luca',name:'Luca Bianchi',job:'Consulente funzionale',team:'Business Central',location:'Milano',manager:'giulia',skills:['Finance','Business Central'],tint:2},
 {id:'marco',name:'Marco Conti',job:'Sviluppatore ERP',team:'Business Central',location:'Milano',manager:'giulia',skills:['AL','Integrazioni'],tint:3},
 {id:'sara',name:'Sara De Luca',job:'Consulente junior',team:'Business Central',location:'Roma',manager:'giulia',skills:['Test funzionali','Business Central'],tint:4},
 {id:'elena',name:'Elena Riva',job:'People Operations',team:'People',location:'Roma',manager:null,skills:['Onboarding','Formazione'],tint:2},
 {id:'davide',name:'Davide Costa',job:'Supporto IT',team:'IT',location:'Milano',manager:null,skills:['Accessi','Dotazioni'],tint:1}
];
const portalDocuments = [
 {id:'contract',title:'Contratto di lavoro',tab:'personali',type:'Rapporto di lavoro',file:'contratto-esempio.pdf',version:'1.0',date:'2026-09-01'},
 {id:'regulations',title:'Regolamento aziendale',tab:'aziendali',type:'Procedure interne',file:'regolamento-esempio.pdf',version:'2026',date:'2026-10-01',action:'read'},
 {id:'equipment',title:'Verbale di consegna dotazioni',tab:'personali',type:'Dotazioni IT',file:'dotazione-esempio.pdf',version:'1.0',date:'2026-11-11',action:'accept'},
 {id:'october',title:'Cedolino · Ottobre 2026',tab:'cedolini',type:'Cedolino',file:'cedolino-2026-10.pdf',version:'1.0',date:'2026-11-10'},
 {id:'september',title:'Cedolino · Settembre 2026',tab:'cedolini',type:'Cedolino',file:'cedolino-2026-09.pdf',version:'1.0',date:'2026-10-10'}
];
const portalOnboarding = [
 {id:'welcome',title:'Incontra il tuo referente',detail:'Fai un primo incontro con Giulia Rossi per concordare responsabilità e modalità di lavoro.'},
 {id:'profile',title:'Controlla il tuo profilo',detail:'Verifica nome e azienda dal profilo TimeVision.',href:'#profilo'},
 {id:'rules',title:'Leggi il regolamento aziendale',detail:'Apri il documento e registra la presa visione.',href:'#documenti/aziendali/regulations',document:'regulations'},
 {id:'it',title:'Verifica la consegna delle dotazioni',detail:'Confronta il materiale ricevuto con il verbale di consegna.',href:'#documenti/personali/equipment',document:'equipment'},
 {id:'course',title:'Completa la formazione iniziale',detail:'Segui i moduli introduttivi del percorso Business Central.',href:'#crescita/formazione/bc-foundations',course:'bc-foundations'}
];
const portalCourses = [
 {id:'bc-foundations',title:'Fondamenti di Business Central',type:'Percorso assegnato',due:'2026-12-15',
  lessons:[['processi','Processi ERP','Ripassa il ciclo acquisti e il ciclo vendite.'],['contabilita','Contabilità','Rivedi registrazioni, dimensioni e periodi contabili.'],['test','Test funzionali','Definisci dati, prerequisiti ed esito atteso per ogni caso.'],['rilascio','Preparazione al rilascio','Documenta validazione, rollback e consegna.']]},
 {id:'security',title:'Sicurezza digitale',type:'Percorso assegnato',due:'2026-12-04',
  lessons:[['accessi','Gestione degli accessi','Usa l’autenticazione a più fattori e segnala richieste di accesso inattese.'],['dati','Protezione dei dati','Condividi documenti attraverso i canali aziendali autorizzati.']]}
];
const portalGoals = [
 {id:'cases',title:'Documentare i casi di test BC',unit:'casi',start:4,target:16,initial:9,due:'2026-12-18',description:'Condividi nel team casi di test riutilizzabili per gli scenari di progetto.'},
 {id:'reviewtime',title:'Ridurre i tempi di revisione',unit:'giorni',start:10,target:6,initial:8,due:'2026-12-18',description:'Misura il tempo medio tra consegna del caso di test e chiusura della revisione.'}
];
const portalAssets = [
 {id:'laptop',title:'Notebook di lavoro',serial:'DEMO-NB-001',date:'2026-11-11'},
 {id:'headset',title:'Cuffie',serial:'DEMO-AU-002',date:'2026-11-11'},
 {id:'charger',title:'Alimentatore USB-C',serial:'DEMO-AL-003',date:'2026-11-11'}
];
const portalArticles = [
 {id:'hours',title:'Compilare la quindicina',category:'Timesheet',body:'Apri la quindicina, verifica i giorni lavorativi e registra le attività scegliendo cliente, commessa e task. Completa le note mancanti dal riepilogo, poi controlla e invia il periodo.',href:'#timesheet'},
 {id:'access',title:'Chiedere accesso a una commessa',category:'Commesse',body:'Apri Commesse e cerca le abilitazioni attive. Per accedere a una nuova commessa, crea una richiesta indicando cliente e progetto e segui lo stato dal portale.',href:'#commesse'},
 {id:'equipment',title:'Gestire la consegna delle dotazioni',category:'Supporto IT',body:'Controlla le dotazioni assegnate e consulta il verbale. Se trovi un dato errato, apri una richiesta di supporto indicando articolo e codice inventario.',href:'#servizi/dotazioni'}
];
const portalEvent = {title:'Incontro della community Business Central',date:'2026-11-20',time:'12:00',place:'Online',body:'Il team condivide un caso di test riutilizzabile e discute le novità del progetto.'};
