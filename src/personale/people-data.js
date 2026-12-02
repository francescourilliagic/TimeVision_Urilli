const portalPeople = [
 {id:'francesco',name:'Francesco Urilli',job:'Consulente Business Central',team:'Business Central',location:'Roma',manager:'giulia',level:'Consultant',skills:['Processi ERP','Business Central'],tint:0},
 {id:'giulia',name:'Giulia Rossi',job:'Responsabile Business Central',team:'Business Central',location:'Roma',manager:'bc-partner',level:'Manager',skills:['Delivery','Gestione progetti'],tint:1},
 {id:'luca',name:'Luca Bianchi',job:'Consulente funzionale',team:'Business Central',location:'Milano',manager:'bc-lead',level:'Consultant',skills:['Finance','Business Central'],tint:2},
 {id:'marco',name:'Marco Conti',job:'Sviluppatore ERP',team:'Business Central',location:'Milano',manager:'bc-lead',level:'Consultant',skills:['AL','Integrazioni'],tint:3},
 {id:'sara',name:'Sara De Luca',job:'Consulente junior',team:'Business Central',location:'Roma',manager:'bc-lead',level:'Junior',skills:['Test funzionali','Business Central'],tint:4},
 {id:'elena',name:'Elena Riva',job:'People Operations',team:'People',location:'Roma',manager:'ceo',level:'Manager',skills:['Onboarding','Formazione'],tint:2},
 {id:'davide',name:'Davide Costa',job:'Supporto IT',team:'IT',location:'Milano',manager:'cto',level:'Team Leader',skills:['Accessi','Dotazioni'],tint:1}
,
 {id:'ceo',name:'Valerio Bellandi',job:'CEO',team:'Direzione',location:'Milano',manager:null,level:'Senior Partner',skills:['Strategia','Governance'],tint:1},
 {id:'cto',name:'Irene Valenti',job:'CTO',team:'Direzione',location:'Bologna',manager:'ceo',level:'Partner',skills:['Architetture cloud','Innovazione'],tint:2},
 {id:'cfo',name:'Tommaso Guidi',job:'CFO',team:'Finance',location:'Milano',manager:'ceo',level:'Partner',skills:['Controllo di gestione','Budget'],tint:3},
 {id:'bc-partner',name:'Marta Sarti',job:'Partner Business Central',team:'Business Central',location:'Roma',manager:'ceo',level:'Partner',skills:['Delivery ERP','Presales'],tint:4},
 {id:'bc-lead',name:'Paolo Ferri',job:'Team Leader Business Central',team:'Business Central',location:'Bologna',manager:'giulia',level:'Team Leader',skills:['BC Operations','Pianificazione risorse'],tint:2},
 {id:'bc-analyst',name:'Alice Monti',job:'Experienced Analyst Business Central',team:'Business Central',location:'Bologna',manager:'bc-lead',level:'Experienced Analyst',skills:['BC Finance','Riconciliazioni'],tint:4},
 {id:'crm-manager',name:'Riccardo Valli',job:'Manager CRM',team:'CRM',location:'Milano',manager:'cto',level:'Manager',skills:['Dynamics 365 Sales','Customer Service'],tint:1},
 {id:'crm-lead',name:'Claudia Serra',job:'Team Leader CRM',team:'CRM',location:'Roma',manager:'crm-manager',level:'Team Leader',skills:['Dataverse','Customer Journey'],tint:2},
 {id:'crm-consultant',name:'Filippo Nardi',job:'Consulente CRM',team:'CRM',location:'Bologna',manager:'crm-lead',level:'Consultant',skills:['Dynamics 365 Sales','Modello di sicurezza'],tint:3},
 {id:'crm-analyst',name:'Beatrice Rosi',job:'Experienced Analyst CRM',team:'CRM',location:'Milano',manager:'crm-lead',level:'Experienced Analyst',skills:['Qualità dati','Gestione lead'],tint:4},
 {id:'crm-junior',name:'Diego Fonti',job:'Junior CRM',team:'CRM',location:'Roma',manager:'crm-lead',level:'Junior',skills:['Test CRM','Import dati'],tint:0},
 {id:'bi-manager',name:'Silvia Galli',job:'Manager Power BI',team:'Power BI',location:'Bologna',manager:'cto',level:'Manager',skills:['Data governance','Fabric'],tint:1},
 {id:'bi-lead',name:'Enrico Basile',job:'Team Leader Power BI',team:'Power BI',location:'Milano',manager:'bi-manager',level:'Team Leader',skills:['Modelli semantici','DAX'],tint:2},
 {id:'bi-consultant',name:'Viola Greco',job:'Consulente Power BI',team:'Power BI',location:'Roma',manager:'bi-lead',level:'Consultant',skills:['DAX','Power Query'],tint:4},
 {id:'bi-analyst',name:'Nicolò Rinaldi',job:'Experienced Analyst Power BI',team:'Power BI',location:'Bologna',manager:'bi-lead',level:'Experienced Analyst',skills:['KPI Finance','Visualizzazione dati'],tint:3},
 {id:'bi-junior',name:'Emma Pellegrini',job:'Junior Power BI',team:'Power BI',location:'Milano',manager:'bi-lead',level:'Junior',skills:['Power Query','Test report'],tint:0},
 {id:'lc-manager',name:'Federico Lotti',job:'Manager Low Code',team:'Low Code',location:'Roma',manager:'cto',level:'Manager',skills:['Power Platform','Governance ambienti'],tint:1},
 {id:'lc-lead',name:'Camilla Bruni',job:'Team Leader Low Code',team:'Low Code',location:'Bologna',manager:'lc-manager',level:'Team Leader',skills:['Power Apps','ALM'],tint:2},
 {id:'lc-consultant',name:'Leonardo Fabbri',job:'Consulente Low Code',team:'Low Code',location:'Milano',manager:'lc-lead',level:'Consultant',skills:['Power Automate','Dataverse'],tint:3},
 {id:'lc-analyst',name:'Arianna Vitale',job:'Experienced Analyst Low Code',team:'Low Code',location:'Roma',manager:'lc-lead',level:'Experienced Analyst',skills:['Process mining','Power Apps'],tint:4},
 {id:'lc-junior',name:'Gabriele Martini',job:'Junior Low Code',team:'Low Code',location:'Bologna',manager:'lc-lead',level:'Junior',skills:['Canvas apps','Test automazioni'],tint:0},
 {id:'procurement',name:'Diana Leoni',job:'Responsabile acquisti',team:'Procurement',location:'Milano',manager:'cfo',level:'Manager',skills:['Fornitori','Ordini'],tint:2},
 {id:'facilities',name:'Michele Riva',job:'Responsabile sedi',team:'Facilities',location:'Bologna',manager:'cfo',level:'Manager',skills:['Spazi','Sicurezza sedi'],tint:3}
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
// Training preparation only: internal completion is not a Microsoft credential.
portalCourses.push(
 {id:'mb800',title:'MB-800 · Business Central Functional Consultant',type:'Preparazione esame Microsoft',due:'2026-12-18',lessons:[['finance','BC Finance','Configura contabilità generale, dimensioni, IVA e riconciliazioni bancarie su Generative Bionics · CL_2483.'],['operations','BC Operations','Verifica acquisti, magazzino e produzione sulla commessa 24/1183.'],['uat','Laboratorio UAT','Prepara test end-to-end con esiti e criteri di accettazione.']]},
 {id:'mb820',title:'MB-820 · Business Central Developer',type:'Preparazione esame Microsoft',due:'2026-12-21',lessons:[['al','Estensioni AL','Definisci tabelle, pagine ed eventi mantenendo il perimetro di una estensione.'],['api','API e integrazioni','Progetta API, gestione errori e autenticazione per integrazioni BC.'],['tests','Test e rilascio','Automatizza i test e documenta la pipeline di rilascio.']]},
 {id:'pl300',title:'PL-300 · Power BI Data Analyst',type:'Preparazione esame Microsoft',due:'2026-12-22',lessons:[['query','Power Query','Prepara dati Finance da Business Central e verifica qualità e granularità.'],['dax','Modello e DAX','Crea misure di margine e scostamento budget su un modello a stella.'],['rls','Sicurezza e distribuzione','Configura RLS per responsabile e verifica la distribuzione dei report.']]},
 {id:'pl400',title:'PL-400 · Power Platform Developer',type:'Preparazione esame Microsoft',due:'2026-12-23',lessons:[['dataverse','Dataverse','Progetta tabelle e ruoli di sicurezza per il processo richieste.'],['automate','Power Automate','Gestisci approvazioni, retry e idempotenza delle automazioni.'],['alm','ALM','Distribuisci soluzioni gestite tra sviluppo, test e produzione.']]},
 {id:'crm-lab',title:'Dynamics 365 CRM · Sales e Customer Service',type:'Laboratorio AGIC',due:'2026-12-17',lessons:[['sales','Pipeline Sales','Qualifica lead e opportunità e verifica la qualità dei dati cliente.'],['service','Customer Service','Configura code, SLA e regole di assegnazione dei casi.'],['security','Sicurezza CRM','Verifica business unit, team e privilegi Dataverse.']]}
);
const portalGoals = [
 {id:'finance2026',title:'Riconciliazioni Finance BC 2026',unit:'scenari',start:0,target:12,initial:8,due:'2026-12-18',description:'Validare contabilità, IVA e riconciliazioni su Generative Bionics · 24/1183.'},
 {id:'operations2026',title:'UAT Operations BC 2026',unit:'test',start:0,target:24,initial:18,due:'2026-12-22',description:'Coprire acquisti, magazzino e produzione con casi approvati dal referente di progetto.'},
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
const portalEvent = {title:'Incontro della community Business Central',date:'2026-12-10',time:'12:00',place:'Online',body:'Il team condivide un caso di test riutilizzabile e discute le novità del progetto.'};
