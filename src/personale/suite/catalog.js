const suiteAreas = [
 {
  "id": "01",
  "slug": "home",
  "group": "personale",
  "title": "Home e contesti",
  "summary": "Priorità, richieste e scadenze del contesto selezionato.",
  "href": "#home"
 },
 {
  "id": "02",
  "slug": "profilo",
  "group": "personale",
  "title": "Profilo e rapporto",
  "summary": "Rapporto di lavoro e richieste di correzione dei dati.",
  "href": "#profilo"
 },
 {
  "id": "03",
  "slug": "organizzazione",
  "group": "hr",
  "title": "Organizzazione",
  "summary": "Directory, organigramma, posizioni e livelli.",
  "href": "#persone"
 },
 {
  "id": "04",
  "slug": "approvazioni",
  "group": "personale",
  "title": "Da fare e approvazioni",
  "summary": "Attività da svolgere, decisioni e deleghe.",
  "href": "#moduli/attivita"
 },
 {
  "id": "05",
  "slug": "presenze",
  "group": "lavoro",
  "title": "Timbratura e rilevazione presenze",
  "summary": "Timbrature, pause, registro e rettifiche.",
  "href": "#presenze"
 },
 {
  "id": "06",
  "slug": "turni",
  "group": "lavoro",
  "title": "Orari, turni e copertura",
  "summary": "Turni pubblicati, disponibilità e cambi orario.",
  "href": "#moduli/turni"
 },
 {
  "id": "07",
  "slug": "timesheet",
  "group": "lavoro",
  "title": "Timesheet, note e quindicine TimeVision",
  "summary": "Attività su commessa, note e invio della quindicina.",
  "href": "#timesheet"
 },
 {
  "id": "08",
  "slug": "assenze",
  "group": "lavoro",
  "title": "Assenze, calendario e disponibilità",
  "summary": "Ferie, permessi, disponibilità e variazioni.",
  "href": "#assenze"
 },
 {
  "id": "09",
  "slug": "saldi",
  "group": "lavoro",
  "title": "Saldi e movimenti",
  "summary": "Residui per unità, movimenti e stato delle fonti demo.",
  "href": "#moduli/saldi"
 },
 {
  "id": "10",
  "slug": "commesse",
  "group": "lavoro",
  "title": "Progetti, commesse e abilitazioni",
  "summary": "Progetti, abilitazioni e assegnazioni.",
  "href": "#commesse"
 },
 {
  "id": "11",
  "slug": "spese",
  "group": "lavoro",
  "title": "Spese, trasferte e rimborsi",
  "summary": "Note spese, giustificativi e revisione Finance.",
  "href": "#spese"
 },
 {
  "id": "12",
  "slug": "carte",
  "group": "finance",
  "title": "Carte e transazioni",
  "summary": "Richieste carta e riconciliazione simulata dei movimenti.",
  "href": "#moduli/carte"
 },
 {
  "id": "13",
  "slug": "ingressi",
  "group": "hr",
  "title": "Preboarding e onboarding",
  "summary": "Percorsi di ingresso, referente e attività del preassunto.",
  "href": "#moduli/ingressi"
 },
 {
  "id": "14",
  "slug": "uscite",
  "group": "hr",
  "title": "Uscite e trasferimenti",
  "summary": "Piani di uscita, trasferimenti e verifiche IT.",
  "href": "#moduli/uscite"
 },
 {
  "id": "15",
  "slug": "recruiting",
  "group": "hr",
  "title": "Recruiting e ATS",
  "summary": "Candidature, colloqui, offerte e passaggio al preboarding.",
  "href": "#moduli/recruiting"
 },
 {
  "id": "16",
  "slug": "documenti",
  "group": "personale",
  "title": "Documenti, modelli e firme",
  "summary": "Documenti, cedolini facsimile e richieste di firma demo.",
  "href": "#documenti"
 },
 {
  "id": "17",
  "slug": "workflow",
  "group": "admin",
  "title": "Workflow",
  "summary": "Modelli versionati, prerequisiti ed esecuzioni.",
  "href": "#moduli/workflow"
 },
 {
  "id": "18",
  "slug": "competenze",
  "group": "crescita",
  "title": "Competenze, cataloghi e crescita",
  "summary": "Competenze attese ed evidenze da verificare.",
  "href": "#crescita/competenze"
 },
 {
  "id": "19",
  "slug": "formazione",
  "group": "crescita",
  "title": "Formazione, LMS e certificazioni",
  "summary": "Corsi, avanzamento e richieste di iscrizione.",
  "href": "#crescita/formazione"
 },
 {
  "id": "20",
  "slug": "performance",
  "group": "crescita",
  "title": "Performance e cicli di valutazione",
  "summary": "Cicli, autovalutazioni, calibrazione e risultati.",
  "href": "#moduli/performance"
 },
 {
  "id": "21",
  "slug": "obiettivi",
  "group": "crescita",
  "title": "Obiettivi e OKR",
  "summary": "Misure, target e avanzamento personale o di team.",
  "href": "#crescita/obiettivi"
 },
 {
  "id": "22",
  "slug": "feedback",
  "group": "crescita",
  "title": "Feedback continuo e incontri 1:1",
  "summary": "Incontri 1:1 e feedback al destinatario.",
  "href": "#moduli/feedback"
 },
 {
  "id": "23",
  "slug": "sondaggi",
  "group": "crescita",
  "title": "Sondaggi, clima ed eNPS",
  "summary": "Raccolta risposte e risultati aggregati sopra soglia.",
  "href": "#moduli/sondaggi"
 },
 {
  "id": "24",
  "slug": "community",
  "group": "azienda",
  "title": "Community, comunicazioni ed eventi",
  "summary": "Comunicazioni per gruppo e appuntamenti della community.",
  "href": "#persone/community"
 },
 {
  "id": "25",
  "slug": "kudos",
  "group": "azienda",
  "title": "Kudos e riconoscimenti",
  "summary": "Ringraziamenti a colleghi e visibilità del messaggio.",
  "href": "#moduli/kudos"
 },
 {
  "id": "26",
  "slug": "spazi",
  "group": "azienda",
  "title": "Spazi e prenotazioni",
  "summary": "Sale, scrivanie, disponibilità locale e prenotazioni.",
  "href": "#servizi/spazi"
 },
 {
  "id": "27",
  "slug": "dotazioni",
  "group": "it",
  "title": "Inventario, dotazioni e consegne",
  "summary": "Inventario, consegne, assegnazioni e restituzioni.",
  "href": "#servizi/dotazioni"
 },
 {
  "id": "28",
  "slug": "applicazioni",
  "group": "it",
  "title": "Servizi IT, applicazioni e accessi",
  "summary": "Richieste applicative, approvazione ed esiti IT demo.",
  "href": "#moduli/applicazioni"
 },
 {
  "id": "29",
  "slug": "assistenza",
  "group": "it",
  "title": "Ticket e assistenza interna",
  "summary": "Richieste di assistenza, risposte e risoluzioni.",
  "href": "#servizi/ticket"
 },
 {
  "id": "30",
  "slug": "procedure",
  "group": "azienda",
  "title": "Procedure, handbook e supporto",
  "summary": "Procedure pubblicate, ricerca e redazione.",
  "href": "#servizi/procedure"
 },
 {
  "id": "31",
  "slug": "paghe",
  "group": "finance",
  "title": "Retribuzioni, buste paga e variabili",
  "summary": "Cedolini facsimile e preparazione variabili paghe.",
  "href": "#moduli/variabili"
 },
 {
  "id": "32",
  "slug": "benefit",
  "group": "personale",
  "title": "Benefit e retribuzione flessibile",
  "summary": "Catalogo demo, adesioni e attivazioni simulate.",
  "href": "#moduli/benefit"
 },
 {
  "id": "33",
  "slug": "organico",
  "group": "hr",
  "title": "Organico e pianificazione delle assunzioni",
  "summary": "Scenari, FTE, costo previsto e posizioni da coprire.",
  "href": "#moduli/organico"
 },
 {
  "id": "34",
  "slug": "acquisti",
  "group": "finance",
  "title": "Acquisti, fornitori e ordini",
  "summary": "Richieste, approvazioni, ordini e consegne parziali.",
  "href": "#moduli/acquisti"
 },
 {
  "id": "35",
  "slug": "vendite",
  "group": "finance",
  "title": "CRM, preventivi, vendite e fatturazione",
  "summary": "Trattative, preventivi e richieste contabili.",
  "href": "#moduli/vendite"
 },
 {
  "id": "36",
  "slug": "report",
  "group": "analisi",
  "title": "Analytics, chargeability e controllo economico",
  "summary": "Ore, fonti, periodi, report ed export autorizzati nella demo.",
  "href": "#moduli/report"
 },
 {
  "id": "37",
  "slug": "assistente",
  "group": "personale",
  "title": "Assistente e fonti",
  "summary": "Ricerca locale nelle procedure consultabili.",
  "href": "#moduli/assistente"
 },
 {
  "id": "38",
  "slug": "permessi",
  "group": "admin",
  "title": "Amministrazione, permessi e audit",
  "summary": "Simulazione accessi e registro delle modifiche.",
  "href": "#moduli/permessi"
 },
 {
  "id": "39",
  "slug": "notifiche",
  "group": "personale",
  "title": "Notifiche, preferenze e scadenze",
  "summary": "Centro notifiche, preferenze e promemoria demo.",
  "href": "#moduli/notifiche"
 },
 {
  "id": "40",
  "slug": "import",
  "group": "admin",
  "title": "Integrazioni, import e qualità dei dati",
  "summary": "Anteprima CSV, errori per riga e conferma import.",
  "href": "#moduli/import"
 },
 {
  "id": "41",
  "slug": "canale",
  "group": "riservato",
  "title": "Canale dedicato",
  "summary": "Accesso separato a uno scenario sintetico.",
  "href": "#moduli/canale"
 },
 {
  "id": "42",
  "slug": "piattaforma",
  "group": "admin",
  "title": "Piattaforma e servizi",
  "summary": "Configurazione locale dei servizi ed escalation demo.",
  "href": "#moduli/piattaforma"
 },
 {
  "id": "43",
  "slug": "tesoreria",
  "group": "finance",
  "title": "Tesoreria, conti e pagamenti",
  "summary": "Richieste di pagamento, autorizzazione ed esiti simulati.",
  "href": "#moduli/tesoreria"
 },
 {
  "id": "44",
  "slug": "incentivi",
  "group": "finance",
  "title": "Incentivi e compensazione variabile",
  "summary": "Pesi, tassi di payout e premi consolidati in demo.",
  "href": "#moduli/incentivi"
 },
 {
  "id": "45",
  "slug": "software",
  "group": "it",
  "title": "Software, licenze e abbonamenti",
  "summary": "Licenze, scadenze contrattuali e revoche demo.",
  "href": "#moduli/software"
 },
 {
  "id": "46",
  "slug": "revisioni",
  "group": "hr",
  "title": "Revisioni salariali e promozioni",
  "summary": "Cicli retributivi, proposte, decisioni e finalizzazione.",
  "href": "#moduli/revisioni"
 },
 {
  "id": "47",
  "slug": "configurabili",
  "group": "admin",
  "title": "Campi, tabelle e configurazioni personalizzate",
  "summary": "Schemi tipizzati, valori e migrazioni versionate.",
  "href": "#moduli/configurabili"
 },
 {
  "id": "48",
  "slug": "costi",
  "group": "analisi",
  "title": "Pianificazione e chiusure",
  "summary": "Confronto piano e consuntivo, fonti e chiusure.",
  "href": "#moduli/costi"
 }
];
