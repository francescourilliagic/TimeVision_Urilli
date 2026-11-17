const $ = s => document.querySelector(s);
const KEY = 'timevision-demo-v1';
const TODAY = '2026-11-11';
const people=['Alessio Cona','Franco Belli','Amedeo Tatone'];
const deliveryTasks=[
 {id:'analysis',name:'Analisi e progettazione',code:'200'},
 {id:'development',name:'Sviluppo e configurazione',code:'300'},
 {id:'workshop',name:'Workshop/Collaudi',code:'400'},
 {id:'deploy',name:'Deploy (collaudo e produzione)',code:'500'},
 {id:'golive',name:'Go-Live e Follow-Up',code:'600'},
 {id:'evolutive',name:'Evolutive',code:'700'},
 {id:'governance',name:'Governance',code:'999'}
];
const demoProject=(id,code)=>({id,name:'Commessa dimostrativa',code:`DEMO-${code}`,tasks:deliveryTasks});
const clients = [
 {id:'tanks',name:'TANKS INTERNATIONAL SRL · CL_2535',projects:[{id:'ta',name:'Tanks - Progetto assistenza',code:'26/0921',tasks:[{id:'a',name:'Analisi processi',code:'0002'},...deliveryTasks]},{id:'te',name:'Tanks - Evolutive SW',code:'26/0940',tasks:[{id:'test',name:'Test e validazione',code:'0400'},...deliveryTasks]}]},
 {id:'agic',name:'AGIC TECHNOLOGY SRL · CL_0614',projects:[{id:'meet',name:'Meeting interni ed esterni',code:'18/0015',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'sick',name:'Malattia',code:'18/0006',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'holiday',name:'Ferie',code:'18/0002',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'festivity',name:'Festività',code:'18/0001',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'training',name:'Formazione autorizzata',code:'19/0551',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'team-building',name:'Action per team building',code:'22/0752',tasks:[{id:'default',name:'Task default',code:'0000'}]},{id:'bc-extension',name:'Business Central - Investimento Extension 2026',code:'26/0597',tasks:deliveryTasks}]},
 {id:'bionics',name:'GENERATIVE BIONICS SRL · CL_2483',projects:[{id:'bc',name:'GBionics - Impl. BC Fase 2 - Magazzino - Produzione/Progetti',code:'24/1183',tasks:[{id:'mag',name:'Sviluppo e configurazione',code:'300'},{id:'uat',name:'Workshop/Collaudi',code:'400'},...deliveryTasks.filter(x=>!['development','workshop'].includes(x.id))]}]},
 {id:'blueice',name:'BLUE ICE MOUNTAIN WORKS SA · CL_2537',projects:[demoProject('blueice-demo','2537')]},
 {id:'errekappa',name:'ERREKAPPA EUROTERAPICI SPA · CL_1871',projects:[demoProject('errekappa-demo','1871')]},
 {id:'goodyear',name:'GOODYEAR OPERATION SA · CL_2227',projects:[demoProject('goodyear-demo','2227')]},
 {id:'teha',name:'TEHA GROUP SPA · CL_2262',projects:[demoProject('teha-demo','2262')]}
];
function periodDemoEntries(){return Array.from({length:15},(_,i)=>i+1).filter(d=>![0,6].includes(new Date(2026,9,d,12).getDay())).map(d=>({id:`period-demo-oct-${d}`,date:`2026-10-${String(d).padStart(2,'0')}`,client:'tanks',project:'ta',task:'a',hours:d===15?4:8,note:'Dati dimostrativi · quindicina ottobre',onsite:false}));}
const demoPeriodStates={'2026-10-16':'Elaborato','2026-09-16':'Elaborato','2026-09-01':'Elaborato','2026-08-16':'Elaborato','2026-08-01':'Elaborato'};
function stateDemoEntries(){return Object.entries(demoPeriodStates).flatMap(([start,status])=>{const year=Number(start.slice(0,4)),month=Number(start.slice(5,7)),first=Number(start.slice(8)),last=first===1?15:new Date(year,month,0).getDate();return Array.from({length:last-first+1},(_,i)=>first+i).filter(day=>![0,6].includes(new Date(year,month-1,day,12).getDay())).map((day,i)=>({id:`state-demo-${start}-${day}`,date:`${start.slice(0,8)}${String(day).padStart(2,'0')}`,client:'tanks',project:'ta',task:'a',hours:status==='In errore'&&i===0?4:8,note:'Attività dimostrativa',onsite:false}));});}
function addAbsenceExamples(data){if(!data.absences.some(x=>x.from<='2026-11-19'&&(x.to||x.from)>='2026-11-19')&&!data.entries.some(x=>x.date==='2026-11-19'))data.absences.push({id:'absence-demo-vacation',type:'Ferie',from:'2026-11-19',to:'2026-11-19',status:'Approvata',approver:'Alessio Cona',cc:'',note:'Giornata di ferie approvata'});if(!data.entries.some(x=>x.date==='2026-11-18')&&data.absences.some(x=>x.from==='2026-11-18'&&x.status==='Approvata'&&x.type==='Permesso'))data.entries.push({id:'absence-demo-work',date:'2026-11-18',client:'tanks',project:'ta',task:'a',hours:6,note:'Analisi funzionale',onsite:false});data.absenceTimesheetDemoVersion=1;return data;}
const seed = () => addAbsenceExamples({
 entries:[
 ...periodDemoEntries(),...stateDemoEntries(),
 {id:'e1',date:TODAY,client:'tanks',project:'ta',task:'a',hours:2,note:'Revisione flusso ordini',onsite:false},
 {id:'e2',date:TODAY,client:'tanks',project:'ta',task:'development',hours:2,note:'Verifica configurazione',onsite:false},
 {id:'e3',date:TODAY,client:'bionics',project:'bc',task:'mag',hours:3,note:'Test delle ubicazioni',onsite:false},
 {id:'e4',date:TODAY,client:'agic',project:'meet',task:'default',hours:1,note:'Riunione di progetto',onsite:false},
 ...['2026-11-09','2026-11-10'].map((date,i)=>({id:'past'+i,date,client:'tanks',project:'ta',task:'a',hours:8,note:'Analisi funzionale e confronto con il team',onsite:false}))],
 expenses:[{id:'x1',date:TODAY,client:'tanks',project:'ta',task:'a',category:'Pranzo di lavoro',amount:24.5,trace:'yes',note:'',files:[],status:'Bozza'},{id:'x2',date:'2026-11-10',client:'bionics',project:'bc',task:'mag',category:'Trasferta',amount:92,trace:'yes',note:'Trasferta di progetto',files:[],status:'Registrata'},{id:'x3',date:'2026-11-09',client:'tanks',project:'ta',task:'a',category:'Parcheggio',amount:30,trace:'no',note:'',files:[],status:'Registrata'}],
 absences:[{id:'l1',type:'Ferie',from:'2026-11-23',to:'2026-11-24',status:'In approvazione',approver:'Alessio Cona',cc:'',note:''},{id:'l2',type:'Permesso',from:'2026-11-18',to:'2026-11-18',start:'14:00',end:'16:00',status:'Approvata',approver:'Franco Belli',cc:'',note:''},{id:'l3',type:'Permesso',from:'2026-11-06',to:'2026-11-06',start:'09:00',end:'10:00',status:'Respinta',approver:'Amedeo Tatone',note:'',reason:'Esempio: concordare una fascia oraria alternativa con il responsabile.'}],
 permissions:[{id:'p1',client:'tanks',project:'ta',manager:'Franco Belli',unlimited:false,period:'1–30 novembre 2026',status:'Attiva',reason:''},{id:'p2',client:'bionics',project:'bc',manager:'Alessio Cona',unlimited:true,period:'',status:'Attiva',reason:''},{id:'p3',client:'tanks',project:'te',manager:'Amedeo Tatone',unlimited:false,period:'16–30 novembre 2026',status:'In approvazione',reason:'Supporto ai test'}],
 settings:{weekends:false},periodSubmissions:{},periodStates:{...demoPeriodStates},periodStatesDemoVersion:1,processedHistoryDemoVersion:1,periodDemoVersion:1
});
let storageAvailable=true, db, newWebInstall=false;
try { const raw=localStorage.getItem(KEY);newWebInstall=!raw; db=raw?JSON.parse(raw):seed(); if(!Array.isArray(db.entries)||!Array.isArray(db.expenses)||!Array.isArray(db.absences)||!Array.isArray(db.permissions)||!db.settings) throw Error(); } catch { db=seed(); }
db.periodSubmissions ||= {};
db.periodStates ||= {};
if(db.settings.notifications && Object.hasOwn(db.settings.notifications,'projectDisabled')){db.settings.notifications.projectEnabled ??= db.settings.notifications.projectDisabled;delete db.settings.notifications.projectDisabled;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
if(!db.periodStatesDemoVersion){for(const [start,status] of Object.entries(demoPeriodStates)){if(db.periodSubmissions[start]||db.periodStates[start]||db.entries.some(x=>x.date.slice(0,7)===start.slice(0,7)&&((Number(x.date.slice(8))<=15)===(Number(start.slice(8))<=15))))continue;db.periodStates[start]=status;db.entries.push(...stateDemoEntries().filter(x=>x.date.slice(0,7)===start.slice(0,7)&&((Number(x.date.slice(8))<=15)===(Number(start.slice(8))<=15))));}db.periodStatesDemoVersion=1;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
let activityExpenses=[],activityExpenseContext=null,entrySheetId=null,draftExitBaseline='';
let absenceYear=2026,absenceStatus='all',absenceLimit=20,absenceReturnPending=false;
if(!db.periodDemoVersion){if(!db.entries.some(x=>x.date.startsWith('2026-10-')))db.entries.push(...periodDemoEntries());db.periodDemoVersion=1;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
if(!db.processedHistoryDemoVersion){for(const start of Object.keys(db.periodStates)){if(start<'2026-11-01')db.periodStates[start]='Elaborato';}for(const start of Object.keys(db.periodSubmissions)){if(start<'2026-11-01')db.periodSubmissions[start].status='Elaborato';}db.periodStates['2026-11-01']='Aperto';delete db.periodSubmissions['2026-11-01'];db.processedHistoryDemoVersion=1;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
if(!db.absenceTimesheetDemoVersion){addAbsenceExamples(db);try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
if(!db.directoryDemoVersion){
 db.absences.forEach(x=>{if(x.approver==='Responsabile di progetto')x.approver='Alessio Cona';});
 db.permissions.forEach((x,i)=>{if(['Responsabile di commessa','Responsabile di progetto'].includes(x.manager))x.manager=people[i%people.length];});
 db.directoryDemoVersion=1;try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}
}
if(newWebInstall){const today=initialDay();if(![0,6].includes(new Date(today+'T12:00:00').getDay()))db.entries.push({id:'web-demo-missing-note',date:today,client:'tanks',project:'ta',task:'a',hours:2,note:'',onsite:false});try{localStorage.setItem(KEY,JSON.stringify(db));}catch{storageAvailable=false;}}
let copyState=null;
let calendarCollapsed=false,calendarGesture=null,calendarGestureSuppressUntil=0,weekSwipe=null,weekSwipeSuppressUntil=0,edgeBackGesture=null;
let expenseStatus='all';
let view=startupView(), date=initialDay(), screen='main', editId=null, absenceTab='upcoming', permissionTab='active', search='', month=date.slice(0,7), statYear=2026, collapsed=new Set(), draft={}, error='', files=[], busy=false, expenseSnapshot='',periodAnchor=date,returnToPeriod=false,statFiltersOpen=false;
const uid=()=>crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dt = d => new Date(d+'T12:00:00');
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const languageCatalog='Impostazioni|Settings|Einstellungen\nLingua|Language|Sprache\nSeleziona lingua|Select language|Sprache auswählen\nVisualizzazione|Appearance|Darstellung\nModalità scura|Dark mode|Dunkelmodus\nColori scuri in tutte le schermate|Dark colours on all screens|Dunkle Farben auf allen Seiten\nTrasparenza e sfocatura della navigazione|Navigation transparency and blur|Transparenz und Unschärfe der Navigation\nMostra fine settimana|Show weekends|Wochenenden anzeigen\nNascondi fine settimana|Hide weekends|Wochenenden ausblenden\nNotifiche|Notifications|Benachrichtigungen\nQuindicine, commesse, assenze e spese|Periods, projects, leave and expenses|Zeiträume, Projekte, Abwesenheiten und Ausgaben\nDati di test|Demo data|Testdaten\nRipristina dati di test|Reset demo data|Testdaten zurücksetzen\nCalendario demo: 8 ore nei giorni feriali. Le regole aziendali reali non sono ancora collegate.|Demo calendar: 8 hours on weekdays. Company rules are not connected yet.|Demokalender: 8 Stunden an Werktagen. Unternehmensregeln sind noch nicht verbunden.\nRipristina ore, spese, richieste e preferenze iniziali. Questa operazione riguarda soltanto il prototipo nel browser.|Reset hours, expenses, requests and preferences. This affects only the browser prototype.|Stunden, Ausgaben, Anträge und Einstellungen zurücksetzen. Dies betrifft nur den Browserprototyp.\nSalvataggio locale attivo.|Local storage enabled.|Lokale Speicherung aktiv.\nGli allegati di test restano nel browser; usa file piccoli.|Demo attachments stay in this browser; use small files.|Testanhänge bleiben in diesem Browser; bitte kleine Dateien verwenden.\nProfilo|Profile|Profil\nFU Profilo|FU Profile|FU Profil\nSpese|Expenses|Ausgaben\nAssenze|Leave|Abwesenheiten\nIndietro|Back|Zurück\nNome|First name|Vorname\nCognome|Last name|Nachname\nAzienda|Company|Unternehmen\nAbilitazioni commesse|Project access|Projektfreigaben\nCommesse attive e richieste|Active projects and requests|Aktive Projekte und Anträge\nPreferenze e dati di test|Preferences and demo data|Einstellungen und Testdaten\nAGIC · profilo dimostrativo|AGIC · demo profile|AGIC · Demoprofil\nPrototipo locale. Le modifiche sono salvate solo in questo browser. Nessun collegamento al gestionale TimeVision.|Local prototype. Changes are stored only in this browser. No connection to TimeVision services.|Lokaler Prototyp. Änderungen werden nur in diesem Browser gespeichert. Keine Verbindung zu TimeVision-Diensten.\nScegli quali aggiornamenti vuoi ricevere.|Choose which updates you want to receive.|Wähle die gewünschten Benachrichtigungen aus.\nQuindicina approvata|Period approved|Zeitraum genehmigt\nCommessa abilitata|Project access granted|Projektzugriff freigegeben\nFerie approvate|Holiday approved|Urlaub genehmigt\nPermessi approvati|Time off approved|Freistellung genehmigt\nNota spese accettata|Expense accepted|Ausgabe akzeptiert\nPuoi modificare queste preferenze in qualsiasi momento.|You can change these preferences at any time.|Du kannst diese Einstellungen jederzeit ändern.\nQuindicina|Period|Zeitraum\nScegli quindicina|Choose period|Zeitraum auswählen\nAperto|Open|Offen\nIn approvazione|Pending approval|Zur Genehmigung\nApprovato|Approved|Genehmigt\nApprovata|Approved|Genehmigt\nIn errore|Error|Fehlerhaft\nElaborato|Processed|Verarbeitet\nStornato|Reversed|Storniert\nDa completare|Incomplete|Unvollständig\nCompleto|Complete|Vollständig\nRiposo|Day off|Arbeitsfrei\nCompleta il timesheet|Complete timesheet|Timesheet vervollständigen\nControlla e invia|Review and submit|Prüfen und einreichen\nVisualizza quindicina|View period|Zeitraum anzeigen\nQuindicina inviata|Period submitted|Zeitraum eingereicht\nQuindicina elaborata|Period processed|Zeitraum verarbeitet\nQuindicina da verificare|Period needs review|Zeitraum prüfen\nQuindicina stornata|Period reversed|Zeitraum storniert\nPronta per l’invio|Ready to submit|Bereit zum Einreichen\nCompleta i giorni mancanti|Complete missing days|Fehlende Tage vervollständigen\nInvia in approvazione|Submit for approval|Zur Genehmigung einreichen\nSeleziona un giorno per completarlo.|Select a day to complete it.|Wähle einen Tag zum Vervollständigen.\nTutti i giorni sono completi. Puoi inviare il periodo.|All days are complete. You can submit the period.|Alle Tage sind vollständig. Du kannst den Zeitraum einreichen.\nIl periodo è in attesa di approvazione.|The period is awaiting approval.|Der Zeitraum wartet auf Genehmigung.\nIl periodo è stato approvato.|The period has been approved.|Der Zeitraum wurde genehmigt.\nIl periodo richiede una verifica.|The period needs review.|Der Zeitraum muss geprüft werden.\nL’elaborazione del periodo è completata.|Period processing is complete.|Die Verarbeitung des Zeitraums ist abgeschlossen.\nIl periodo è interessato da uno storno.|The period includes a reversal.|Der Zeitraum enthält eine Stornierung.\nGiornata completa|Day complete|Tag vollständig\nTocca un’attività per modificarla o eliminarla.|Tap an activity to edit or delete it.|Tippe auf eine Tätigkeit, um sie zu bearbeiten oder zu löschen.\nAggiungi attività|Add activity|Tätigkeit hinzufügen\nModifica attività|Edit activity|Tätigkeit bearbeiten\nElimina attività|Delete activity|Tätigkeit löschen\nAnnulla|Cancel|Abbrechen\nEliminare questa attività?|Delete this activity?|Diese Tätigkeit löschen?\nGiorno|Date|Datum\nData|Date|Datum\nOre lavorate|Hours worked|Arbeitsstunden\nSu cosa hai lavorato?|What did you work on?|Woran hast du gearbeitet?\nRiprendi un’attività recente|Use a recent activity|Letzte Tätigkeit übernehmen\nCliente|Client|Kunde\nCommessa|Project|Projekt\nSeleziona un cliente|Select a client|Kunden auswählen\nSeleziona una commessa|Select a project|Projekt auswählen\nSeleziona un task|Select a task|Aufgabe auswählen\nNota attività (facoltativa)|Activity note (optional)|Tätigkeitsnotiz (optional)\nPresso il cliente|At client site|Beim Kunden\nSalva attività|Save activity|Tätigkeit speichern\nSalva attività e spese|Save activity and expenses|Tätigkeit und Ausgaben speichern\nSpese dell’attività|Activity expenses|Ausgaben zur Tätigkeit\nAggiungi una spesa|Add an expense|Ausgabe hinzufügen\nAggiungi un’altra spesa|Add another expense|Weitere Ausgabe hinzufügen\nFacoltativo · stessi riferimenti dell’attività|Optional · same activity references|Optional · gleiche Tätigkeitszuordnung\nLa giornata è ancora da scrivere|No entries for this day yet|Noch keine Einträge für diesen Tag\nAggiungi un’attività per registrare le tue ore.|Add an activity to record your hours.|Füge eine Tätigkeit hinzu, um Stunden zu erfassen.\nLe mie spese|My expenses|Meine Ausgaben\nTotale del periodo|Period total|Summe des Zeitraums\nBozze|Drafts|Entwürfe\nBozza|Draft|Entwurf\nRegistrate|Recorded|Erfasst\nRegistrata|Recorded|Erfasst\nNuova spesa|New expense|Neue Ausgabe\nModifica spesa|Edit expense|Ausgabe bearbeiten\nSalva spesa|Save expense|Ausgabe speichern\nCausale|Expense type|Ausgabenart\nSeleziona una causale|Select expense type|Ausgabenart auswählen\nImporto (€)|Amount (€)|Betrag (€)\nPagamento tracciabile|Traceable payment|Nachverfolgbare Zahlung\nGiustificativi|Receipts|Belege\nScatta foto|Take photo|Foto aufnehmen\nAllega file|Attach file|Datei anhängen\nNota (facoltativa)|Note (optional)|Notiz (optional)\nAggiungi all’attività|Add to activity|Zur Tätigkeit hinzufügen\nRiferimento commessa|Project reference|Projektzuordnung\nPranzo di lavoro|Business lunch|Geschäftsessen\nTrasferta|Business travel|Dienstreise\nParcheggio|Parking|Parken\nAltro|Other|Sonstiges\nLe mie assenze|My leave|Meine Abwesenheiten\nApprovate|Approved|Genehmigt\nIn attesa|Pending|Ausstehend\nTutte le richieste|All requests|Alle Anträge\nRespinte|Rejected|Abgelehnt\nRespinta|Rejected|Abgelehnt\nStato richieste|Request status|Antragsstatus\nFerie|Holiday|Urlaub\nPermesso|Time off|Freistellung\nPermesso approvato|Time off approved|Freistellung genehmigt\nNuova richiesta|New request|Neuer Antrag\nInvia richiesta|Submit request|Antrag einreichen\nDal|From|Von\nAl|To|Bis\nDalle|From|Von\nAlle|To|Bis\nApprovatore|Approver|Genehmigende Person\nSeleziona approvatore|Select approver|Genehmigende Person auswählen\nPersone in copia (facoltativo)|Copy to (optional)|Kopie an (optional)\nDettaglio richiesta|Request details|Antragsdetails\nIn copia|Copy to|Kopie an\nMotivo del rifiuto|Rejection reason|Ablehnungsgrund\nRichiesta dimostrativa|Demo request|Testantrag\nGiornata intera|Full day|Ganzer Tag\nLe mie abilitazioni|My project access|Meine Projektfreigaben\nAttive|Active|Aktiv\nAttiva|Active|Aktiv\nRichieste|Requests|Anträge\nRichiedi abilitazione|Request access|Zugriff beantragen\nResponsabile|Manager|Verantwortliche Person\nSeleziona responsabile|Select manager|Verantwortliche Person auswählen\nPeriodo richiesto|Requested period|Beantragter Zeitraum\nSeleziona periodo|Select period|Zeitraum auswählen\nMotivo della richiesta|Reason for request|Antragsgrund\nSenza limiti|No time limit|Ohne Zeitbegrenzung\nDettaglio abilitazione|Access details|Freigabedetails\nAndamento mensile|Monthly trend|Monatlicher Verlauf\nChargeability annua|Annual chargeability|Jährliche Chargeability\nChargeability mensile|Monthly chargeability|Monatliche Chargeability\nObiettivo annuo|Annual target|Jahresziel\nCommesse|Projects|Projekte\nClienti|Clients|Kunden\nDettaglio ore e periodi|Hours and periods|Stunden und Zeiträume\nDettaglio periodi|Period details|Zeitraumdetails\nMese|Month|Monat\nAnno|Year|Jahr\nNovembre parziale · — nessun dato|November is partial · — no data|November unvollständig · — keine Daten\nChiudi selezione|Close selection|Auswahl schließen\nSeleziona una voce per continuare|Select an option to continue|Wähle einen Eintrag aus\nNessun risultato.|No results.|Keine Ergebnisse.\nProva un altro nome.|Try another name.|Versuche einen anderen Namen.\nNessun risultato|No results|Keine Ergebnisse\nSeleziona|Select|Auswählen\nDati salvati nel browser|Saved in this browser|Im Browser gespeichert\n';
const expenseLanguageRows=[['Nota attività','Activity note','Tätigkeitsnotiz'],['Nuova nota','New note','Neue Notiz'],['Completa le note','Complete notes','Notizen vervollständigen'],['Supporto','Support','Hilfe'],['Documentazione e guide TimeVision','TimeVision documentation and guides','TimeVision-Dokumentation und Anleitungen'],['Foto profilo','Profile photo','Profilbild'],['Modifica foto','Change photo','Foto ändern'],['Scegli foto','Choose photo','Foto auswählen'],['Cambia foto','Change photo','Foto ändern'],['Personalizza la foto del tuo profilo.','Personalise your profile photo.','Passe dein Profilbild an.'],['Stai usando una foto personalizzata.','You are using a custom photo.','Du verwendest ein eigenes Foto.'],['Rimuovi foto personalizzata','Remove custom photo','Eigenes Foto entfernen'],['Trova le risposte nella guida TimeVision.','Find answers in the TimeVision guide.','Finde Antworten in der TimeVision-Anleitung.'],['Albergo','Hotel','Hotel'],['Trasporto','Transport','Transport'],['Attività','Activity','Tätigkeit'],['Abilitazioni','Project access','Projektzugriff'],['Sola lettura','Read only','Schreibgeschützt'],['Nuova','New','Neu'],['In bozza','Drafts','Entwürfe'],['Stato della quindicina','Period status','Zeitraumstatus'],['Totale della quindicina','Period total','Summe des Zeitraums'],['Nessuna spesa in bozza','No draft expenses','Keine Ausgabenentwürfe'],['Nessuna spesa nel periodo','No expenses in this period','Keine Ausgaben in diesem Zeitraum'],['Le nuove spese compariranno qui.','New expenses will appear here.','Neue Ausgaben werden hier angezeigt.']];
const languageRows=languageCatalog.trim().split('\n').map(row=>row.split('|')).concat(expenseLanguageRows);
languageRows.push(['La tua quindicina','Your reporting period','Dein Zeitraum'],['Da tenere d’occhio','Keep an eye on','Im Blick behalten'],['Il tuo andamento','Your progress','Deine Entwicklung'],['Spese in bozza','Draft expenses','Ausgabenentwürfe'],['Richieste in attesa','Pending requests','Ausstehende Anträge'],['Nella quindicina selezionata','In the selected period','Im gewählten Zeitraum'],['Ferie e permessi','Holiday and time off','Urlaub und Freistellung']);
languageRows.push(...settingsLanguageRows);
function translateUI(text){return translateText(String(text??''),db.settings.language||'it',languageRows);}
function localizeUI(root){document.documentElement.lang=db.settings.language||'it';localizeTree(root,db.settings.language||'it',languageRows);}
const uiLocale=()=>({it:'it-IT',en:'en-GB',de:'de-DE'}[db.settings.language]||'it-IT');
const fmt = (d,opts={day:'numeric',month:'long'}) => dt(d).toLocaleDateString(uiLocale(),opts);
const num = n => Number(n).toLocaleString(uiLocale(),{maximumFractionDigits:2});
const euro = n => Number(n).toLocaleString(uiLocale(),{style:'currency',currency:'EUR'});
const sum = rows => rows.reduce((a,r)=>a+Number(r.hours),0);
const client = id => clients.find(c=>c.id===id);
const project = (c,p) => client(c)?.projects.find(x=>x.id===p);
const task = (c,p,t) => project(c,p)?.tasks.find(x=>x.id===t);
const projectText = (c,p) => { const x=project(c,p);return x?`${x.name} · ${x.code}`:''; };
const paths={calendar:'M8 2v4m8-4v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2zM7 14l3 3 6-6',chart:'M5 20V10m7 10V4m7 16V8',receipt:'M5 3h14v19l-3-2-4 2-4-2-3 2V3zm4 5h6m-6 4h6m-6 4h3',leave:'M8 2v4m8-4v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z',chevron:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',down:'m5 9 7 7 7-7',plus:'M12 5v14M5 12h14',check:'m5 12 4 4L19 6',clock:'M12 8v5l3 2M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0',briefcase:'M8 6V3h8v3M3 7h18v14H3V7zm0 6h18M10 13v3h4v-3',settings:'m9 3 1-2h4l1 2 3 2 2 1v4l-2 1-1 3v3l-3 2h-4l-2-2-3-1-2-2v-4l2-2 1-3zM16 11a4 4 0 1 1-8 0 4 4 0 0 1 8 0',info:'M12 11v6m0-10v.1M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0',trash:'M4 7h16M9 7V3h6v4M6 7l1 14h10l1-14M10 11v6m4-6v6',camera:'M3 7h4l2-3h6l2 3h4v14H3V7zm13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',clip:'m8 13 7-7a3 3 0 0 1 4 4l-9 9a5 5 0 0 1-7-7l9-9',refresh:'M20 7v6h-6M4 17v-6h6M5 7a8 8 0 0 1 14 1M19 17a8 8 0 0 1-14-1',user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 22v-3a8 8 0 0 1 16 0v3'};
paths.book='M12 5C8 2 3 3 3 3v16s5-1 9 2c4-3 9-2 9-2V3s-5-1-9 2zm0 0v16';
paths.external='M14 3h7v7m0-7L10 14M10 3H3v18h18v-7';
paths.car='M5 17H3V9l2-5h14l2 5v8h-2M5 17h14M3 10h18M6 13h2m8 0h2M5 17v3m14-3v3';
paths.meal='M4 3v6m3-6v6M4 6h3M3 9h5l-1 4v8M18 3c-3 3-4 6-4 10h4m0-10v18';
paths.bed='M3 20V5m18 15V9M3 16h18M3 9h7v7m0-7h8a3 3 0 0 1 3 3v4M6 7h1';
paths.parking='M5 3h14v18H5V3zm5 14V7h3a3 3 0 0 1 0 6h-3';
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.info}"/></svg>`;
const badge = s => `<span class="badge ${['Approvata','Attiva','Registrata'].includes(s)?'green':s==='Respinta'?'red':s==='In approvazione'?'amber':''}">${esc(s)}</span>`;
function persist(next) { try { localStorage.setItem(KEY,JSON.stringify(next));storageAvailable=true; } catch { storageAvailable=false;throw Error('Spazio del browser insufficiente: riduci gli allegati o rimuovi dati di test. I dati precedenti sono conservati.'); } db=next; }
function toast(message){$('#toast').textContent=translateUI(message);$('#toast').classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('visible'),3500);}
paths.bell='M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4';
paths.home='m3 10 9-7 9 7v11h-6v-7H9v7H3V10';

// Desktop workspace shares the mobile data, validation and editing flows.
const desktopEnabled=()=>true;
let desktopTable=false;
function desktopSidebar(){const links=[['stats','home','Home'],['timesheet','calendar','Timesheet'],['expenses','receipt','Spese'],['absences','leave','Assenze']];return `<aside class="web-sidebar"><a class="web-brand" href="/" aria-label="TimeVision Home"><img src="logo.png" alt=""><strong>TimeVision</strong></a><nav aria-label="Navigazione desktop">${links.map(([id,i,t])=>`<button data-view="${id}" class="${view===id&&screen!=='permissions'&&screen!=='settings'&&screen!=='support'?'selected':''}">${icon(i)}${t}</button>`).join('')}<button data-web-action="permissions" class="${screen==='permissions'||draft?.kind==='permission'&&screen==='form'?'selected':''}">${icon('briefcase')}Abilitazioni commesse</button></nav><div class="web-sidebar-bottom"><button data-web-action="support" class="${screen==='support'?'selected':''}">${icon('info')}Supporto</button><button data-web-action="settings" class="${screen==='settings'||screen==='notification-settings'?'selected':''}">${icon('settings')}Impostazioni</button><button data-view="profile" class="web-account">${profileAvatar()}<span><strong>Francesco Urilli</strong><small>AGIC · Profilo</small></span>${icon('chevron')}</button><a class="web-mobile-link" href="?mobile=1">Apri prototipo iPhone</a></div></aside>`;}
function desktopPeriodStrip(){const p=getPeriod();return `<section class="web-period"><div class="row"><div class="row start">${periodNavigation()}${periodBadge(p.status)}</div><span class="small muted">${p.complete} di ${p.working} giorni completi · ${num(p.recorded)}/${num(p.expected)}h</span></div><div class="web-days">${p.days.map(d=>`<button data-web-date="${d.date}" class="web-day ${d.date===date?'selected':''} ${!d.expected?'rest':d.complete?'done':'incomplete'}" aria-pressed="${d.date===date}"><span>${fmt(d.date,{weekday:'short'})} <b>${dt(d.date).getDate()}</b></span><small>${!d.expected?'Riposo':`${d.complete?icon('check'):''}${num(d.recorded)}h`}</small></button>`).join('')}</div></section>`;}
function desktopTimesheet(editor=''){const p=getPeriod();let daily=timesheet();daily=daily.slice(daily.indexOf('<div class="timesheet-day-heading">')).replace(/<button class="day-calendar-toggle"[^>]*>(.*?)<\/button>/,'<span>$1</span>').replace(/<h1 class="day-heading">(.*?)<\/h1>/,'<h2 class="day-heading">$1</h2>');if(editor)editor=editor.replace(/<h1>(.*?)<\/h1>/,'<h2>$1</h2>');if(editor&&editId)daily=daily.replace('class="entry" data-edit="'+editId+'"','class="entry web-entry-selected" data-edit="'+editId+'"');return `<header class="web-heading"><div><h1>Timesheet</h1><p>Registra le attività e controlla la quindicina</p></div><div class="row"><button class="secondary" data-web-action="table">${icon('calendar')}${desktopTable?'Vista giornaliera':'Vista tabellare'}</button><button class="primary" data-action="period-review">${icon('check')}Controlla quindicina</button></div></header>${desktopPeriodStrip()}${desktopTable&&!editor?desktopTimesheetTable(p):`<div class="web-timesheet-layout"><section class="web-day-content">${daily}</section><section class="web-editor ${editor?'is-editing':''}">${editor||`<div class="web-editor-idle"><h2>Dettaglio attività</h2><p>Seleziona un’attività per vedere e modificare ore, nota e spese collegate.</p>${hoursAvailable(date)>0&&!periodLocked(date)?primary('Aggiungi attività'):''}<div class="web-day-capacity"><strong>${num(dayAccounting(date).total)} / 8 ore</strong><span>${periodLocked(date)?periodState(date):hoursAvailable(date)>0?'Ancora '+num(hoursAvailable(date))+' ore disponibili':'Giornata completa'}</span></div><button class="list-link" data-action="period-review">Riepilogo della quindicina${icon('chevron')}</button></div>`}</section></div>`}`;}
function desktopTimesheetTable(p){const rows=[];clients.forEach(c=>c.projects.forEach(pr=>{const entries=db.entries.filter(x=>x.client===c.id&&x.project===pr.id&&x.date>=p.start&&x.date<=p.end&&!(x.absenceId&&approvedDayAbsences(x.date).some(a=>a.id===x.absenceId)));[...new Set(entries.length?entries.map(x=>x.task):db.expenses.filter(x=>x.client===c.id&&x.project===pr.id&&x.date>=p.start&&x.date<=p.end).map(x=>x.task||'').filter((t,i,a)=>t||!a.some(Boolean)))].forEach(t=>rows.push({c,pr,t,entries:entries.filter(x=>x.task===t)}));}));return `<section class="web-table-panel"><div class="row"><h2>Ore della quindicina</h2><span class="small muted">Seleziona un giorno per aprire le attività</span></div><div class="web-table-scroll"><table class="web-timesheet-table"><thead><tr><th>Cliente / Commessa / Task</th>${p.days.map(d=>`<th>${dt(d.date).getDate()}</th>`).join('')}<th>Totale</th></tr></thead><tbody>${rows.map(r=>`<tr><th><strong>${esc(r.c.name)}</strong><small>${esc(r.pr.name)}</small><span>${esc(task(r.c.id,r.pr.id,r.t)?.name||r.t)}</span></th>${p.days.map(d=>{const n=sum(r.entries.filter(x=>x.date===d.date));return `<td><button data-web-date="${d.date}" aria-label="Apri ${fmt(d.date)}">${n?num(n):'—'}</button></td>`;}).join('')}<td><b>${num(sum(r.entries))}</b></td></tr>`).join('')}<tr class="web-table-total"><th>Totale ore · incluse assenze approvate</th>${p.days.map(d=>`<td>${num(d.recorded)}</td>`).join('')}<td>${num(p.recorded)}</td></tr></tbody></table></div>${!rows.length?empty('Nessuna attività nel periodo','Apri un giorno per iniziare a compilare.'):''}</section>`;}
function desktopHome(){const source=statistics(),start=source.indexOf('<div class="row home-charge-heading">'),chart=source.indexOf('<section class="monthly-trend"'),tail=source.indexOf('<section id="home-work-summary"');return `<header class="web-heading"><div><h1>Home</h1><p>La tua attività, a colpo d’occhio</p></div><span class="web-today">${fmt(TODAY,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span></header><div class="web-home-top"><section class="web-home-period">${periodHome()}</section><section class="web-home-metrics">${source.slice(start,chart)}</section></div><div class="web-home-bottom"><section class="web-home-chart">${source.slice(chart,tail)}</section><section class="web-home-overview"><h2>Il tuo lavoro</h2>${source.slice(tail)}<h2>Richieste in attesa</h2><button class="list-link" data-view="absences">${icon('leave')}Assenze<span class="badge amber">${db.absences.filter(x=>x.status==='In approvazione').length}</span>${icon('chevron')}</button><button class="list-link" data-web-action="permissions">${icon('briefcase')}Abilitazioni commesse${icon('chevron')}</button></section></div>`;}
function desktopBody(body){if(view==='expenses'&&screen==='main')body=body.replace(/(<div class="expenses-section-heading">.*?<\/h2><\/div>)/g,'$1<div class="web-expense-columns" aria-hidden="true"><span>Causale</span><span>Cliente</span><span>Data</span><span>Importo</span></div>');if(view==='timesheet'&&(screen==='main'||screen==='form'&&draft.kind==='hours'))return desktopTimesheet(screen==='form'?body:'');if(view==='stats'&&screen==='main')return desktopHome();return `<div class="web-page web-page-${screen==='main'?view:screen} ${screen==='form'?'web-form-page':''}">${body}</div>`;}
document.addEventListener('click',e=>{if(!desktopEnabled())return;const b=e.target.closest('button');if(!b)return;if(b.dataset.webDate){e.stopImmediatePropagation();if(!saveExpenseOnLeave())return;date=b.dataset.webDate;periodAnchor=date;desktopTable=false;screen='main';render();return;}if(b.dataset.webAction){e.stopImmediatePropagation();if(!saveExpenseOnLeave())return;switch(b.dataset.webAction){case 'table':desktopTable=!desktopTable;go('main');break;case 'permissions':view='profile';search='';go('permissions');break;case 'support':view='profile';go('support');break;case 'settings':view='profile';go('settings');break;}return;}if(b.dataset.edit&&view==='timesheet'){e.stopImmediatePropagation();if(!saveExpenseOnLeave())return;startForm('hours',b.dataset.edit);}},true);
if(typeof window!=='undefined')window.addEventListener('resize',()=>{const next=desktopEnabled();if(document.documentElement.classList.contains('desktop-web')!==next){captureDraft();render();}});

const nav = () => `<nav class="nav" aria-label="Navigazione principale">${[['stats','home','Home'],['timesheet','calendar','Timesheet'],['expenses','receipt','Spese'],['absences','leave','Assenze'],['profile','user','Profilo']].map(([id,i,label])=>`<button data-view="${id}" class="${view===id?'active':''}" ${view===id?'aria-current="page"':''}>${id==='profile'?profileAvatar():icon(i)}<span>${label}</span></button>`).join('')}</nav>`;
const primary = (label,action='new',i='plus') => `<button class="primary" data-action="${action}">${i?icon(i):''}${label}</button>`;
const systemAppearance = window.matchMedia('(prefers-color-scheme: dark)');
function applyAppearance(){
 const mode=db.settings.appearance||'system';
 const dark=mode==='dark'||(mode==='system'&&systemAppearance.matches);
 document.documentElement.classList.toggle('dark-mode',dark);
 document.documentElement.style.colorScheme=dark?'dark':'light';
}
systemAppearance.addEventListener('change',applyAppearance);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)applyAppearance();});
const empty = (title,text) => `<div class="empty">${icon('calendar')}<strong>${title}</strong><div class="small">${text}</div></div>`;
let pendingDraftNavigation=null;
const pageOrigins=new Map();let renderedPageState=null;
function returnToOrigin(){const origin=pageOrigins.get(pagePositionKey());if(!origin)return false;view=origin.view;screen=origin.screen;activateSectionPeriod(origin.section);periodAnchor=origin.period;render();$('.screen').scrollTop=origin.top;return true;}
let ribbonAnchor='',ribbonBefore=28,ribbonAfter=28,ribbonOffset=null;
document.addEventListener('scroll',e=>{
 const row=e.target;if(!row.matches?.('.day-ribbon'))return;
 ribbonOffset=row.scrollLeft;
 if(row.scrollLeft>80&&row.scrollLeft+row.clientWidth<row.scrollWidth-80)return;
 const previousWidth=row.scrollWidth,left=row.scrollLeft,prepend=left<80;
 if(prepend)ribbonBefore+=28;else ribbonAfter+=28;
 const template=document.createElement('template');template.innerHTML=timesheet();const replacement=template.content.querySelector('.day-ribbon');row.replaceChildren(...replacement.childNodes);row.scrollLeft=left+(prepend?row.scrollWidth-previousWidth:0);ribbonOffset=row.scrollLeft;
},true);
const pageScrollPositions=new Map();
const sectionPeriods={expenses:date,timesheet:date,review:date,stats:date,profile:date,absences:date};
let activePeriodSection=view;
sectionPeriods.timesheet=date;
function rememberSectionPeriod(){sectionPeriods[activePeriodSection]=periodAnchor;}
function activateSectionPeriod(section){rememberSectionPeriod();activePeriodSection=section;periodAnchor=sectionPeriods[section]||TODAY;}
let renderedPageKey='',restorePagePosition=false;
document.addEventListener('scroll',e=>{if(e.target.matches?.('#app>.screen')&&renderedPageKey)pageScrollPositions.set(renderedPageKey,e.target.scrollTop);},true);
function pagePositionKey(){return `${view}:${screen}${screen==='form'?':'+draft.kind:''}`;}
function go(next){
 if(next!=='main'&&renderedPageState&&next!==renderedPageState.screen)pageOrigins.set(`${view}:${next}`,{...renderedPageState,top:$('.screen')?.scrollTop||0});
 if(renderedPageKey)pageScrollPositions.set(renderedPageKey,$('.screen')?.scrollTop||0);
 screen=next;error='';const restore=restorePagePosition;restorePagePosition=false;render();
 $('.screen').scrollTop=restore?(pageScrollPositions.get(pagePositionKey())||0):0;
}
function draftExitSignature(d=draft,attached=files){
 const kind=d.kind;
 if(kind==='expense')return JSON.stringify({kind,date:d.date||'',category:d.category||'',client:d.client||'',project:d.project||'',task:d.task||'',amount:String(d.amount??''),trace:d.trace||'no',note:d.note||'',files:attached.map(f=>[f.name,f.size,f.type])});
 if(kind==='absence')return JSON.stringify({kind,type:d.type||'',from:d.from||'',to:d.to||'',start:d.start||'',end:d.end||'',approver:d.approver||'',cc:d.cc||'',note:d.note||''});
 if(kind==='permission')return JSON.stringify({kind,manager:d.manager||'',client:d.client||'',project:d.project||'',unlimited:!!d.unlimited,period:d.period||'',reason:d.reason||''});
 return '';
}
function shouldConfirmDraftExit(){
 if(screen!=='form'||activityExpenseContext||!['expense','absence','permission'].includes(draft.kind))return false;
 captureDraft();return draftExitSignature()!==draftExitBaseline;
}
function closeDraftExit(done=null){dismissSheet(document.querySelector('.draft-exit-overlay'),()=>{$('#app').inert=false;done?.();});}
function openDraftExit(){
 if(document.querySelector('.draft-exit-overlay'))return;
 const label={expense:'spesa',absence:'richiesta',permission:'richiesta di abilitazione'}[draft.kind]||'bozza';
 const overlay=document.createElement('div');overlay.className='draft-exit-overlay';
 overlay.innerHTML=`<button class="draft-exit-scrim" type="button" data-draft-exit="stay" aria-label="Rimani nel modulo"></button><section class="draft-exit-sheet" role="dialog" aria-modal="true" aria-labelledby="draft-exit-title"><div class="sheet-handle" aria-hidden="true"></div><h2 id="draft-exit-title">Vuoi tornare indietro?</h2><p>Puoi salvare questa ${label} in bozze e riprenderla quando vuoi.</p><button class="primary" type="button" data-draft-exit="save">${draft.kind==='expense'&&db.expenses.find(x=>x.id===editId)?.status==='Registrata'?'Salva modifiche':'Salva in bozze'}</button><button class="secondary" type="button" data-draft-exit="discard">Esci senza salvare</button><button class="text-btn dark-link draft-exit-stay" type="button" data-draft-exit="stay">Rimani qui</button></section>`;
 document.querySelector('.device-screen').append(overlay);$('#app').inert=true;showSheet(overlay);
}
function leaveAfterDraftExit(){
 if(pendingDraftNavigation){const next=pendingDraftNavigation;pendingDraftNavigation=null;draftExitBaseline=draftExitSignature();next();return;}
 const target=draft.kind==='permission'?'permissions':'main';draftExitBaseline='';restorePagePosition=true;go(target);
}
function saveDraftBeforeExit(){
 captureDraft();
 if(draft.kind==='expense'&&db.expenses.find(x=>x.id===editId)?.status==='Registrata'){closeDraftExit(()=>{pendingDraftNavigation=null;$('#edit-form').requestSubmit();});return;}
 try{
  const d=structuredClone(draft),kind=d.kind,key={expense:'expenses',absence:'absences',permission:'permissions'}[kind];delete d.kind;
  d.id=editId||uid();d.status='Bozza';
  if(kind==='expense'){d.date=d.date||TODAY;d.amount=Number(d.amount)||0;d.files=structuredClone(files);month=d.date.slice(0,7);periodAnchor=d.date;}
  if(kind==='absence'){d.from=d.from||TODAY;d.to=d.to||d.from;absenceYear=Number(d.from.slice(0,4));absenceStatus='all';absenceLimit=20;}
  if(kind==='permission'){permissionTab='drafts';search='';}
  if(kind==='expense')expenseStatus='Bozza';
  if(kind==='absence')absenceStatus='Bozza';
  const next=structuredClone(db);const index=next[key].findIndex(x=>x.id===d.id);if(index<0)next[key].push(d);else next[key][index]=d;persist(next);draftExitBaseline='';
  closeDraftExit(()=>{leaveAfterDraftExit();toast(kind==='expense'?'Spesa salvata in Bozze':'Bozza salvata');});
 }catch(e){toast(e.message);}
}
function navigateBack(){
 if(shouldConfirmDraftExit()){openDraftExit();return;}
 restorePagePosition=true;
 if(screen==='copy-activities'){draft=copyState.returnDraft;editId=copyState.returnId;copyState=null;go('form');return;}
 if(screen==='profile-photo'){go('main');return;}
 if(['support','notification-settings','text-settings','app-info','demo-settings'].includes(screen)){if(!returnToOrigin())go('settings');return;}
 if(activityExpenseContext){
  if(busy){toast('Attendi il caricamento degli allegati.');return;}
  captureDraft();const changed=expenseSignature(draft,files)!==expenseSnapshot;
  returnToActivity(changed?{...draft,files:structuredClone(files),amount:Number(draft.amount)||0,status:'Bozza'}:null);return;
 }
 if(!saveExpenseOnLeave())return;
 if(screen!=='form'&&returnToOrigin())return;
 go(screen==='detail'&&view==='absences'&&absenceReturnPending?'absence-pending':screen==='period-confirm'?'period-review':screen==='detail'&&view==='profile'||screen==='form'&&draft.kind==='permission'?'permissions':'main');
}
function render(){
 if(!document.documentElement.dataset.launchInitialized){document.documentElement.dataset.launchInitialized='true';queueMicrotask(runLaunchAnimation);}
 applyAccessibilityPreferences();
 applyAppearance();
 const desktop=desktopEnabled();document.documentElement.classList.toggle('desktop-web',desktop);document.documentElement.classList.toggle('desktop-editing',desktop&&view==='timesheet'&&screen==='form'&&draft.kind==='hours');document.querySelector('.device-stage')?.setAttribute('aria-label',desktop?'TimeVision desktop':'Anteprima iPhone del prototipo');
 let body='',action='';
 if(screen==='main'){
  if(view==='timesheet'){body=(returnToPeriod?`<button class="period-return" data-action="period-return">${icon('left')} Torna al controllo quindicina</button>`:'')+timesheet();}
  if(view==='stats')body=statistics();
  if(view==='expenses'){body=expenseList();}
  if(view==='absences'){body=absenceList();}
  if(view==='profile')body=profileView();
 } else if(screen==='permissions'){body=permissionList();}
 else if(screen==='form'){body=form();}
 else if(screen==='copy-activities')body=copyActivitiesView();
 else if(screen==='detail')body=detail();
 else if(screen==='settings')body=settingsView();
 else if(screen==='text-settings')body=textSettingsView();
 else if(screen==='app-info')body=appInfoView();
 else if(screen==='demo-settings')body=demoSettingsView();
 else if(screen==='profile-photo')body=profilePhotoView();
 else if(screen==='support')body=supportView();
 else if(screen==='notification-settings')body=notificationSettingsView();
 else if(screen==='stats-detail')body=statsDetail();
 else if(screen==='work-projects'||screen==='work-clients')body=annualWorkView();
 else if(screen==='absence-pending'){body=absenceList(true);}
 else if(screen==='period-review'){const p=getPeriod(),cta=p.sent?'':p.missing>0?primary('Completa i giorni mancanti','period-first',null):p.missingNotes.length?primary('Completa le note','period-first-note',null):primary('Invia in approvazione','period-send',null);body=`<div class="period-review-body">${periodReview()}${periodMissingNotesView(p)}${cta?`<div class="period-inline-action">${cta}</div>`:''}</div>`;}
 else if(screen==='period-confirm'){const p=getPeriod();body=`${back('Invia quindicina')}<h2>${p.label}</h2><div class="summary">${p.complete} di ${p.working} giorni completi<br><strong>${num(p.recorded)}h registrate · ${num(p.expected)}h previste</strong></div><p class="small muted">Confermi l’invio in approvazione? In questo prototipo l’invio è simulato e non contatta il responsabile.</p><p class="small muted">Dopo l’invio, le ore di questa quindicina saranno in sola lettura.</p><div id="period-error" role="alert"></div>`;action=primary('Conferma invio','period-confirm-send','check');}
 else if(screen==='confirm-reset')body=confirmation('Ripristina dati di test', 'Le modifiche locali a ore, spese e richieste saranno sostituite dai dati iniziali.', 'confirm-reset');
 else if(screen==='confirm-delete')body=confirmation('Elimina registrazione', 'Vuoi eliminare questa registrazione di test?', 'confirm-delete');
 $('#app').innerHTML=`<main class="screen" tabindex="-1">${desktop?desktopBody(body):body}</main>${action?`<div class="bottom-action">${action}</div>`:''}${desktop?desktopSidebar():nav()}`;
 localizeUI($('#app'));
 enhancePickers();
 const sortButton=document.querySelector('#expense-sort')?.nextElementSibling;if(sortButton){sortButton.innerHTML='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 20V4m-4 4 4-4 4 4M16 4v16m-4-4 4 4 4-4"/></svg>';sortButton.setAttribute('aria-label',translateUI('Ordina per'));}
 const ribbon=$('.day-ribbon'),chosen=ribbon?.querySelector('.selected');if(ribbon&&ribbonOffset!==null)ribbon.scrollLeft=ribbonOffset;else if(chosen)ribbon.scrollLeft=chosen.offsetLeft-(ribbon.clientWidth-chosen.clientWidth)/2;
 renderedPageKey=pagePositionKey();renderedPageState={view,screen,section:activePeriodSection,period:periodAnchor,top:0};
 document.querySelector('.web-sidebar button.selected')?.setAttribute('aria-current','page');
}
function periodBounds(anchor){const d=dt(anchor),start=new Date(d.getFullYear(),d.getMonth(),d.getDate()<=15?1:16,12),end=new Date(d.getFullYear(),d.getMonth(),d.getDate()<=15?15:new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),12);return {start:iso(start),end:iso(end)};}
const PERIOD_STATES=['Aperto','In approvazione','Approvato','In errore','Elaborato','Stornato'];
function periodState(day){const start=periodBounds(day).start;if(db.processedHistoryDemoVersion&&start<periodBounds(TODAY).start)return 'Elaborato';const state=db.periodSubmissions?.[start]?.status||db.periodStates?.[start]||'Aperto';return PERIOD_STATES.includes(state)?state:'In approvazione';}
function periodBadge(state){return `<span class="badge period-state state-${PERIOD_STATES.indexOf(state)}">${esc(state)}</span>`;}
function periodStateMessage(state){return {'Aperto':'','In approvazione':'Il periodo è in attesa di approvazione.','Approvato':'Il periodo è stato approvato.','In errore':'Il periodo richiede una verifica.','Elaborato':'L’elaborazione del periodo è completata.','Stornato':'Il periodo è interessato da uno storno.'}[state]||'';}
function approvedDayAbsences(day){if([0,6].includes(dt(day).getDay()))return [];return db.absences.filter(x=>x.status==='Approvata'&&x.from<=day&&(x.to||x.from)>=day).map(x=>({...x,hours:x.type==='Ferie'?8:timeHours(x.start,x.end)})).filter(x=>x.hours>0);}
function dayAccounting(day,excludeId=null){const absences=approvedDayAbsences(day),ids=new Set(absences.map(x=>x.id)),entries=db.entries.filter(x=>x.date===day&&x.id!==excludeId&&!(x.absenceId&&ids.has(x.absenceId))),worked=sum(entries),absenceHours=sum(absences);return {entries,absences,worked,absenceHours,total:worked+absenceHours};}
function absenceBreakdown(a){return [a.worked?`${num(a.worked)}h lavorate`:'',...a.absences.map(x=>`${num(x.hours)}h ${x.type==='Ferie'?'ferie':'permesso'}`)].filter(Boolean).join(' · ');}
function timesheetAbsences(a){return a.absences.map(x=>`<button class="timesheet-absence" data-timesheet-absence="${esc(x.id)}"><span class="timesheet-absence-icon">${icon(x.type==='Ferie'?'leave':'clock')}</span><span class="grow"><strong>${esc(x.type)} ${x.type==='Ferie'?'approvate':'approvato'}</strong><span>${x.type==='Ferie'?'Giornata intera':`${esc(x.start)}–${esc(x.end)}`} · Inserito da richiesta approvata</span></span><b>${num(x.hours)}h</b></button>`).join('');}
function missingPeriodNotes(anchor){const {start,end}=periodBounds(anchor);return db.entries.filter(x=>x.date>=start&&x.date<=end&&Number(x.hours)>0&&!x.absenceId&&!String(x.note||'').trim());}
function validatePeriodForSubmission(p){if(p.sent)throw Error('Il periodo è già stato inviato.');if(p.missing>0)throw Error('Completa le ore dei giorni previsti prima di inviare.');if(p.missingNotes.length)throw Error('Inserisci le note mancanti prima di inviare la quindicina.');}
function periodMissingNotesView(p){if(p.sent||!p.missingNotes.length)return '';const dates=[...new Set(p.missingNotes.map(x=>x.date))];return `<section class="period-missing-notes"><strong>${p.missingNotes.length} ${p.missingNotes.length===1?'attività senza nota':'attività senza nota'}</strong><p>Completa le note per inviare la quindicina.</p>${dates.map(day=>`<button class="list-link" data-period-date="${day}"><span class="grow">${fmt(day,{day:'numeric',month:'long'})}</span><span>${p.missingNotes.filter(x=>x.date===day).length} da completare</span></button>`).join('')}</section>`;}
function getPeriod(anchor=periodAnchor){const {start,end}=periodBounds(anchor),days=[];for(let d=dt(start);d<=dt(end);d.setDate(d.getDate()+1)){const date=iso(d),expected=[0,6].includes(d.getDay())?0:8,account=dayAccounting(date),recorded=account.total;days.push({date,expected,recorded,absenceHours:account.absenceHours,complete:expected>0&&recorded>=expected,future:date>homeReferenceDay()});}const working=days.filter(x=>x.expected>0),status=periodState(start),sent=db.periodSubmissions?.[start]||(status!=='Aperto'?{status}:null);return {start,end,days,status,missingNotes:missingPeriodNotes(start),working:working.length,complete:working.filter(x=>x.complete).length,expected:working.reduce((n,x)=>n+x.expected,0),recorded:days.reduce((n,x)=>n+x.recorded,0),missing:working.reduce((n,x)=>n+Math.max(0,x.expected-x.recorded),0),label:`${dt(start).getDate()}–${fmt(end,{day:'numeric',month:'long',year:'numeric'})}`,sent};}
function periodLocked(day){return periodState(day)!=='Aperto';}
function periodNavigation(){const p=getPeriod(),year=dt(periodAnchor).getFullYear(),years=[...new Set([year-1,year,year+1,...db.entries.map(x=>dt(x.date).getFullYear())])].sort((a,b)=>b-a),rows=years.flatMap(y=>Array.from({length:24},(_,i)=>{const day=`${y}-${String(Math.floor(i/2)+1).padStart(2,'0')}-${i%2?'16':'01'}`,bounds=periodBounds(day);return [day,`${i%2?'16':'1'}–${dt(bounds.end).getDate()} ${fmt(day,{month:'long',year:'numeric'})}`];}));return `<div class="period-navigation period-select"><label><span class="sr-only">Scegli quindicina</span><select id="period-select">${rows.map(([value,label])=>`<option value="${value}" ${value===p.start?'selected':''}>${label}</option>`).join('')}</select></label></div>`;}

function homeReferenceDay(now=new Date()){return iso(now);}
function periodHome(){
 const p=getPeriod(homeReferenceDay());
 const headline=p.sent?{'In approvazione':'Quindicina inviata','Approvato':'Quindicina approvata','In errore':'Quindicina da verificare','Elaborato':'Quindicina elaborata','Stornato':'Quindicina stornata'}[p.status]:`${p.complete} ${p.complete===1?'giornata completata':'giornate completate'}`;
 const message=p.sent?periodStateMessage(p.status):p.missingNotes.length&&!p.missing?`${p.missingNotes.length} ${p.missingNotes.length===1?'attività senza nota':'attività senza nota'} da completare.`:'';
 const cta=p.sent?'Visualizza quindicina':p.missing?'Completa il timesheet':p.missingNotes.length?'Completa le note':'Controlla e invia';
 return `<section class="period-home home-focus" data-home-period="${p.start}"><div class="row home-period-title"><h2>La tua quindicina</h2>${periodBadge(p.status)}</div><p class="home-period-meta home-period-dates">${p.label}</p><h3 class="home-period-headline">${headline}</h3><p class="home-period-sub">${p.sent?`${p.complete} di ${p.working} giorni completi`:`su ${p.working} previste`}</p><progress class="period-progress" max="${p.working||1}" value="${p.complete}" aria-label="Giorni completi della quindicina"></progress><p class="home-period-hours">${num(p.recorded)} di ${num(p.expected)} ore registrate</p>${message?`<p class="home-period-sub home-period-message">${message}</p>`:''}${primary(cta,'home-period-review',p.sent?'check':p.missing?'plus':'check')}</section>`;
}
function homeWatch(){
 const drafts=expensePeriodRows(homeReferenceDay()).filter(x=>x.status==='Bozza').length;
 const pending=db.absences.filter(x=>x.status==='In approvazione').length;
 if(!drafts&&!pending)return '';
 const shortcut=(label,count,action,mark)=>`<button class="list-link" data-action="${action}" aria-label="${esc(label)}: ${count}">${icon(mark)}<span class="grow">${label}</span><span class="home-watch-count" aria-hidden="true">${count}</span>${icon('chevron')}</button>`;
 return `<section class="home-watch" aria-label="Accessi rapidi">${drafts?shortcut('Spese in bozza',drafts,'home-drafts','receipt'):''}${pending?shortcut('Richieste in attesa',pending,'home-pending','leave'):''}</section>`;
}

function periodReview(){const p=getPeriod(),offset=(dt(p.start).getDay()+6)%7;return `${back('Quindicina')}${periodNavigation()}<div class="row"><strong>${p.complete}/${p.working} giorni completi</strong>${periodBadge(p.status)}</div><p class="small muted period-hours">${num(p.recorded)}/${num(p.expected)} ore registrate</p><progress class="period-progress" max="${p.working||1}" value="${p.complete}" aria-label="Giorni completi"></progress><div class="period-weekdays" aria-hidden="true">${Array.from({length:7},(_,i)=>new Date(2026,10,2+i,12).toLocaleDateString(uiLocale(),{weekday:'narrow'})).map(x=>`<span>${x}</span>`).join('')}</div><div class="period-grid">${'<span></span>'.repeat(offset)}${p.days.map(d=>`<button class="period-day ${!d.expected?'rest':d.complete?'done':d.future?'upcoming':'incomplete'} ${d.absenceHours?'has-approved-absence':''}" data-period-date="${d.date}" aria-label="${fmt(d.date,{weekday:'long',day:'numeric',month:'long'})}, ${num(d.recorded)} su ${d.expected} ore, ${!d.expected?'riposo':d.complete?'completo':d.future?'da compilare':'da completare'}${d.absenceHours?`, di cui ${num(d.absenceHours)} ore di assenza approvata`:''}"><strong>${dt(d.date).getDate()}</strong><span>${!d.expected?(d.recorded?num(d.recorded)+'h':'Riposo'):num(d.recorded)+'/'+d.expected+'h'}</span><small>${d.complete?'✓':d.expected?d.future?'—':'−'+num(Math.max(0,d.expected-d.recorded))+'h':'—'}</small></button>`).join('')}</div><div class="period-legend"><span><i class="dot done"></i>Completo</span><span><i class="dot incomplete"></i>Da completare</span><span><i class="dot rest"></i>Riposo</span></div><p class="small muted period-instruction">${p.sent?periodStateMessage(p.status):p.missing?'Seleziona un giorno per completarlo.':p.missingNotes.length?'Ore complete. Mancano le note di alcune attività.':'Tutti i giorni sono completi. Puoi inviare il periodo.'}</p>`;}

function updateInterfaceScale(){
 const width=document.querySelector('.device-screen')?.getBoundingClientRect().width||window.innerWidth;
 const base=1;
 const size=db.settings.textSize||'system',text=size==='system'?Math.max(1,Number(window.timeVisionPlatform?.textScale)||1):({standard:1,large:1.12,larger:1.25}[size]||1);
 document.documentElement.style.setProperty('--ui-scale',(base*text).toFixed(4));
 document.documentElement.style.setProperty('--chrome-scale',(base*Math.min(text,1.12)).toFixed(4));
 document.documentElement.classList.toggle('large-text',text>=1.2);
}
const interfaceResizeObserver=new ResizeObserver(updateInterfaceScale);
interfaceResizeObserver.observe(document.querySelector('.device-screen'));
updateInterfaceScale();
function showSheet(overlay){
 document.activeElement?.blur();
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(!overlay.isConnected||overlay.dataset.closing)return;
  overlay.classList.add('is-open');
  const dialog=overlay.querySelector('[role="dialog"]');
  dialog.tabIndex=-1;dialog.focus({preventScroll:true});
 }));
}
function dismissSheet(overlay,done){
 if(!overlay){done?.();return;}
 if(overlay.dataset.closing)return;
 overlay.dataset.closing='true';
 overlay.querySelector('input:focus')?.blur();
 overlay.classList.remove('is-open');overlay.classList.add('is-closing');
 let finished=false;
 const finish=()=>{if(finished)return;finished=true;overlay.remove();done?.();};
 overlay.querySelector('[role="dialog"]')?.addEventListener('transitionend',e=>{if(e.propertyName==='transform')finish();},{once:true});
 setTimeout(finish,reduceMotionEnabled()?0:280);
}
function syncSheetViewport(){
 const viewport=window.visualViewport;
 const inset=viewport?Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop):0;
 document.documentElement.style.setProperty('--keyboard-inset',inset+'px');
}
window.visualViewport?.addEventListener('resize',syncSheetViewport);
window.visualViewport?.addEventListener('scroll',syncSheetViewport);
let sheetDrag=null;
document.addEventListener('pointerdown',e=>{if(e.target.matches('.sheet-handle'))sheetDrag={y:e.clientY,overlay:e.target.closest('.picker-overlay,.entry-overlay,.draft-exit-overlay')};});
document.addEventListener('pointerup',e=>{if(!sheetDrag)return;const gesture=sheetDrag;sheetDrag=null;if(e.clientY-gesture.y>45){if(gesture.overlay?.matches('.picker-overlay'))closePicker();else if(gesture.overlay?.matches('.draft-exit-overlay'))closeDraftExit();else closeEntrySheet();}});
document.addEventListener('pointercancel',()=>{sheetDrag=null;});
let pickerState=null;
function enhancePickers(){
 document.querySelectorAll('#app select').forEach((select,i)=>{
  if(select.nextElementSibling?.matches('.picker-trigger')){select.nextElementSibling.dataset.pickerIndex=String(i);return;}
  const label=select.closest('label')?.querySelector('span')?.textContent||select.getAttribute('aria-label')||'Seleziona';
  const value=select.selectedOptions[0]?.textContent||'Seleziona';
  const button=document.createElement('button');button.type='button';button.className='picker-trigger';button.disabled=select.disabled;
  button.setAttribute('aria-label',`${label}: ${value}`);button.setAttribute('aria-haspopup','dialog');button.dataset.pickerIndex=String(i);if(['client','project','task'].includes(select.name))button.dataset.i18n='off';
  button.innerHTML=`<span class="${select.value?'':'muted'}">${esc(value)}</span>${icon('down')}`;
  if(select.required){select.dataset.pickerRequired='true';select.required=false;}
  select.hidden=true;select.after(button);
 });
}
function openPicker(index){
 if(document.querySelector('.picker-overlay,.entry-overlay,.draft-exit-overlay'))return;
 const select=document.querySelectorAll('#app select')[index];if(!select||select.disabled)return;
 const trigger=select.nextElementSibling,label=select.closest('label')?.querySelector('span')?.textContent||'Seleziona';
 pickerState={select,trigger,label};
 const overlay=document.createElement('div');overlay.className='picker-overlay';overlay.innerHTML=`<div class="picker-scrim" data-picker-close></div><section class="picker-sheet" role="dialog" aria-modal="true" aria-labelledby="picker-title"><div class="sheet-handle" aria-hidden="true"></div><div class="row picker-heading"><h2 id="picker-title">${esc(label)}</h2><button class="picker-close" type="button" data-picker-close aria-label="Chiudi selezione">×</button></div><label class="picker-search"><span class="sr-only">Cerca ${esc(label.toLowerCase())}</span><input id="picker-query" type="search" placeholder="Cerca ${esc(label.toLowerCase())}" autocomplete="off"></label><div class="picker-options" role="listbox" aria-label="${esc(label)}"></div><div class="picker-footnote">Seleziona una voce per continuare</div></section>`;
 document.querySelector('.device-screen').append(overlay);$('#app').inert=true;renderPickerOptions('');localizeUI(overlay);
 const selected=overlay.querySelector('[aria-selected="true"]'),list=overlay.querySelector('.picker-options');
 if(selected)list.scrollTop=Math.max(0,selected.offsetTop-list.offsetTop-list.clientHeight/2+selected.clientHeight/2);
 showSheet(overlay);
}
function renderPickerOptions(query){
 if(!pickerState)return;
 const q=query.trim().toLocaleLowerCase(db.settings.language||'it'),opts=[...pickerState.select.options].filter(o=>!o.disabled&&(o.value||pickerState.select.name==='cc')&&o.textContent.toLocaleLowerCase(uiLocale()).includes(q));
 $('.picker-options').innerHTML=opts.length?opts.map(o=>`<button class="picker-option" type="button" role="option" aria-selected="${o.selected}" data-picker-value="${esc(o.value)}"><span ${['client','project','task'].includes(pickerState.select.name)?'data-i18n="off"':''}>${esc(o.textContent)}</span>${o.selected?icon('check'):'<span class="option-circle" aria-hidden="true"></span>'}</button>`).join(''):`<div class="picker-empty">Nessun risultato.<br><span class="small muted">Prova un altro nome.</span></div>`;
}
function closePicker(restore=true,done=null){const p=pickerState;pickerState=null;dismissSheet(document.querySelector('.picker-overlay'),()=>{$('#app').inert=false;if(restore&&p?.trigger.isConnected)p.trigger.focus({preventScroll:true});done?.(p);});return p;}
document.addEventListener('click',e=>{
 const trigger=e.target.closest('[data-picker-index]');if(trigger){openPicker(Number(trigger.dataset.pickerIndex));return;}
 if(e.target.closest('[data-picker-close]')){closePicker();return;}
 const choice=e.target.closest('[data-picker-value]');if(choice&&pickerState){
 const value=choice.dataset.pickerValue;
 closePicker(false,p=>{if(!p)return;p.select.value=value;p.select.dispatchEvent(new Event('input',{bubbles:true}));p.select.dispatchEvent(new Event('change',{bubbles:true}));if(p.select.isConnected){const val=p.select.selectedOptions[0]?.textContent||'';p.trigger.innerHTML=`<span>${esc(val)}</span>${icon('down')}`;p.trigger.setAttribute('aria-label',`${p.label}: ${val}`);p.trigger.focus({preventScroll:true});}else{const next=[...document.querySelectorAll('#app select')].find(s=>s.name===p.select.name||s.id===p.select.id&&s.id);next?.nextElementSibling?.focus({preventScroll:true});}});
 }
});
document.addEventListener('input',e=>{if(e.target.id==='picker-query')renderPickerOptions(e.target.value);});
document.addEventListener('keydown',e=>{
 if(!pickerState)return;
 if(e.key==='Escape'){e.preventDefault();closePicker();return;}
 const sheet=document.querySelector('.picker-sheet'),all=[...sheet.querySelectorAll('button,input')].filter(x=>!x.disabled);
 if(e.key==='Tab'){const first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
 if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&e.target.matches('.picker-option')){e.preventDefault();const opts=[...sheet.querySelectorAll('.picker-option')],i=opts.indexOf(e.target);opts[e.key==='Home'?0:e.key==='End'?opts.length-1:(i+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length]?.focus();}
});
function pageActionsHeader(title,label,action='new',showBack=false,buttonText='Nuova'){return `<header class="page-actions-header"><div class="page-actions-title">${showBack?`<button class="icon-btn" data-action="back" aria-label="Indietro">${icon('left')}</button>`:''}<h1>${title}</h1></div>${label?`<button class="expenses-new" data-action="${action}" aria-label="${label}">${icon('plus')}<span>${buttonText}</span></button>`:''}</header>`;}
function setCalendarCollapsed(collapsed,animate=true){const region=$('#timesheet-calendar'),toggle=$('.day-calendar-toggle');calendarCollapsed=collapsed;if(!region||!toggle)return;if(!collapsed)$('.screen').scrollTop=0;const height=region.getBoundingClientRect().height;region.style.transition=animate?'':'none';region.style.height=height+'px';void region.offsetHeight;region.style.height=collapsed?'0px':region.firstElementChild.scrollHeight+'px';region.classList.toggle('is-collapsed',collapsed);region.inert=collapsed;region.setAttribute('aria-hidden',String(collapsed));toggle.setAttribute('aria-expanded',String(!collapsed));if(collapsed)toggle.focus({preventScroll:true});region.ontransitionend=e=>{if(e.propertyName==='height'&&!calendarCollapsed)region.style.height='auto';};}
function beginCalendarPull(x,y,target,kind){const area=target.closest('.screen');if(view!=='timesheet'||screen!=='main'||!calendarCollapsed||!area||area.scrollTop>1||target.closest('input,textarea,select,.day-add-activity'))return;calendarGesture={x,y,dx:0,dy:0,kind};}
function moveCalendarPull(x,y){if(!calendarGesture)return false;calendarGesture.dx=x-calendarGesture.x;calendarGesture.dy=y-calendarGesture.y;if(calendarGesture.dy<-8||Math.abs(calendarGesture.dx)>24&&Math.abs(calendarGesture.dx)>Math.abs(calendarGesture.dy)){calendarGesture=null;return false;}return calendarGesture.dy>10&&calendarGesture.dy>Math.abs(calendarGesture.dx)*1.4;}
function finishCalendarPull(){const gesture=calendarGesture;calendarGesture=null;if(!gesture||gesture.dy<56||gesture.dy<Math.abs(gesture.dx)*1.4)return;calendarGestureSuppressUntil=Date.now()+350;setCalendarCollapsed(false);}
function changeWeek(offset){const next=dt(date);next.setDate(next.getDate()+offset*7);date=iso(next);periodAnchor=date;render();}
function beginWeekSwipe(){return;}
function moveWeekSwipe(x,y){if(!weekSwipe)return false;weekSwipe.dx=x-weekSwipe.x;weekSwipe.dy=y-weekSwipe.y;if(Math.abs(weekSwipe.dy)>Math.abs(weekSwipe.dx)&&Math.abs(weekSwipe.dy)>12){weekSwipe=null;return false;}if(Math.abs(weekSwipe.dx)>12&&Math.abs(weekSwipe.dx)>Math.abs(weekSwipe.dy)){weekSwipe.active=true;return true;}return false;}
function finishWeekSwipe(){const gesture=weekSwipe;weekSwipe=null;if(!gesture?.active||Math.abs(gesture.dx)<56)return;weekSwipeSuppressUntil=Date.now()+420;changeWeek(gesture.dx>0?1:-1);}
function beginEdgeBack(x,y,target){
 const canGoBack=!desktopEnabled()&&x<=24&&screen!=='main'&&!!document.querySelector('#app [data-action="back"]')&&!document.querySelector('.picker-overlay,.entry-overlay,.draft-exit-overlay');
 if(!canGoBack||target.closest('input,textarea,select,[data-picker-index]'))return;
 edgeBackGesture={x,y,dx:0,dy:0,active:false};
}
function moveEdgeBack(x,y){
 if(!edgeBackGesture)return false;
 edgeBackGesture.dx=x-edgeBackGesture.x;edgeBackGesture.dy=y-edgeBackGesture.y;
 if(edgeBackGesture.dx<-8||Math.abs(edgeBackGesture.dy)>Math.abs(edgeBackGesture.dx)&&Math.abs(edgeBackGesture.dy)>12){edgeBackGesture=null;return false;}
 if(edgeBackGesture.dx>12&&edgeBackGesture.dx>Math.abs(edgeBackGesture.dy)){edgeBackGesture.active=true;return true;}
 return false;
}
function finishEdgeBack(){const gesture=edgeBackGesture;edgeBackGesture=null;if(!gesture?.active||gesture.dx<64||gesture.dx<Math.abs(gesture.dy)*1.4)return;navigateBack();}
document.addEventListener('touchstart',e=>{calendarGesture=null;if(e.touches.length===1)beginCalendarPull(e.touches[0].clientX,e.touches[0].clientY,e.target,'touch');},{passive:true});
document.addEventListener('touchmove',e=>{if(!calendarGesture||calendarGesture.kind!=='touch')return;if(e.touches.length!==1){calendarGesture=null;return;}if(moveCalendarPull(e.touches[0].clientX,e.touches[0].clientY)&&e.cancelable)e.preventDefault();},{passive:false});
document.addEventListener('touchend',()=>{if(calendarGesture?.kind==='touch')finishCalendarPull();});
document.addEventListener('touchcancel',()=>{calendarGesture=null;});
document.addEventListener('touchstart',e=>{weekSwipe=null;if(e.touches.length===1)beginWeekSwipe(e.touches[0].clientX,e.touches[0].clientY,e.target);},{passive:true});
document.addEventListener('touchmove',e=>{if(!weekSwipe)return;if(e.touches.length!==1){weekSwipe=null;return;}if(moveWeekSwipe(e.touches[0].clientX,e.touches[0].clientY)&&e.cancelable)e.preventDefault();},{passive:false});
document.addEventListener('touchend',()=>{finishWeekSwipe();});
document.addEventListener('touchcancel',()=>{weekSwipe=null;});
document.addEventListener('touchstart',e=>{edgeBackGesture=null;if(e.touches.length===1)beginEdgeBack(e.touches[0].clientX,e.touches[0].clientY,e.target);},{passive:true});
document.addEventListener('touchmove',e=>{if(!edgeBackGesture)return;if(e.touches.length!==1){edgeBackGesture=null;return;}if(moveEdgeBack(e.touches[0].clientX,e.touches[0].clientY)&&e.cancelable)e.preventDefault();},{passive:false});
document.addEventListener('touchend',()=>{finishEdgeBack();});
document.addEventListener('touchcancel',()=>{edgeBackGesture=null;});
document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&e.target.closest('.timesheet-day-heading'))beginCalendarPull(e.clientX,e.clientY,e.target,'mouse');});
document.addEventListener('pointermove',e=>{if(calendarGesture?.kind==='mouse'&&moveCalendarPull(e.clientX,e.clientY))e.preventDefault();});
document.addEventListener('pointerup',()=>{if(calendarGesture?.kind==='mouse')finishCalendarPull();});
document.addEventListener('pointercancel',()=>{calendarGesture=null;});
function timesheet(){
 const selected=dt(date),start=new Date(selected); start.setDate(start.getDate()-((start.getDay()+6)%7));
 if(ribbonAnchor!==date){ribbonAnchor=date;ribbonBefore=28;ribbonAfter=28;ribbonOffset=null;}
 const dates=[];for(let i=-ribbonBefore;i<=ribbonAfter;i++){const d=new Date(selected);d.setDate(d.getDate()+i);if(![0,6].includes(d.getDay()))dates.push(iso(d));}
 if(!dates.includes(date)){dates.push(date);dates.sort();}
 const accounting=dayAccounting(date),rows=accounting.entries,total=accounting.total,target=[0,6].includes(selected.getDay())?0:8;
 const groups=clients.map(c=>{const er=rows.filter(e=>e.client===c.id);if(!er.length)return'';return `<section class="group"><button class="group-head" data-collapse="${c.id}" aria-expanded="${!collapsed.has(c.id)}"><strong class="grow">${c.name}</strong><span class="hours">${num(sum(er))}h</span>${icon(collapsed.has(c.id)?'chevron':'down')}</button>${collapsed.has(c.id)?'':c.projects.map(p=>{const pr=er.filter(e=>e.project===p.id);return pr.length?`<div class="project-title">${esc(p.name)} · ${p.code}</div>${pr.map(e=>`<button class="entry" data-edit="${e.id}"><div class="grow"><strong>${esc(task(c.id,p.id,e.task)?.name||'Attività')}</strong>${e.note?`<p>${esc(e.note)}</p>`:'<p class="entry-note-missing">Nota da completare prima dell’invio</p>'}</div><span class="hours">${num(e.hours)}h</span>${icon('chevron')}</button>`).join('')}`:'';}).join('')}</section>`;}).join('');
 return `<div id="timesheet-calendar" class="timesheet-calendar ${calendarCollapsed?'is-collapsed':''}" style="height:${calendarCollapsed?'0px':'auto'}" ${calendarCollapsed?'inert aria-hidden="true"':''}><div class="timesheet-calendar-inner"><div class="row month timesheet-period-header"><span class="today-spacer" aria-hidden="true"></span><label class="timesheet-period-picker"><span class="sr-only">Scegli mese e quindicina</span><select id="timesheet-period-select">${Array.from({length:120},(_,i)=>{const year=dt(date).getFullYear()-2+Math.floor(i/24),m=Math.floor((i%24)/2),day=i%2?16:1,value=iso(new Date(year,m,day,12)),end=periodBounds(value).end;return `<option value="${value}" ${periodBounds(date).start===value?'selected':''}>${day}–${dt(end).getDate()} ${fmt(value,{month:'long',year:'numeric'})}</option>`;}).join('')}</select></label><button class="timesheet-today" data-action="timesheet-today">Oggi</button></div><div class="week day-ribbon">${dates.map((d,i)=>`<button class="day ${periodBounds(d).start!==periodBounds(date).start?'outside-period':''} ${d===date?'selected':''}" data-date="${d}" aria-label="${fmt(d,{weekday:'long',day:'numeric',month:'long'})}" ${d===date?'aria-pressed="true"':'aria-pressed="false"'}><span class="ribbon-period">${i===0||periodBounds(d).start!==periodBounds(dates[i-1]).start?fmt(d,{month:'short'})+' · '+(dt(d).getDate()<=15?'1–15':'16–'+dt(periodBounds(d).end).getDate()):'&nbsp;'}</span><span>${fmt(d,{weekday:'short'}).replace(/^./,c=>c.toUpperCase())}</span><strong>${dt(d).getDate()}</strong><small>${dayAccounting(d).total?num(dayAccounting(d).total)+'h':'—'}</small>${approvedDayAbsences(d).length?`<em class="day-absence-label">${approvedDayAbsences(d).some(x=>x.type==='Ferie')?'Ferie':'Permesso'}</em>`:''}</button>`).join('')}</div></div></div><div class="timesheet-day-heading"><h1 class="day-heading"><button class="day-calendar-toggle" data-action="calendar-toggle" aria-expanded="${!calendarCollapsed}" aria-controls="timesheet-calendar">${fmt(date,{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase())}</button></h1>${!periodLocked(date)&&hoursAvailable(date)>0?`<button class="day-add-activity" data-action="new" aria-label="Aggiungi attività">${icon('plus')}</button>`:''}</div>${periodLocked(date)?`<div class="timesheet-readonly-state">${periodBadge(periodState(date))}<span>Sola lettura</span></div>`:''}${total===8?`<section class="day-complete-banner" aria-label="Giornata completa, 8 ore su 8"><div class="day-complete-title">${icon('check')}<strong>Giornata completa</strong><span>8/8 ore</span></div><p>${accounting.absenceHours?absenceBreakdown(accounting):periodLocked(date)?`${periodState(date)} · attività in sola lettura.`:'Tocca un’attività per modificarla o eliminarla.'}</p></section>`:`<div class="day-summary"><div class="row day-total"><strong>${num(total)}h registrate</strong>${total>=target&&total>0?`<span class="complete">${icon('check')}${total===target?'Giornata completa':'Ore aggiuntive'}</span>`:`<span class="small muted">${target?num(Math.max(0,target-total))+'h da completare':'Giorno non lavorativo'}</span>`}</div>${total>=8&&!periodLocked(date)?'<p class="day-edit-hint">Tocca un’attività per modificarla o eliminarla.</p>':''}</div>`}${accounting.absenceHours&&total!==8?`<p class="timesheet-absence-breakdown">${absenceBreakdown(accounting)}</p>`:''}${timesheetAbsences(accounting)}${groups||(!accounting.absences.length?empty('La giornata è ancora da scrivere','Aggiungi un’attività per registrare le tue ore.'):'')}<div class="row"><span class="demo">Dati di test</span></div>`;
}
const monthly=[null,null,6,64,69,60,72,75,85,91,94,null];
function homeWelcome(){
 return `<header class="home-welcome"><h1><span>Ciao</span><span>Francesco</span></h1></header>`;
}
function refreshHomeWelcome(){
 const header=document.querySelector('.home-welcome');
 if(header&&view==='stats'&&screen==='main'){
  header.outerHTML=homeWelcome();
  const card=document.querySelector('[data-home-period]');
  if(card&&card.dataset.homePeriod!==periodBounds(homeReferenceDay()).start){
   const top=$('.screen').scrollTop;card.outerHTML=periodHome();
   const watch=document.querySelector('.home-watch'),markup=homeWatch();
   if(watch)watch.outerHTML=markup;else if(markup)$('#home-performance').insertAdjacentHTML('beforebegin',markup);
   localizeUI($('#app'));$('.screen').scrollTop=top;
  }
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshHomeWelcome();});
setInterval(refreshHomeWelcome,60000);
let chartMonth=10;
function monthlyLineChart(has){
 const selected=chartMonth;
 const monthLabel=i=>new Date(2026,i,1).toLocaleDateString(uiLocale(),{month:'long'});
 const values=monthly.map(v=>has?v:null),value=values[selected];
 const viewport=window.innerWidth,content=viewport-(viewport>899?216:viewport>560?72:0)-(viewport>1000?88:viewport>560?56:32),mainWidth=content-(viewport>1250?324:viewport>1000?266:0),width=Math.max(240,document.querySelector('.line-chart')?.clientWidth||mainWidth-(viewport>560?58:42)),step=(width-52)/11;
 const x=i=>34+i*step,y=v=>220-v*2.1;
 const segments=[];let segment=[];
 values.forEach((v,i)=>{if(v===null){if(segment.length)segments.push(segment);segment=[];}else segment.push({x:x(i),y:y(v)});});if(segment.length)segments.push(segment);
 const paths=segments.map(points=>{
  const slopes=points.slice(1).map((p,i)=>(p.y-points[i].y)/step);
  const tangents=points.map((p,i)=>i===0?(slopes[0]||0):i===points.length-1?(slopes.at(-1)||0):slopes[i-1]*slopes[i]<=0?0:2/(1/slopes[i-1]+1/slopes[i]));
  return `M${points[0].x},${points[0].y} `+points.slice(1).map((p,j)=>`C${points[j].x+step/3},${points[j].y+tangents[j]*step/3} ${p.x-step/3},${p.y-tangents[j+1]*step/3} ${p.x},${p.y}`).join(' ');
 });
 const path=paths.join(' ');
 const areas=paths.map((d,i)=>`${d} L${segments[i].at(-1).x},220 L${segments[i][0].x},220 Z`).join(' ');
 const description=`${monthLabel(selected)} ${statYear}: ${value===null?'nessun dato':`${num(value)}% chargeable, ${num(100-value)}% unchargeable`}`;
 return `<section class="monthly-trend" aria-label="Andamento mensile"><h2>Andamento mensile</h2><div class="line-chart-legend"><span><i class="swatch"></i>Chargeable</span><span><i class="line-target-key"></i>Obiettivo 85%</span></div><div id="monthly-trend" class="line-chart" data-month-chart role="slider" tabindex="0" aria-label="Mese del grafico di chargeability" aria-valuemin="1" aria-valuemax="12" aria-valuenow="${selected+1}" aria-valuetext="${esc(description)}" aria-orientation="horizontal"><svg viewBox="0 0 ${width} 240" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="trend-stroke" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#f65b2a"/><stop offset="48%" stop-color="#f23e46"/><stop offset="100%" stop-color="#e5007d"/></linearGradient><linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e5007d" stop-opacity=".14"/><stop offset="100%" stop-color="#e5007d" stop-opacity="0"/></linearGradient></defs><path class="line-area" d="${areas}" fill="url(#trend-fill)"/><g class="line-grid">${[0,50,100].map(v=>`<line x1="34" y1="${y(v)}" x2="${width-18}" y2="${y(v)}"/>`).join('')}</g><g class="line-axis">${[0,50,100].map(v=>`<text x="26" y="${y(v)+4}" text-anchor="end">${v}%</text>`).join('')}</g><line class="line-target" x1="34" y1="${y(85)}" x2="${width-18}" y2="${y(85)}"/>${has?`<line class="line-cursor" x1="${x(selected)}" x2="${x(selected)}" y1="10" y2="220"/>`:''}<path class="line-series" d="${path.trim()}"/>${values.map((v,i)=>v===null?'':`<circle class="line-point ${i===selected?'selected':''}" cx="${x(i)}" cy="${y(v)}" r="${i===selected?5.5:2.5}"/>`).join('')}</svg></div><div class="line-month-labels" aria-hidden="true">${Array.from({length:12},(_,i)=>`<span>${i%2===0?new Date(2026,i,1).toLocaleDateString(uiLocale(),{month:'short'}):''}</span>`).join('')}</div><div class="line-selection"><button type="button" class="icon-btn" data-chart-step="-1" aria-label="Mese precedente" ${selected===0?'disabled':''}>${icon('left')}</button><div class="line-selection-value" aria-live="polite" aria-atomic="true"><strong>${esc(monthLabel(selected))} ${statYear}</strong></div><button type="button" class="icon-btn" data-chart-step="1" aria-label="Mese successivo" ${selected===11?'disabled':''}>${icon('chevron')}</button></div>${value===null?'<p class="line-no-data">Nessun dato per questo mese</p>':`<div class="line-month-values" aria-live="polite" aria-atomic="true"><div><span>Chargeable</span><strong class="line-charge-value">${num(value)}%</strong></div><div><span>Unchargeable</span><strong class="line-uncharge-value">${num(100-value)}%</strong></div></div>`}</section>`;
}
function selectChartMonth(month,focus=false){
 const next=Math.max(0,Math.min(11,month));
 chartMonth=next;
 refreshPerformance();
 if(focus)$('#monthly-trend')?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const chart=e.target.closest('[data-month-chart]');if(!chart)return;
 const r=chart.getBoundingClientRect(),position=e.clientX-r.left;
 selectChartMonth(Math.round((position-34)/((r.width-52)/11)));
});
document.addEventListener('keydown',e=>{
 if(!e.target.matches('[data-month-chart]'))return;
 const current=chartMonth;
 if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();selectChartMonth(e.key==='Home'?0:e.key==='End'?11:current+(e.key==='ArrowLeft'?-1:1),true);}
});
function statisticsYears(){
 const current=new Date().getFullYear();
 return [...new Set([statYear,2026,...Array.from({length:7},(_,i)=>current+1-i),...db.entries.map(x=>Number(x.date.slice(0,4)))])].sort((a,b)=>b-a);
}
function refreshPerformance(){
 const old=$('#home-performance');if(!old)return;
 const scroller=$('.screen'),top=scroller.scrollTop;
 const template=document.createElement('template');template.innerHTML=statistics();
 const next=template.content.querySelector('#home-performance');old.replaceWith(next);
 const summary=$('#home-work-summary'),newSummary=template.content.querySelector('#home-work-summary');
 if(summary&&newSummary){summary.replaceWith(newSummary);localizeUI(newSummary);}
 localizeUI(next);enhancePickers();scroller.scrollTop=top;
}
function homeWorkSummary(has){
 return `<section id="home-work-summary" class="home-work-summary" aria-labelledby="home-work-title"><div class="home-work-heading"><h2 id="home-work-title">Commesse e clienti</h2><p>Lavoro registrato nel ${statYear}</p></div><div class="home-work-counts">${[['projects','Commesse'],['clients','Clienti']].map(([kind,label])=>`<button class="secondary" data-work-kind="${kind}"><span>${label}</span><strong>${annualWorkRows(kind).length}</strong>${icon('chevron')}</button>`).join('')}</div></section>`;
}
function annualWorkRows(kind){
 const groups=new Map();
 for(const entry of db.entries.filter(x=>x.date?.startsWith(String(statYear)+'-')&&Number(x.hours)>0&&!x.absenceId)){
  const key=kind==='clients'?entry.client:entry.client+'|'+entry.project;
  if(!groups.has(key))groups.set(key,{client:entry.client,project:entry.project,hours:0,days:new Set(),activities:0});
  const row=groups.get(key);row.hours+=Number(entry.hours);row.days.add(entry.date);row.activities++;
 }
 return [...groups.values()].sort((a,b)=>b.hours-a.hours);
}
function annualWorkView(){
 const kind=screen==='work-clients'?'clients':'projects',rows=annualWorkRows(kind);
 return `${back(kind==='clients'?'Clienti':'Commesse')}<p class="small muted">Lavoro registrato nel ${statYear}</p>${rows.map(row=>{
 const permissions=db.permissions.filter(x=>x.client===row.client&&(kind==='clients'||x.project===row.project));
 const active=permissions.some(x=>x.status==='Attiva'),state=active?'Abilitazione attiva':'Nessuna abilitazione attiva';
 return `<section class="list-card"><div class="grow"><strong>${esc(kind==='clients'?client(row.client)?.name||'Cliente':projectText(row.client,row.project))}</strong>${kind==='projects'?`<p>${esc(client(row.client)?.name||'')}</p>`:''}<p>${num(row.hours)} ore · ${row.days.size} giornate · ${row.activities} attività</p><span class="small muted work-access-status"><i class="work-access-dot ${active?'is-active':'is-inactive'}" aria-hidden="true"></i><span>${state}</span></span></div></section>`;
 }).join('')||empty('Nessuna attività registrata',`Non ci sono ore registrate nel ${statYear}.`)}`;
}
function statistics(){
 const has=statYear===2026,v=has?70.83:null;
 return `${homeWelcome()}${periodHome()}${homeWatch()}<section id="home-performance"><div class="row home-charge-heading"><h2>Il tuo andamento</h2><label class="home-year-selector"><span class="sr-only">Anno di riferimento</span><select id="stat-year">${statisticsYears().map(year=>`<option value="${year}" ${year===statYear?'selected':''}>${year}</option>`).join('')}</select></label></div><div class="metric-main"><div><span>Chargeability annua</span><strong>${v===null?'—':num(v)+'%'}</strong><small>${has?'Dati fino all’11 novembre':'Nessun dato per questo anno'}</small></div><div><span>Obiettivo annuo</span><strong class="target">${has?'85,00%':'—'}</strong></div></div>${has&&v!==null?`<p class="home-goal-gap">${v<85?`${num(85-v)} punti percentuali all’obiettivo`:v===85?'Obiettivo raggiunto':`Obiettivo superato di ${num(v-85)} punti percentuali`}</p>`:''}${monthlyLineChart(has)}<p class="small muted">${has?'Novembre parziale · — nessun dato':'Nessun dato disponibile'}</p></section>${homeWorkSummary(has)}`;
}
const back = title => `<div class="back"><button class="icon-btn" data-action="back" aria-label="Indietro">${icon('left')}</button><h1>${title}</h1></div>`;
const monthPicker = () => `<div class="row month"><button class="icon-btn" data-month="-1" aria-label="Mese precedente">${icon('left')}</button><span>${fmt(month+'-01',{month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase())}</span><button class="icon-btn" data-month="1" aria-label="Mese successivo">${icon('chevron')}</button></div>`;
function expensePeriodRows(anchor=periodAnchor){const {start,end}=periodBounds(anchor);return db.expenses.filter(x=>x.date>=start&&x.date<=end);}
function compareExpenses(a,b){const mode=db.settings.expenseSort||'date';return (mode==='amount'?Number(b.amount)-Number(a.amount):mode==='client'?(client(a.client)?.name||'').localeCompare(client(b.client)?.name||'','it'):mode==='type'?(a.category||'').localeCompare(b.category||'','it'):0)||b.date.localeCompare(a.date);}
function expenseSortControl(){return `<label class="field"><span>Ordina per</span><select id="expense-sort">${options([['date','Più recenti'],['amount','Importo maggiore'],['client','Cliente'],['type','Tipo di spesa']],db.settings.expenseSort||'date','Ordina per')}</select></label>`;}
function expenseCategoryIcon(category){const name=String(category||'').toLocaleLowerCase('it');return /pranzo|cena|pasto|ristoran|vitto/.test(name)?'meal':/albergo|hotel|pernott|allogg/.test(name)?'bed':/parchegg/.test(name)?'parking':/trasport|trasfert|taxi|carbur|chilometr|viaggio|rimborso km/.test(name)?'car':'receipt';}
function expenseCategoryMark(category){const type=expenseCategoryIcon(category);return `<span class="expense-category-icon category-${type}" aria-hidden="true">${icon(type)}</span>`;}
function expenseList(){const rows=expensePeriodRows().filter(x=>expenseStatus==='all'||x.status===expenseStatus).sort(compareExpenses),total=rows.reduce((n,x)=>n+Number(x.amount||0),0);return `<div class="expenses-page"><div class="expenses-heading"><h1>Le mie spese</h1><div class="expenses-heading-actions">${expenseSortControl()}<button class="expenses-new" data-action="new" aria-label="Nuova spesa">${icon('plus')}<span>Nuova</span></button></div></div><div class="expenses-period">${periodNavigation()}${periodBadge(periodState(periodAnchor))}</div><div class="status-pills expense-status-filter" role="group" aria-label="Stato spese">${[['all','Tutte'],['Bozza','Bozze'],['Registrata','Registrate']].map(([value,label])=>`<button type="button" data-expense-status="${value}" class="status-pill ${expenseStatus===value?'selected':''}" aria-pressed="${expenseStatus===value}">${label}</button>`).join('')}</div><div class="expenses-summary expenses-summary-single"><div><span>${expenseStatus==='Bozza'?'Totale bozze':expenseStatus==='Registrata'?'Totale registrate':'Totale spese'}</span><strong>${euro(total)}</strong></div></div><div class="expenses-unified-list">${rows.map(x=>`<button class="list-card expense-compact-row" data-edit="${esc(x.id)}">${expenseCategoryMark(x.category)}<div class="grow"><strong>${esc(x.category||'Spesa da completare')}</strong><p>${esc(client(x.client)?.name||'Cliente da selezionare')}</p><small>${fmt(x.date,{day:'numeric',month:'short'})}${x.status==='Bozza'?' · <span class="badge">Bozza</span>':''}</small></div><span class="expense-row-amount">${x.status==='Bozza'&&!x.amount?'—':euro(x.amount)}</span></button>`).join('')}</div>${!rows.length?empty(expenseStatus==='Bozza'?'Nessuna spesa in bozza':expenseStatus==='Registrata'?'Nessuna spesa registrata':'Nessuna spesa nel periodo',expenseStatus==='all'?'Le nuove spese compariranno qui.':'Non ci sono spese con questo stato nella quindicina selezionata.'):''}</div>`;}

function absenceText(x){const full=x.from.slice(0,4)!==(x.to||x.from).slice(0,4),format=full?{day:'numeric',month:'long',year:'numeric'}:{day:'numeric',month:'long'};if(x.type==='Ferie'){const n=days(x.from,x.to);return `${fmt(x.from,format)} – ${fmt(x.to,format)} · ${n} ${n===1?'giornata':'giornate'}`;}const n=timeHours(x.start,x.end);return `${fmt(x.from)} · ${x.start}–${x.end} · ${num(n)} ${n===1?'ora':'ore'}`;}
function absenceRows(year=absenceYear,status=absenceStatus,pending=false){const start=`${year}-01-01`,end=`${year}-12-31`;return db.absences.filter(x=>pending?x.status==='In approvazione':x.from<=end&&(x.to||x.from)>=start&&(status==='all'||x.status===status)).sort((a,b)=>pending?a.from.localeCompare(b.from):b.from.localeCompare(a.from));}
function absenceYearTotals(year=absenceYear){const rows=absenceRows(year,'all'),clip=x=>[x.from<`${year}-01-01`?`${year}-01-01`:x.from,(x.to||x.from)>`${year}-12-31`?`${year}-12-31`:(x.to||x.from)];const calc=(status,type)=>rows.filter(x=>x.status===status&&x.type===type).reduce((n,x)=>n+(type==='Ferie'?days(...clip(x)):timeHours(x.start,x.end)),0);return {approvedDays:calc('Approvata','Ferie'),approvedHours:calc('Approvata','Permesso'),pendingDays:calc('In approvazione','Ferie'),pendingHours:calc('In approvazione','Permesso')};}
function absenceList(pending=false){
 const status=pending?'In approvazione':absenceStatus,rows=db.absences.filter(x=>status==='all'||x.status===status).sort((a,b)=>pending?a.from.localeCompare(b.from):b.from.localeCompare(a.from)),visible=rows.slice(0,absenceLimit),groups=new Map();
 const count=s=>db.absences.filter(x=>x.status===s).length;
 for(const x of visible){const key=x.from.slice(0,7);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x);}
 const list=[...groups].map(([m,items])=>`<section class="absence-month"><h2>${fmt(m+'-01',{month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase())}</h2>${items.map(x=>`<button class="list-card absence-card" data-detail="${x.id}"><span class="absence-type-icon ${x.type==='Ferie'?'holiday':'permission'}">${icon(x.type==='Ferie'?'leave':'clock')}</span><div class="grow"><strong>${esc(x.type)}</strong><p>${absenceText(x)}</p>${badge(x.status)}</div>${icon('chevron')}</button>`).join('')}</section>`).join('');
 return `${pageActionsHeader(pending?'In attesa':'Assenze','Nuova richiesta','new',pending)}${pending?'<p class="small muted">Prima le richieste meno recenti</p>':`<div class="status-pills" role="group" aria-label="Stato richieste">${[['all','Tutte'],['Bozza','Bozze'],['In approvazione','In attesa'],['Approvata','Approvate'],['Respinta','Respinte']].map(([value,label])=>`<button type="button" data-absence-filter="${value}" aria-pressed="${status===value}" class="status-pill ${status===value?'selected':''}">${['Approvata','In approvazione','Respinta'].includes(value)?`<i class="status-dot ${value==='Approvata'?'approved':value==='Respinta'?'rejected':'waiting'}" aria-hidden="true"></i>`:''}<span>${label}</span><span class="status-pill-count">${value==='all'?db.absences.length:count(value)}</span></button>`).join('')}</div>`}<div class="row absence-count"><span>${rows.length} ${rows.length===1?'richiesta':'richieste'}${pending?' in attesa':''}</span></div>${list||empty('Nessuna richiesta per questo filtro','Cambia il filtro di stato o inserisci una nuova richiesta.')}${rows.length>visible.length?`<button class="secondary absence-more" data-action="absence-more">Mostra altre ${Math.min(20,rows.length-visible.length)} richieste</button>`:''}`;
}
function profileAvatar(large=false){const src=db.settings.profilePhoto;return `<span class="avatar ${large?'large':''}">${src?`<img src="${esc(src)}" alt="Foto profilo di Francesco Urilli">`:'FU'}</span>`;}
function profilePhotoView(){return `${back('Foto profilo')}<div class="photo-editor-preview">${profileAvatar(true)}</div><p class="small muted photo-editor-caption">${db.settings.profilePhoto?'Stai usando una foto personalizzata.':'Personalizza la foto del tuo profilo.'}</p><label class="primary photo-upload-button">${icon('camera')}<span>${db.settings.profilePhoto?'Cambia foto':'Scegli foto'}</span><input type="file" id="profile-photo-file" class="file-input" accept="image/jpeg,image/png,image/webp"></label>${db.settings.profilePhoto?'<button class="text-btn danger photo-remove" data-action="profile-photo-remove">Rimuovi foto personalizzata</button>':''}<p id="profile-photo-error" class="small" role="alert"></p><p class="small muted">JPG, PNG o WebP · massimo 2 MB</p>`;}
function supportView(){const base='https://docs.timevision.cloud/it/';return `${back('Supporto')}<p class="support-intro">Trova le risposte nella guida TimeVision.</p><div class="support-links">${[['Documentazione TimeVision','Guida completa alle funzionalità','introduction'],['Ore, attività e spese','Compilazione e gestione del timesheet','period/timesheet/'],['Quindicine e stati','Conferma e avanzamento dei periodi','period/statuses/'],['Ferie e permessi','Richieste e approvazioni','leave/requests/'],['Abilitazioni commesse','Richiedere accesso a una commessa','projects/manage-project/']].map(([title,description,path])=>`<a class="list-link support-link" href="${base+path}" target="_blank" rel="noopener noreferrer">${icon('book')}<span class="grow"><strong>${title}</strong><small>${description}</small></span>${icon('external')}</a>`).join('')}</div>`;}
async function saveProfilePhoto(file){if(!file)return;const fail=message=>{const box=$('#profile-photo-error');if(box){box.className='error';box.textContent=translateUI(message);}};if(!['image/jpeg','image/png','image/webp'].includes(file.type)){fail('Scegli una foto JPG, PNG o WebP.');return;}if(file.size>2*1024*1024){fail('La foto supera 2 MB. Scegli un file più piccolo.');return;}const button=$('.photo-upload-button');if(button)button.classList.add('is-uploading');try{const bitmap=await createImageBitmap(file);const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const side=Math.min(bitmap.width,bitmap.height);canvas.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,256,256);bitmap.close();const next=structuredClone(db);next.settings.profilePhoto=canvas.toDataURL('image/jpeg',.88);persist(next);if(screen==='profile-photo')render();toast('Foto profilo aggiornata');}catch(e){fail('Impossibile salvare la foto. Prova un altro file.');}finally{button?.classList.remove('is-uploading');}}
function profileView(){return `<h1>Profilo</h1><div class="profile-header"><button class="profile-photo-edit" data-action="profile-photo" aria-label="Modifica foto profilo">${profileAvatar(true)}<span class="profile-photo-camera">${icon('camera')}</span></button><button class="profile-photo-caption" data-action="profile-photo">Modifica foto</button><h2>Francesco Urilli</h2><span class="muted small">AGIC · profilo dimostrativo</span></div><div class="profile-data"><div class="row"><span>Nome</span><strong>Francesco</strong></div><div class="row"><span>Cognome</span><strong>Urilli</strong></div><div class="row"><span>Azienda</span><strong>AGIC</strong></div></div><button class="list-link" data-action="permissions">${icon('briefcase')}<div class="grow">Abilitazioni commesse<div class="small muted">Commesse attive e richieste</div></div>${icon('chevron')}</button><button class="list-link" data-action="settings">${icon('settings')}<div class="grow">Impostazioni<div class="small muted">Preferenze e dati di test</div></div>${icon('chevron')}</button><div class="inline-info">${icon('info')}<span>Prototipo locale. Le modifiche sono salvate solo in questo browser. Nessun collegamento al gestionale TimeVision.</span></div>`;}
function permissionList(){const rows=db.permissions.filter(x=>(permissionTab==='active'?x.status==='Attiva':permissionTab==='drafts'?x.status==='Bozza':x.status!=='Attiva'&&x.status!=='Bozza')&&`${client(x.client)?.name} ${projectText(x.client,x.project)}`.toLowerCase().includes(search.toLowerCase()));return `${pageActionsHeader('Abilitazioni','Richiedi abilitazione','permission-new',true)}<div class="status-pills" role="group" aria-label="Stato abilitazioni"><button data-permission-tab="active" class="status-pill ${permissionTab==='active'?'selected':''}" aria-pressed="${permissionTab==='active'}">Attive</button><button data-permission-tab="requests" class="status-pill ${permissionTab==='requests'?'selected':''}" aria-pressed="${permissionTab==='requests'}">Richieste</button><button data-permission-tab="drafts" class="status-pill ${permissionTab==='drafts'?'selected':''}" aria-pressed="${permissionTab==='drafts'}">Bozze</button></div><label class="field"><span>Cerca cliente o commessa</span><input id="permission-search" type="search" value="${esc(search)}" placeholder="Cerca nelle abilitazioni"></label><div id="permission-results">${rows.map(x=>`<button class="list-card" data-detail="${x.id}"><div class="grow"><strong>${esc(client(x.client)?.name||'Cliente da selezionare')}</strong><p>${esc(projectText(x.client,x.project))}</p><div class="row"><span class="small">${x.unlimited?'Senza limiti':esc(x.period)}</span>${badge(x.status)}</div></div>${icon('chevron')}</button>`).join('')||empty('Nessun risultato','Prova un altro nome o invia una nuova richiesta.')}</div>`;}
const notificationTypes=[['periodApproved','Quindicina approvata'],['projectEnabled','Commessa abilitata'],['vacationApproved','Ferie approvate'],['permitApproved','Permessi approvati'],['expenseAccepted','Nota spese accettata']];
// Notification preferences are grouped in settings.js.
// Settings screens are shared in settings.js.
function confirmation(title,message,action){return `<h1>${title}</h1><p class='muted'>${message}</p><button class='primary' data-action='${action}'>Conferma</button><button class='text-btn dark-link' data-action='cancel-confirm'>Annulla</button>`;}
function statsDetail(){return `${back('Dettaglio periodi')}<p class="small muted">${statYear} · percentuali di esempio. Il calcolo reale e il dettaglio ore saranno collegati dopo la definizione delle regole.</p><table class="compact-table"><thead><tr><th>Mese</th><th>Chargeable</th><th>Unchargeable</th></tr></thead><tbody>${monthly.map((x,i)=>`<tr><td>${new Date(2026,i,1).toLocaleDateString(uiLocale(),{month:'long'})}</td><td>${statYear===2026&&x!==null?num(x)+'%':'—'}</td><td>${statYear===2026&&x!==null?num(100-x)+'%':'—'}</td></tr>`).join('')}</tbody></table>`;}
function hoursAvailable(day,id=null){return Math.max(0,8-dayAccounting(day,id).total);}
function validateActivityHours(value,day,id=null){const n=Number(value);if(!Number.isInteger(n)||n<1||n>8)throw Error('Inserisci un numero intero di ore, da 1 a 8.');if(n>hoursAvailable(day,id))throw Error('Il totale della giornata non può superare 8 ore. Sono disponibili '+num(hoursAvailable(day,id))+' ore.');return n;}
function closeEntrySheet(done=null){const id=entrySheetId;entrySheetId=null;dismissSheet(document.querySelector('.entry-overlay'),()=>{$('#app').inert=false;document.querySelector(`[data-edit="${id}"],[data-detail="${id}"]`)?.focus({preventScroll:true});done?.();});}
function openDocumentActions(kind,id,confirm=false){
 const key=kind==='expense'?'expenses':'absences',item=db[key].find(x=>x.id===id);if(!item)return;
 const editable=kind==='expense'?!periodLocked(item.date):item.status==='Bozza';
 const label=kind==='expense'?'spesa':'richiesta',title=kind==='expense'?item.category||'Spesa da completare':item.type;
 document.querySelector('.entry-overlay')?.remove();entrySheetId=id;
 const overlay=document.createElement('div');overlay.className='entry-overlay';overlay.innerHTML=`<button class="entry-scrim" data-entry-close aria-label="Chiudi azioni"></button><section class="entry-sheet" role="dialog" aria-modal="true" aria-labelledby="entry-sheet-title"><div class="sheet-handle"></div><h2 id="entry-sheet-title">${confirm?'Eliminare questa '+label+'?':esc(title)}</h2><p>${esc(item.status)}</p>${confirm?`<button class="entry-sheet-delete" data-document-command="confirm">Elimina ${label}</button>`:`${editable?`<button class="entry-sheet-edit" data-document-command="edit">Modifica ${label}</button><button class="entry-sheet-delete" data-document-command="delete">Elimina ${label}</button>`:`<button class="entry-sheet-edit" data-document-command="view">Visualizza ${label}</button><p class="small muted">Documento in sola lettura</p>`}`}<button class="entry-sheet-cancel" data-entry-close>Annulla</button><p class="entry-sheet-error" role="alert"></p></section>`;
 overlay.addEventListener('click',e=>{let command=e.target.closest('[data-document-command]')?.dataset.documentCommand;if(command==='delete'&&db.settings.confirmDeletion===false)command='confirm';if(!command)return;e.stopImmediatePropagation();if(command==='delete'){openDocumentActions(kind,id,true);return;}if(command==='confirm'){if(!editable)return;try{const next=structuredClone(db);next[key]=next[key].filter(x=>x.id!==id);persist(next);closeEntrySheet(()=>{render();toast('Documento eliminato');});}catch(err){overlay.querySelector('.entry-sheet-error').textContent=err.message;}return;}closeEntrySheet(()=>{if(command==='edit')startForm(kind,id);else if(kind==='expense'){startForm(kind,id);document.querySelectorAll('#edit-form input,#edit-form select,#edit-form textarea,#edit-form button').forEach(x=>x.disabled=true);document.querySelectorAll('#edit-form button[type=submit],#edit-form [data-action=delete]').forEach(x=>x.hidden=true);}else{editId=id;go('detail');}});});
 document.querySelector('.device-screen').append(overlay);$('#app').inert=true;showSheet(overlay);
}
function openEntrySheet(id,confirm=false){const item=db.entries.find(x=>x.id===id);if(!item)return;if(periodLocked(item.date)){toast(periodState(item.date)+': attività in sola lettura.');return;}document.querySelector('.entry-overlay')?.remove();entrySheetId=id;const overlay=document.createElement('div');overlay.className='entry-overlay';overlay.innerHTML=`<button class="entry-scrim" aria-label="Chiudi azioni attività" data-entry-close></button><section class="entry-sheet" role="dialog" aria-modal="true" aria-labelledby="entry-sheet-title"><div class="sheet-handle"></div><h2 id="entry-sheet-title">${confirm?'Eliminare questa attività?':esc(task(item.client,item.project,item.task)?.name||'Attività')}</h2><p>${esc(client(item.client)?.name||'')} · ${num(item.hours)}h</p>${confirm?'<p class="entry-delete-note">Le ore verranno rimosse dalla giornata. Le note spese salvate resteranno nella sezione Spese.</p>':`<p>${esc(projectText(item.client,item.project))}</p>`}${confirm?'<button class="entry-sheet-delete" data-entry-delete-confirm>Elimina attività</button>':'<button class="entry-sheet-edit" data-entry-edit>Modifica attività</button><button class="entry-sheet-delete" data-entry-delete>Elimina attività</button>'}<button class="entry-sheet-cancel" data-entry-close>Annulla</button><p class="entry-sheet-error" role="alert"></p></section>`;$('.device-screen').append(overlay);$('#app').inert=true;showSheet(overlay);}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!b.closest('.entry-overlay'))return;const id=entrySheetId;if(b.hasAttribute('data-entry-close'))closeEntrySheet();else if(b.hasAttribute('data-entry-edit'))closeEntrySheet(()=>startForm('hours',id));else if(b.hasAttribute('data-entry-delete')){if(db.settings.confirmDeletion===false)deleteEntryRecord(id);else openEntrySheet(id,true);}else if(b.hasAttribute('data-entry-delete-confirm'))deleteEntryRecord(id);});
document.addEventListener('keydown',e=>{const overlay=document.querySelector('.entry-overlay');if(!overlay)return;if(e.key==='Escape'){e.preventDefault();closeEntrySheet();}if(e.key==='Tab'){const buttons=[...overlay.querySelectorAll('.entry-sheet button')],first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-draft-exit]');if(!button||!button.closest('.draft-exit-overlay'))return;
 if(button.dataset.draftExit==='save')saveDraftBeforeExit();
 else if(button.dataset.draftExit==='discard')closeDraftExit(leaveAfterDraftExit);
 else {pendingDraftNavigation=null;closeDraftExit();}
});
function startForm(kind,id=null){if(kind==='hours'&&!id&&hoursAvailable(date)<=0){toast('Hai già registrato 8 ore. Modifica o elimina un’attività.');return;}if(kind==='hours'&&periodLocked(id?db.entries.find(e=>e.id===id)?.date||date:date)){toast('La quindicina è in approvazione: ore in sola lettura.');return;}editId=id;screen='form';error='';files=[];
 if(kind==='hours'){activityExpenses=id?structuredClone(db.expenses.filter(x=>x.activityId===id)):[];activityExpenseContext=null;draft=id?structuredClone(db.entries.find(e=>e.id===id)):{date,client:'',project:'',task:'',hours:'',note:'',onsite:false};}
 if(kind==='expense'){if(id)periodAnchor=db.expenses.find(e=>e.id===id)?.date||periodAnchor;else periodAnchor=homeReferenceDay();draft=id?structuredClone(db.expenses.find(e=>e.id===id)):{date:homeReferenceDay(),client:'',project:'',task:'',category:'',amount:'',trace:'',note:'',status:'Registrata',files:[]};files=draft.files||[];}
 if(kind==='absence')draft=id?structuredClone(db.absences.find(x=>x.id===id)):{type:'Ferie',from:homeReferenceDay(),to:homeReferenceDay(),start:'09:00',end:'10:00',approver:people[0],cc:'',note:''};
 if(kind==='permission')draft=id?structuredClone(db.permissions.find(x=>x.id===id)):{manager:people[0],client:'',project:'',unlimited:false,period:'',reason:''};
 draft.kind=kind;expenseSnapshot=kind==='expense'?expenseSignature(draft,files):'';draftExitBaseline=draftExitSignature();render();$('.screen').scrollTop=0;
}
const options = (rows,value,placeholder) => `<option value="">${placeholder}</option>${rows.map(([id,label])=>`<option value="${esc(id)}" ${String(value)===String(id)?'selected':''}>${esc(label)}</option>`).join('')}`;
const field = (label,name,type='text',value='',extra='') => `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const selectField = (label,name,rows,value,placeholder,extra='') => `<label class="field"><span>${label}</span><select name="${name}" ${extra}>${options(rows,value,placeholder)}</select></label>`;
function personNames(value){return Array.isArray(value)?value:String(value||'').split(';').map(x=>x.trim()).filter(Boolean);}
function peopleField(label,name,value){const names=personNames(value);return `<div class="field"><span>${label}</span><button class="picker-trigger" ${names.length?'data-i18n="off"':''} type="button" data-people-field="${name}" aria-haspopup="dialog" aria-label="${translateUI(label)}: ${esc(names.join(', ')||'Nessuna persona')}"><span>${esc(names.join(', ')||(name==='approver'?'Seleziona approvatori':'Nessuna persona in copia'))}</span>${icon('down')}</button></div>`;}
document.addEventListener('click',e=>{
 const trigger=e.target.closest('[data-people-field]');if(!trigger)return;
 captureDraft();const name=trigger.dataset.peopleField,selected=new Set(personNames(draft[name]));
 const overlay=document.createElement('div');overlay.className='picker-overlay';overlay.innerHTML=`<div class="picker-scrim" data-people-cancel></div><section class="picker-sheet" role="dialog" aria-modal="true" aria-labelledby="people-title"><div class="sheet-handle"></div><div class="row picker-heading"><h2 id="people-title">${name==='approver'?'Approvatori':'Persone in copia'}</h2><button class="icon-btn" data-people-cancel aria-label="Annulla">×</button></div><p class="small muted">Puoi selezionare più persone.</p><div class="picker-options" role="group" aria-label="Seleziona persone"></div><p class="small danger" role="alert" data-people-error></p><button class="primary" data-people-confirm>Conferma</button></section>`;
 const list=overlay.querySelector('.picker-options');const draw=()=>{list.innerHTML=[...new Set([...people,...selected])].map(person=>`<button class="picker-option" type="button" role="checkbox" aria-checked="${selected.has(person)}" data-person="${esc(person)}"><span>${esc(person)}</span>${selected.has(person)?icon('check'):'<span class="option-circle" aria-hidden="true"></span>'}</button>`).join('');};
 const close=()=>dismissSheet(overlay,()=>{$('#app').inert=false;trigger.focus({preventScroll:true});});
 overlay.addEventListener('click',event=>{const person=event.target.closest('[data-person]');if(person){selected.has(person.dataset.person)?selected.delete(person.dataset.person):selected.add(person.dataset.person);draw();return;}if(event.target.closest('[data-people-cancel]'))close();if(event.target.closest('[data-people-confirm]')){if(name==='approver'&&!selected.size){overlay.querySelector('[data-people-error]').textContent='Seleziona almeno un approvatore.';return;}draft[name]=[...selected].join('; ');trigger.querySelector('span').textContent=[...selected].join(', ')||'Nessuna persona in copia';trigger.setAttribute('aria-label',(name==='approver'?'Approvatori':'Persone in copia')+': '+([...selected].join(', ')||'Nessuna persona'));close();}});
 overlay.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();close();}});
 document.querySelector('.device-screen').append(overlay);$('#app').inert=true;draw();showSheet(overlay);
});
const textArea = (label,name,value='') => `<label class="field"><span>${label}</span><textarea name="${name}" rows="3">${esc(value)}</textarea></label>`;
function hierarchy(withTask=true){return `${selectField('Cliente','client',clients.map(c=>[c.id,c.name]),draft.client,'Seleziona un cliente','required')}${selectField('Commessa','project',(client(draft.client)?.projects||[]).map(p=>[p.id,`${p.name} · ${p.code}`]),draft.project,'Seleziona una commessa',`${!draft.client?'disabled':''} required`)}${withTask?selectField('Task','task',(project(draft.client,draft.project)?.tasks||[]).map(t=>[t.id,`${t.name} · ${t.code}`]),draft.task,'Seleziona un task',`${!draft.project?'disabled':''} required`):''}`;}
function form(){const k=draft.kind;let content='',title='',button='';
 if(k==='hours'){const capacity=hoursAvailable(draft.date,editId);title=editId?'Modifica attività':'Aggiungi attività';button='Salva attività';const recents=[...new Map([...db.entries].sort((a,b)=>b.date.localeCompare(a.date)).map(e=>[e.client+e.project+e.task,e])).values()].slice(0,3);content=`<div class="hours-date">${field('Giorno','date','date',draft.date,'required')}</div><section class="hours-duration"><label for="activity-hours">Ore lavorate</label><div class="hours-stepper"><button type="button" data-hours-step="-1" aria-label="Togli un’ora" ${Number(draft.hours)<=1?'disabled':''}>−</button><div><input id="activity-hours" aria-describedby="hours-help" name="hours" type="number" value="${esc(draft.hours)}" placeholder="0" required min="1" max="${capacity}" step="1" inputmode="numeric"><span>ore</span></div><button type="button" data-hours-step="1" aria-label="Aggiungi un’ora" ${Number(draft.hours)>=capacity?'disabled':''}>+</button></div><p id="hours-help">${capacity?`${num(capacity)} ${capacity===1?'ora disponibile':'ore disponibili'} · massimo 8 ore al giorno`:'Giornata completa · libera ore per questa attività'}</p></section><section class="hours-reference"><h2>Su cosa hai lavorato?</h2>${!editId?`<button type="button" class="copy-from-day" data-action="copy-from-day">${icon('calendar')}Copia da un giorno</button>`:''}${!editId&&recents.length?`<details class="hours-recents"><summary>${icon('clock')}Riprendi un’attività recente${icon('down')}</summary>${recents.map(e=>`<button type="button" class="recent" data-recent="${e.id}"><strong>${esc(client(e.client).name)}</strong><span>${esc(projectText(e.client,e.project))}</span><span>${esc(task(e.client,e.project,e.task)?.name||'Attività')}</span></button>`).join('')}</details>`:''}${hierarchy()}<p class="hours-hint">${!draft.client?'Scegli il cliente per vedere le commesse disponibili.':!draft.project?'Scegli la commessa per vedere i task disponibili.':!draft.task?'Seleziona il task a cui attribuire le ore.':''}</p></section>${textArea('Nota attività','note',draft.note)}<p class="note-requirement">Puoi aggiungerla dopo, ma è necessaria per inviare la quindicina in approvazione.</p><label class="switch-row"><span>Presso il cliente</span><input name="onsite" type="checkbox" ${draft.onsite?'checked':''}></label>${activityExpenseSummary()}`;}

 if(k==='expense'){title=editId?'Modifica spesa':'Nuova spesa';button=activityExpenseContext?'Aggiungi all’attività':'Salva spesa';content=`${activityExpenseContext?`<div class="activity-expense-reference"><strong>${esc(client(draft.client)?.name||'')}</strong><span>${esc(projectText(draft.client,draft.project))}</span><span>${esc(task(draft.client,draft.project,draft.task)?.name||'')} · ${fmt(draft.date)}</span></div>`:field('Data','date','date',draft.date,`required min="${periodBounds(periodAnchor).start}" max="${periodBounds(periodAnchor).end}"`)}${selectField('Causale','category',['Pranzo di lavoro','Trasferta','Trasporto','Albergo','Parcheggio','Altro'].map(x=>[x,x]),draft.category,'Seleziona una causale','required')}${activityExpenseContext?'':`<h2>Riferimento commessa</h2>${hierarchy()}`}${field('Importo (€)','amount','number',draft.amount,'required min="0.01" max="999999" step="0.01" inputmode="decimal"')}<label class="switch-row payment-flag"><span>Pagamento tracciabile</span><input type="checkbox" name="trace" ${draft.trace==='yes'?'checked':''}></label><h2>Giustificativi</h2><div id="file-list">${fileList()}</div><div class="two"><label class="attachment-btn">${icon('camera')}Scatta foto<input class="file-input" type="file" id="camera" accept="image/*" capture="environment"></label><label class="attachment-btn">${icon('clip')}Allega file<input class="file-input" type="file" id="attachments" accept="image/*,.pdf" multiple></label></div><p class="small muted">File di test: massimo 1 MB per file, 3 MB complessivi.</p>${textArea('Nota (facoltativa)','note',draft.note)}<p class="small muted">${activityExpenseContext?'La spesa verrà salvata insieme all’attività. Tornando indietro resta una bozza nell’attività.':'Se torni indietro, le modifiche vengono salvate in Bozze.'}</p>`;}
 if(k==='absence'){title='Nuova richiesta';button='Invia richiesta';content=`<div class="segments"><button type="button" data-leave-type="Ferie" class="${draft.type==='Ferie'?'selected':''}">Ferie</button><button type="button" data-leave-type="Permesso" class="${draft.type==='Permesso'?'selected':''}">Permesso</button></div>${draft.type==='Ferie'?`${field('Dal','from','date',draft.from,'required')}${field('Al','to','date',draft.to,'required')}`:`${field('Data','from','date',draft.from,'required')}<div class="two">${field('Dalle','start','time',draft.start,'required')}${field('Alle','end','time',draft.end,'required')}</div>`}<div id="duration" class="summary">${durationText()}</div>${peopleField('Approvatori','approver',draft.approver)}${peopleField('Persone in copia (facoltativo)','cc',draft.cc)}${textArea('Nota (facoltativa)','note',draft.note)}<p class="small muted">L’invio crea una richiesta di test in approvazione. Non vengono inviati messaggi.</p>`;}
 if(k==='permission'){title='Richiedi abilitazione';button='Invia richiesta';content=`${selectField('Responsabile','manager',people.map(x=>[x,x]),draft.manager,'Seleziona responsabile','required')}${hierarchy(false)}<label class="switch-row"><span>Richiedi abilitazione<br>senza limiti</span><input type="checkbox" name="unlimited" ${draft.unlimited?'checked':''}></label>${selectField('Periodo richiesto','period',['1–15 novembre 2026','16–30 novembre 2026','1–30 novembre 2026','1–15 dicembre 2026','16–31 dicembre 2026'].map(x=>[x,x]),draft.period,'Seleziona periodo','required')}${textArea('Motivo della richiesta','reason',draft.reason)}<p class="small muted">Nel prototipo il periodo resta selezionabile anche con il flag attivo: la regola definitiva è da confermare.</p>`;}
 return `${back(title)}<form id="edit-form" class="${k==='hours'?'hours-form':''}">${content}<div id="form-error" ${error?'class="error"':''} role="alert">${esc(error)}</div>${k==='hours'?'':`<button class="primary" type="submit" ${busy?'disabled':''}>${button}</button>`}${editId&&!activityExpenseContext?`<button class="secondary danger document-delete-button" type="button" data-action="delete">${icon('trash')} Elimina ${({hours:'attività',expense:'spesa',absence:'richiesta',permission:'richiesta'})[k]}</button>`:''}${k==='hours'?`<button class="primary" type="submit">${activityExpenses.length?'Salva attività e spese':'Salva attività'}</button>`:''}</form>`;
}
function openCopyActivities(){captureDraft();const dates=[...new Set(db.entries.filter(x=>!x.absenceId&&x.date!==draft.date).map(x=>x.date))].sort().reverse();const source=dates.find(x=>x<draft.date)||dates[0]||'';copyState={target:draft.date,source,returnDraft:structuredClone(draft),returnId:editId,rows:[]};loadCopySource(source);go('copy-activities');}
function loadCopySource(source){copyState.source=source;copyState.rows=source===copyState.target?[]:dayAccounting(source).entries.filter(x=>!x.absenceId).map(x=>({sourceId:x.id,selected:false,hours:x.hours,note:''}));}
function readCopyInputs(){if(!copyState)return;document.querySelectorAll('[data-copy-field]').forEach(el=>{const row=copyState.rows[Number(el.dataset.copyIndex)];if(row)row[el.dataset.copyField]=el.type==='checkbox'?el.checked:el.value;});}
function copyActivitiesView(){const count=copyState.rows.filter(x=>x.selected).length;return `${back('Copia attività')}<p class="small muted">Destinazione: ${fmt(copyState.target,{day:'numeric',month:'long',year:'numeric'})} · ${num(hoursAvailable(copyState.target))}h disponibili</p><label class="field"><span>Giorno di origine</span><input type="date" id="copy-source" value="${esc(copyState.source)}"></label><p class="small muted">Seleziona le attività. Note, spese e allegati non vengono copiati.</p><form id="copy-form">${copyState.rows.map((row,i)=>{const original=db.entries.find(x=>x.id===row.sourceId);if(!original)return '';return `<section class="copy-activity-row"><label class="copy-select"><input type="checkbox" data-copy-field="selected" data-copy-index="${i}" ${row.selected?'checked':''}><span><strong>${esc(task(original.client,original.project,original.task)?.name||'Attività')}</strong><small>${esc(client(original.client)?.name||'')} · ${esc(projectText(original.client,original.project))}</small></span><b>${num(original.hours)}h</b></label>${row.selected?`<label class="field"><span>Ore da inserire</span><input type="number" min="1" max="8" step="1" inputmode="numeric" required data-copy-field="hours" data-copy-index="${i}" value="${esc(row.hours)}"></label><label class="field"><span>Nuova nota</span><textarea rows="2" data-copy-field="note" data-copy-index="${i}" placeholder="Descrivi il lavoro della nuova giornata">${esc(row.note)}</textarea></label>`:''}</section>`;}).join('')||empty('Nessuna attività da copiare','Scegli un altro giorno di origine.')}<p class="note-requirement">Puoi aggiungere le note in seguito. Senza note non potrai inviare la quindicina in approvazione.</p><div id="copy-error" role="alert"></div><button class="primary" type="submit" ${count?'':'disabled'}>Aggiungi attività selezionate${count?' ('+count+')':''}</button></form>`;}
function prepareCopiedActivities(target,rows){if(periodLocked(target))throw Error('Il periodo di destinazione è in sola lettura.');const chosen=rows.filter(x=>x.selected);if(!chosen.length)throw Error('Seleziona almeno un’attività.');const entries=chosen.map(row=>{const original=db.entries.find(x=>x.id===row.sourceId);if(!original||original.absenceId||original.date===target)throw Error('Scegli attività di un altro giorno.');if(!project(original.client,original.project)||!task(original.client,original.project,original.task))throw Error('Cliente, commessa o task non disponibili.');const hours=Number(row.hours),note=String(row.note||'').trim();if(!Number.isInteger(hours)||hours<1||hours>8)throw Error('Inserisci ore intere, da 1 a 8.');if(note&&note.toLocaleLowerCase()===String(original.note||'').trim().toLocaleLowerCase())throw Error('La nota deve riferirsi al lavoro della nuova giornata: modificala.');return {id:uid(),date:target,client:original.client,project:original.project,task:original.task,hours,note,onsite:false};});if(sum(entries)>hoursAvailable(target))throw Error('Le attività superano le '+num(hoursAvailable(target))+' ore disponibili nella giornata. Riduci le ore o seleziona meno attività.');return entries;}
function saveCopiedActivities(event){event.preventDefault();readCopyInputs();try{const entries=prepareCopiedActivities(copyState.target,copyState.rows),next=structuredClone(db);next.entries.push(...entries);persist(next);date=copyState.target;periodAnchor=date;copyState=null;calendarCollapsed=true;go('main');toast('Attività aggiunte con le nuove descrizioni');}catch(e){const box=$('#copy-error');box.className='error';box.textContent=translateUI(e.message);box.scrollIntoView({block:'nearest'});}}
document.addEventListener('submit',e=>{if(e.target.id==='copy-form')saveCopiedActivities(e);});
function activityExpenseSummary(){return `<section class="activity-expenses"><h2>Spese dell’attività</h2>${activityExpenses.map((x,i)=>`<div class="activity-expense-row"><button type="button" data-activity-expense="${i}">${expenseCategoryMark(x.category)}<span><strong>${esc(x.category||'Spesa da completare')} · ${euro(x.amount||0)}</strong>${x.status==='Bozza'?'<small>Bozza da completare</small>':''}</span>${icon('chevron')}</button><button type="button" class="icon-btn danger" data-remove-activity-expense="${i}" aria-label="Rimuovi spesa ${i+1}">${icon('trash')}</button></div>`).join('')}<button type="button" class="activity-expense-add" data-action="activity-expense-new">${icon('plus')}${activityExpenses.length?'Aggiungi un’altra spesa':'Aggiungi una spesa'}</button><p>Facoltativo · stessi riferimenti dell’attività</p></section>`;}
function openActivityExpense(index=null){captureDraft();if(!project(draft.client,draft.project)||!task(draft.client,draft.project,draft.task)){error='Seleziona cliente, commessa e task prima di aggiungere una spesa.';render();$('#form-error').scrollIntoView({block:'nearest'});return;}activityExpenseContext={draft:structuredClone(draft),editId,index,top:$('.screen').scrollTop};draft=index===null?{kind:'expense',date:draft.date,client:draft.client,project:draft.project,task:draft.task,category:'',amount:'',trace:'no',note:'',files:[]}:structuredClone(activityExpenses[index]);draft.kind='expense';editId=null;files=structuredClone(draft.files||[]);expenseSnapshot=expenseSignature(draft,files);go('form');}
function returnToActivity(expense=null){const context=activityExpenseContext;if(expense){const x=structuredClone(expense);delete x.kind;if(context.index===null)activityExpenses.push(x);else activityExpenses[context.index]=x;}draft=context.draft;editId=context.editId;activityExpenseContext=null;files=[];error='';screen='form';render();$('.screen').scrollTop=context.top;}
function fileList(){return files.map((f,i)=>`<div class="file-row">${f.type.startsWith('image/')?`<button type="button" class="receipt-preview-button" data-receipt-preview="${i}" aria-label="Apri ricevuta ${esc(f.name)}"><img src="${esc(f.data)}" alt="Anteprima ricevuta"></button>`:icon('receipt')}<a class="grow" href="${esc(f.data)}" download="${esc(f.name)}">${esc(f.name)}</a><button type="button" class="icon-btn danger" data-file-delete="${i}" aria-label="Rimuovi ${esc(f.name)}">${icon('trash')}</button></div>`).join('');}
function openReceiptPreview(index){
 const file=files[index];if(!file?.type.startsWith('image/'))return;
 const dialog=document.createElement('dialog');dialog.className='receipt-dialog';
 dialog.innerHTML=`<header class="row"><strong>Ricevuta</strong><button class="secondary" data-receipt-close>Chiudi</button></header><div class="receipt-image-area"><img src="${esc(file.data)}" alt="${esc(file.name)}"></div><label class="field"><span>Zoom</span><input type="range" min="1" max="3" step="0.1" value="1" aria-label="Zoom ricevuta"></label><div class="two"><label class="attachment-btn">Sostituisci<input type="file" accept="image/*" hidden></label><button class="secondary danger" data-receipt-remove>Rimuovi</button></div><p class="small muted">Le modifiche saranno confermate salvando la spesa.</p>`;
 document.querySelector('.device-screen').append(dialog);dialog.showModal();
 const finish=()=>{dialog.close();dialog.remove();document.querySelector(`[data-receipt-preview="${index}"]`)?.focus({preventScroll:true});};
 dialog.querySelector('[data-receipt-close]').onclick=finish;
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});
 dialog.querySelector('input[type=range]').oninput=e=>{dialog.querySelector('.receipt-image-area img').style.width=Number(e.target.value)*100+'%';};
 dialog.querySelector('[data-receipt-remove]').onclick=()=>{captureDraft();files.splice(index,1);$('#file-list').innerHTML=fileList();finish();};
 dialog.querySelector('input[type=file]').onchange=async e=>{const replacement=e.target.files[0];if(!replacement)return;if(replacement.size>1024*1024){toast('File troppo grande: massimo 1 MB.');return;}const total=files.reduce((n,f,i)=>n+(i===index?0:Number(f.size||0)),0)+replacement.size;if(total>3*1024*1024){toast('Allegati troppo grandi: massimo 3 MB.');return;}const reader=new FileReader();reader.onload=()=>{captureDraft();files[index]={name:replacement.name,type:replacement.type,size:replacement.size,data:reader.result};$('#file-list').innerHTML=fileList();finish();};reader.readAsDataURL(replacement);};
}
document.addEventListener('click',e=>{const button=e.target.closest('[data-receipt-preview]');if(button)openReceiptPreview(Number(button.dataset.receiptPreview));});
function days(a,b){if(!a||!b||b<a)return 0;let n=0;for(let d=dt(a),end=dt(b);d<=end;d.setDate(d.getDate()+1)){if(![0,6].includes(d.getDay()))n++;}return n;}
function timeHours(a,b){if(!a||!b)return 0;const cv=x=>x.split(':').reduce((h,v,i)=>h+Number(v)*(i===0?60:1),0);return Math.max(0,(cv(b)-cv(a))/60);}
function durationText(){return draft.type==='Ferie'?`${days(draft.from,draft.to)} ${days(draft.from,draft.to)===1?'giornata richiesta':'giornate richieste'} · calendario demo lun–ven`:`${num(timeHours(draft.start,draft.end))} ore richieste`;}
function captureDraft(){const f=$('#edit-form');if(!f)return;for(const el of f.elements){if(!el.name)continue;if(el.type==='radio'){if(el.checked)draft[el.name]=el.value;}else draft[el.name]=el.type==='checkbox'?(el.name==='trace'?(el.checked?'yes':'no'):el.checked):el.value;}}
function showFieldError(message){
 document.querySelectorAll('.field-error').forEach(x=>x.remove());document.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));
 const words=[['importo','amount'],['ore','hours'],['cliente','client'],['commessa','project'],['task','task'],['orario','end'],['intervallo','to'],['motivo','reason']];const name=words.find(([word])=>message.toLowerCase().includes(word))?.[1];
 const field=document.querySelector(`#edit-form [name="${name}"]`);if(!field)return;
 field.setAttribute('aria-invalid','true');const note=document.createElement('p');note.className='field-error';note.id='current-field-error';note.role='alert';note.textContent=message;field.closest('.field,.hours-duration')?.append(note);field.setAttribute('aria-describedby',note.id);(field.hidden?field.nextElementSibling:field)?.focus({preventScroll:true});field.closest('.field,.hours-duration')?.scrollIntoView({block:'nearest'});
}
function expenseSignature(d,f){return JSON.stringify({date:d.date||TODAY,category:d.category||'',client:d.client||'',project:d.project||'',task:d.task||'',amount:String(d.amount??''),trace:d.trace==='yes'?'yes':'no',note:d.note||'',files:f});}
function saveExpenseOnLeave(){
 if(screen!=='form')return true;
 if(activityExpenseContext){if(busy){toast('Attendi il caricamento degli allegati.');return false;}captureDraft();if(expenseSignature(draft,files)!==expenseSnapshot){const x={...draft,files:structuredClone(files),status:'Bozza',amount:Number(draft.amount)||0};returnToActivity(x);}else returnToActivity();}
 if(draft.kind==='hours'&&activityExpenses.length){try{const next=structuredClone(db);next.expenses.push(...activityExpenses.filter(x=>!x.id).map(x=>({...x,id:uid(),status:'Bozza'})));persist(next);activityExpenses=[];toast('Spese salvate in Bozze');}catch(e){toast(e.message);return false;}return true;}
 if(draft.kind!=='expense')return true;
 if(busy){toast('Attendi il caricamento degli allegati.');return false;}
 captureDraft();
 if(expenseSignature(draft,files)===expenseSnapshot)return true;
 try{
  const next=structuredClone(db),original=next.expenses.find(x=>x.id===editId),d=structuredClone(draft);delete d.kind;
  d.id=original?.status==='Bozza'?original.id:uid();d.date=d.date||TODAY;d.amount=Number(d.amount)||0;d.files=structuredClone(files);d.status='Bozza';
  if(original?.status==='Registrata')d.sourceExpenseId=original.id;
  if(original?.sourceExpenseId)d.sourceExpenseId=original.sourceExpenseId;
  if(original?.status==='Bozza')next.expenses=next.expenses.map(x=>x.id===original.id?d:x);else next.expenses.push(d);
  persist(next);month=d.date.slice(0,7);periodAnchor=d.date;toast('Spesa salvata automaticamente in Bozze');return true;
 }catch(e){error=e.message;const box=$('#form-error');if(box){box.className='error';box.textContent=translateUI(error);showFieldError(error);box.scrollIntoView({block:'nearest'});}return false;}
}
function detail(){const item=[...db.absences,...db.permissions].find(x=>x.id===editId);if(!item)return back('Dettaglio');if(item.type)return absenceDetailView(item);return `${back('Dettaglio abilitazione')}<h2>${esc(client(item.client)?.name)}</h2><p>${esc(projectText(item.client,item.project))}</p>${badge(item.status)}<div class="summary">${item.unlimited?'Richiesta senza limiti':esc(item.period)}</div><div class="small"><strong>Responsabile</strong><p>${esc(item.manager)}</p>${item.period?`<strong>Periodo richiesto</strong><p>${esc(item.period)}</p>`:''}<strong>Motivo della richiesta</strong><p>${item.reason?`<span data-i18n="off">${esc(item.reason)}</span>`:'Nessuna nota'}</p></div>`;}
function absenceDetailView(item){
 const holiday=item.type==='Ferie',sameDay=item.from===(item.to||item.from),dateFormat={day:'numeric',month:'long',year:'numeric'};
 const period=holiday?(sameDay?fmt(item.from,dateFormat):`${fmt(item.from,dateFormat)} – ${fmt(item.to||item.from,dateFormat)}`):fmt(item.from,dateFormat);
 const duration=holiday?days(item.from,item.to||item.from):timeHours(item.start,item.end);
 const durationLabel=holiday?`${duration} ${duration===1?'giornata lavorativa':'giornate lavorative'}`:`${num(duration)} ${duration===1?'ora':'ore'}`;
 return `${back('Dettaglio richiesta')}<article class="absence-detail"><header class="absence-detail-heading"><span class="absence-type-icon ${holiday?'holiday':'permission'}" aria-hidden="true">${icon(holiday?'leave':'clock')}</span><h2>${esc(item.type)}</h2>${badge(item.status)}</header><section class="absence-detail-period" aria-label="Periodo richiesto"><p class="absence-detail-date">${esc(period)}</p>${!holiday?`<p class="absence-detail-time">${esc(item.start)}–${esc(item.end)}</p>`:''}<p class="absence-detail-duration">${esc(durationLabel)}${holiday?' · giornata intera':''}</p></section>${item.reason?`<section class="absence-detail-reason"><h3>Motivo del rifiuto</h3><p>${esc(item.reason)}</p></section>`:''}<section class="absence-detail-people"><h3>Approvazione</h3><dl><div><dt>Approvatori</dt><dd>${esc(item.approver||'Non indicato')}</dd></div>${item.cc?`<div><dt>In copia</dt><dd>${esc(item.cc)}</dd></div>`:''}</dl></section>${item.note?`<section class="absence-detail-note"><h3>Nota</h3><p>${esc(item.note)}</p></section>`:''}</article>`;
}
async function save(event){event.preventDefault();if(busy)return;captureDraft();error='';const d=structuredClone(draft),kind=d.kind;delete d.kind;
 try{
  for(const select of $('#edit-form').querySelectorAll('select[data-picker-required]')){if(!select.disabled&&!select.value){select.nextElementSibling?.focus();throw Error(`Seleziona ${select.closest('label')?.querySelector('span')?.textContent.toLowerCase()||'una voce'}.`);}}
  if(kind==='absence'&&!personNames(d.approver).length)throw Error('Seleziona almeno un approvatore.');
  if(['hours','expense','permission'].includes(kind)&&!project(d.client,d.project))throw Error('Seleziona cliente e commessa validi.');
  if(['hours','expense'].includes(kind)&&!task(d.client,d.project,d.task))throw Error('Seleziona un task della commessa.');
  if(kind==='hours'){if(periodLocked(d.date)||(editId&&periodLocked(db.entries.find(e=>e.id===editId)?.date||d.date)))throw Error('La quindicina è in approvazione: ore in sola lettura.');d.hours=validateActivityHours(d.hours,d.date,editId);}
  if(kind==='expense'){const bounds=periodBounds(activityExpenseContext?activityExpenseContext.draft.date:periodAnchor);if(d.date<bounds.start||d.date>bounds.end)throw Error('Scegli una data compresa nella quindicina selezionata.');d.amount=Number(d.amount);if(!Number.isFinite(d.amount)||d.amount<=0)throw Error('Inserisci un importo maggiore di zero.');if(!['yes','no'].includes(d.trace))throw Error('Indica se il pagamento è tracciabile: Sì oppure No.');d.files=structuredClone(files);d.status='Registrata';}
  if(kind==='absence'){if(d.type==='Ferie'&&(d.to<d.from||!days(d.from,d.to)))throw Error('Seleziona un intervallo che includa almeno un giorno lavorativo.');if(d.type==='Permesso'){d.to=d.from;if(timeHours(d.start,d.end)<=0)throw Error('L’orario finale deve essere successivo a quello iniziale.');}d.status='In approvazione';}
  if(kind==='permission'){if(!d.reason.trim())throw Error('Indica il motivo della richiesta.');d.status='In approvazione';}
  if(kind==='expense'&&activityExpenseContext){returnToActivity(d);return;}
  const key={hours:'entries',expense:'expenses',absence:'absences',permission:'permissions'}[kind];d.id=editId||uid();const next=structuredClone(db);if(kind==='expense'&&d.sourceExpenseId){const sourceId=d.sourceExpenseId;delete d.sourceExpenseId;next.expenses=next.expenses.filter(x=>x.id!==editId);d.id=sourceId;const found=next.expenses.some(x=>x.id===sourceId);if(found)next.expenses=next.expenses.map(x=>x.id===sourceId?d:x);else next.expenses.push(d);}else if(editId)next[key]=next[key].map(x=>x.id===editId?d:x);else next[key].push(d);if(kind==='hours'){next.expenses=next.expenses.filter(x=>x.activityId!==d.id);next.expenses.push(...activityExpenses.map(x=>({...x,id:x.id||uid(),activityId:d.id,date:d.date,client:d.client,project:d.project,task:d.task})));}persist(next);if(kind==='hours')activityExpenses=[];
  if(kind==='hours'){date=d.date;periodAnchor=d.date;}
  if(kind==='expense'){month=d.date.slice(0,7);periodAnchor=d.date;}
  if(kind==='absence'){absenceYear=Number(d.from.slice(0,4));absenceStatus='all';absenceLimit=20;}
  if(kind==='permission'){permissionTab='requests';go('permissions');}else go('main');toast(kind==='absence'||kind==='permission'?'Richiesta di test inviata':'Dati salvati nel browser');
 }catch(e){error=e.message;const box=$('#form-error');box.className='error';box.textContent=translateUI(error);showFieldError(error);box.scrollIntoView({block:'nearest'});}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.workKind){go(b.dataset.workKind==='clients'?'work-clients':'work-projects');return;}
 if(b.hasAttribute('data-activity-expense')){openActivityExpense(Number(b.dataset.activityExpense));return;}
 if(b.hasAttribute('data-remove-activity-expense')){captureDraft();activityExpenses.splice(Number(b.dataset.removeActivityExpense),1);const top=$('.screen').scrollTop;render();$('.screen').scrollTop=top;return;}
 if(b.dataset.timesheetAbsence){absenceReturnPending=false;editId=b.dataset.timesheetAbsence;go('detail');return;}
 if(b.dataset.view){if(shouldConfirmDraftExit()){const target=b.dataset.view;pendingDraftNavigation=()=>{activateSectionPeriod(target);view=target;editId=null;returnToPeriod=false;go('main');};openDraftExit();return;}if(!saveExpenseOnLeave())return;activateSectionPeriod(b.dataset.view);view=b.dataset.view;if(view==='timesheet')calendarCollapsed=false;editId=null;returnToPeriod=false;go('main');return;}
 if(b.dataset.periodStep){const p=getPeriod(),d=dt(Number(b.dataset.periodStep)<0?p.start:p.end);d.setDate(d.getDate()+Number(b.dataset.periodStep));periodAnchor=iso(d);render();return;}
 if(b.dataset.periodDate){const selected=b.dataset.periodDate;activateSectionPeriod('timesheet');date=selected;periodAnchor=date;calendarCollapsed=true;view='timesheet';returnToPeriod=true;go('main');return;}
 if(b.dataset.date){if(Date.now()<weekSwipeSuppressUntil)return;date=b.dataset.date;periodAnchor=date;calendarCollapsed=false;render();$('.screen').scrollTop=0;setCalendarCollapsed(true,e.detail!==0);return;}
 if(b.dataset.week){changeWeek(Number(b.dataset.week));return;}
 if(b.dataset.month){const d=dt(month+'-01');d.setMonth(d.getMonth()+Number(b.dataset.month));month=iso(d).slice(0,7);render();return;}
 if(b.dataset.expenseStatus){expenseStatus=b.dataset.expenseStatus;render();return;}
 if(b.dataset.absenceFilter){absenceStatus=absenceStatus===b.dataset.absenceFilter?'all':b.dataset.absenceFilter;absenceLimit=20;render();return;}
 if(b.dataset.absenceYearStep){absenceYear+=Number(b.dataset.absenceYearStep);absenceLimit=20;render();return;}
 if(b.dataset.chartStep){selectChartMonth(chartMonth+Number(b.dataset.chartStep));return;}
 if(b.dataset.collapse){collapsed.has(b.dataset.collapse)?collapsed.delete(b.dataset.collapse):collapsed.add(b.dataset.collapse);const scroll=$('.screen').scrollTop;render();$('.screen').scrollTop=scroll;return;}
 if(b.dataset.edit){if(view==='timesheet')openEntrySheet(b.dataset.edit);else openDocumentActions('expense',b.dataset.edit);return;}
 if(b.dataset.detail){const item=[...db.absences,...db.permissions].find(x=>x.id===b.dataset.detail);absenceReturnPending=screen==='absence-pending';if(item?.status==='Bozza'){startForm(item.type?'absence':'permission',item.id);return;}editId=b.dataset.detail;go('detail');return;}
 if(b.dataset.absenceTab){absenceTab=b.dataset.absenceTab;render();return;}
 if(b.dataset.permissionTab){permissionTab=b.dataset.permissionTab;render();return;}
 if(b.dataset.hoursStep){captureDraft();const n=Math.floor(Number(draft.hours))||0;draft.hours=Math.min(hoursAvailable(draft.date,editId),Math.max(1,n+Number(b.dataset.hoursStep)));const top=$('.screen').scrollTop;render();$('.screen').scrollTop=top;return;}
 if(b.dataset.recent){captureDraft();const r=db.entries.find(x=>x.id===b.dataset.recent);Object.assign(draft,{client:r.client,project:r.project,task:r.task});render();return;}
 if(b.dataset.leaveType){captureDraft();draft.type=b.dataset.leaveType;if(draft.type==='Permesso')draft.to=draft.from;render();return;}
 if(b.hasAttribute('data-file-delete')){captureDraft();files.splice(Number(b.dataset.fileDelete),1);$('#file-list').innerHTML=fileList();return;}
 switch(b.dataset.action){
 case'timesheet-today':date=homeReferenceDay();periodAnchor=date;calendarCollapsed=false;render();$('.screen').scrollTop=0;break;
 case'calendar-toggle':if(Date.now()<calendarGestureSuppressUntil)break;setCalendarCollapsed(!calendarCollapsed,e.detail!==0);break;
 case'copy-from-day':openCopyActivities();break;
 case'new':startForm({timesheet:'hours',expenses:'expense',absences:'absence'}[view]);break;
 case'activity-expense-new':openActivityExpense();break;
 case'back':navigateBack();break;
 case'home-period-review':activateSectionPeriod('review');periodAnchor=homeReferenceDay();returnToPeriod=false;go('period-review');break;
 case'period-review':{const selected=periodAnchor;activateSectionPeriod('review');periodAnchor=selected;go('period-review');break;}
 case'period-return':activateSectionPeriod('review');view='stats';returnToPeriod=false;go('period-review');break;
 case'period-first':{const d=getPeriod().days.find(x=>x.expected&&!x.complete);if(d){activateSectionPeriod('timesheet');date=d.date;periodAnchor=date;view='timesheet';returnToPeriod=true;go('main');}break;}
 case'period-first-note':{const first=getPeriod().missingNotes[0];if(first){activateSectionPeriod('timesheet');date=first.date;periodAnchor=date;view='timesheet';returnToPeriod=true;calendarCollapsed=true;startForm('hours',first.id);}break;}
 case'period-send':{const p=getPeriod();try{validatePeriodForSubmission(p);go('period-confirm');}catch(e){toast(e.message);}break;}
 case'period-confirm-send':{const p=getPeriod();if(p.sent){go('period-review');break;}try{validatePeriodForSubmission(p);}catch(e){go('period-review');toast(e.message);break;}try{const next=structuredClone(db);next.periodSubmissions||={};next.periodSubmissions[p.start]={start:p.start,end:p.end,status:'In approvazione',sentAt:new Date().toISOString(),hours:p.recorded};persist(next);go('period-review');toast('Quindicina inviata in approvazione · test');}catch(e){const box=$('#period-error');box.className='error';box.textContent=e.message;}break;}
 case'permissions':search='';go('permissions');break;
 case'permission-new':startForm('permission');break;
 case'settings':go('settings');break;
 case'text-settings':go('text-settings');break;
 case'app-info':go('app-info');break;
 case'demo-settings':go('demo-settings');break;
 case'replay-launch':runLaunchAnimation();break;
 case'profile-photo':go('profile-photo');break;
 case'profile-photo-remove':{const next=structuredClone(db);delete next.settings.profilePhoto;try{persist(next);render();toast('Foto personalizzata rimossa');}catch(x){toast(x.message);}break;}
 case'support':go('support');break;
 case'notification-settings':go('notification-settings');break;
 case'stats-detail':go('stats-detail');break;
 case'home-drafts':activateSectionPeriod('expenses');periodAnchor=homeReferenceDay();view='expenses';expenseStatus='Bozza';go('main');break;
 case'home-pending':view='absences';absenceLimit=20;go('absence-pending');break;
 case'absence-pending':absenceLimit=20;go('absence-pending');break;
 case'absence-more':{const top=$('.screen').scrollTop;absenceLimit+=20;render();$('.screen').scrollTop=top;break;}
 case'weekends':{const next=structuredClone(db);next.settings.weekends=!next.settings.weekends;try{persist(next);render();}catch(x){toast(x.message);}break;}
 case'reset':go('confirm-reset');break;
 case'confirm-reset':try{persist(seed());date=TODAY;month='2026-11';periodAnchor=TODAY;go('settings');toast('Dati di test ripristinati');}catch(x){toast(x.message);}break;
 case'delete':captureDraft();if(db.settings.confirmDeletion===false)deleteFormRecord();else go('confirm-delete');break;
 case'confirm-delete':deleteFormRecord();break;
 case'cancel-confirm':if(screen==='confirm-reset'&&returnToOrigin())break;go(screen==='confirm-delete'?'form':'settings');break;
 }
});
document.addEventListener('submit',e=>{if(e.target.id==='edit-form')save(e);});
document.addEventListener('input',e=>{
 if(e.target.id==='permission-search'){search=e.target.value;const p=new DOMParser().parseFromString(permissionList(),'text/html');$('#permission-results').innerHTML=p.querySelector('#permission-results').innerHTML;}
 if(e.target.closest('#edit-form')){if(e.target.name==='hours'){e.target.setCustomValidity(e.target.value&&!Number.isInteger(Number(e.target.value))?translateUI('Inserisci solo ore intere, senza decimali.'):'');const n=Number(e.target.value);const minus=$('[data-hours-step="-1"]'),plus=$('[data-hours-step="1"]');if(minus)minus.disabled=n<=1;if(plus)plus.disabled=n>=hoursAvailable(draft.date,editId);}captureDraft();if($('#duration'))$('#duration').textContent=durationText();}
});
document.addEventListener('change',async e=>{
 const el=e.target;
 if(saveSettingControl(el))return;
 if(el.id==='copy-source'){loadCopySource(el.value);render();return;}
 if(el.dataset.copyField){readCopyInputs();if(el.type==='checkbox'){const top=$('.screen').scrollTop;render();$('.screen').scrollTop=top;}return;}
 if(el.id==='absence-year'){absenceYear=Number(el.value);absenceLimit=20;render();return;}
 if(el.id==='expense-sort'){const next=structuredClone(db);next.settings.expenseSort=el.value;try{persist(next);render();}catch(e){toast(e.message);}return;}
 if(el.id==='absence-status'){absenceStatus=el.value;absenceLimit=20;render();return;}
 if(el.id==='stat-year'){const year=Number(el.value);if(Number.isInteger(year)&&statisticsYears().includes(year)){statYear=year;refreshPerformance();}return;}
 if(el.id==='timesheet-period-select'){let selected=dt(el.value);while([0,6].includes(selected.getDay()))selected.setDate(selected.getDate()+1);date=iso(selected);periodAnchor=date;calendarCollapsed=false;render();$('.screen').scrollTop=0;return;}
 if(el.id==='period-select'){periodAnchor=el.value;if(desktopEnabled()&&view==='timesheet'){date=periodBounds(periodAnchor).start;screen='main';}render();$('.screen').scrollTop=0;return;}
 if(el.id==='profile-photo-file'){await saveProfilePhoto(el.files?.[0]);return;}
 if(el.id==='setting-language'){const next=structuredClone(db);next.settings.language=['it','en','de'].includes(el.value)?el.value:'it';try{persist(next);render();}catch(x){toast(x.message);}return;}
 if(el.id==='setting-appearance'){const next=structuredClone(db);next.settings.appearance=el.value;try{persist(next);applyAppearance();}catch(x){el.value=db.settings.appearance||'system';toast(x.message);}return;}
 if(el.id==='setting-glass'||el.id==='setting-dark'){const next=structuredClone(db);if(el.id==='setting-glass')next.settings.reduceTransparency=!el.checked;else next.settings.darkMode=el.checked;try{persist(next);document.documentElement.classList.toggle('reduce-transparency',!!next.settings.reduceTransparency);document.documentElement.classList.toggle('dark-mode',!!next.settings.darkMode);}catch(x){el.checked=!el.checked;toast(x.message);}return;}
 if(el.id==='setting-transparency'){const next=structuredClone(db);next.settings.reduceTransparency=el.checked;try{persist(next);document.documentElement.classList.toggle('reduce-transparency',el.checked);}catch(x){toast(x.message);}return;}
 if(el.dataset.notification){if(!notificationTypes.some(([key])=>key===el.dataset.notification))return;const next=structuredClone(db);next.settings.notifications||={};next.settings.notifications[el.dataset.notification]=el.checked;try{persist(next);}catch(x){el.checked=!el.checked;toast(x.message);}return;}
 if(el.id==='setting-weekends'){const next=structuredClone(db);next.settings.weekends=el.checked;try{persist(next);}catch(x){toast(x.message);}return;}
 if((el.name==='task'||el.name==='date')&&draft.kind==='hours'){captureDraft();const top=$('.screen').scrollTop;render();$('.screen').scrollTop=top;return;}
 if(el.name==='client'||el.name==='project'){captureDraft();if(el.name==='client')draft.project='';draft.task='';const top=$('.screen').scrollTop;render();$('.screen').scrollTop=top;return;}
 if(el.type==='file'){
  const picked=[...el.files];if(!picked.length)return;captureDraft();busy=true;const submit=$('#edit-form button[type="submit"]');submit.disabled=true;
  try{const additions=[];for(const f of picked){if(!f.type.startsWith('image/')&&f.type!=='application/pdf')throw Error('Sono ammessi immagini e PDF.');if(f.size>1024*1024)throw Error('Il file supera 1 MB. Scegli un file di test più piccolo.');if([...files,...additions].reduce((s,x)=>s+(x.size||0),0)+f.size>3*1024*1024)throw Error('Gli allegati superano 3 MB complessivi.');const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Impossibile leggere il file.'));r.readAsDataURL(f);});additions.push({name:f.name,type:f.type,size:f.size,data});}files.push(...additions);$('#file-list').innerHTML=fileList();toast('Allegato aggiunto alla spesa');}catch(x){toast(x.message);}finally{busy=false;submit.disabled=false;el.value='';}
 }
});
function runLaunchAnimation(){const surface=$('.device-screen'),original=$('#launch-screen');if(!original)return;surface.classList.add('is-launching');const overlay=cloneLocalizedUI(original);overlay.hidden=false;overlay.classList.remove('launch-exit');original.replaceWith(overlay);$('#app').inert=true;const reduced=reduceMotionEnabled();let finished=false;const finish=()=>{if(finished)return;finished=true;clearTimeout(deadline);overlay.classList.add('launch-exit');$('#app').inert=false;setTimeout(()=>{overlay.hidden=true;surface.classList.remove('is-launching');},200);};const deadline=setTimeout(finish,reduced?220:1550);overlay.querySelector('.launch-skip').onclick=finish;overlay.onkeydown=e=>{if(e.key==='Escape')finish();};}
render();















 // Covers sheets, filtered lists, calendar updates and asynchronous validation messages.
let localizationQueued=false;
const uiTranslationObserver=new MutationObserver(()=>{
 if(localizationQueued)return;
 localizationQueued=true;
 queueMicrotask(()=>{localizationQueued=false;localizeUI(document.body);});
});
uiTranslationObserver.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','aria-valuetext','placeholder','title','alt']});
localizeUI(document.body);
