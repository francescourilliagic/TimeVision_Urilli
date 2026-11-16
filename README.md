# TimeVision Web

Applicazione web dimostrativa completa, adattata dall’app iPhone alla Home desktop approvata. Progetto statico senza compilazione: `dist/`.

## Pagine e flussi
Home, Timesheet giornaliero e tabellare, riepilogo/invio della quindicina, Spese, Assenze (ferie e permessi), Abilitazioni commesse, Profilo, Impostazioni, Supporto e dettagli.

Il Profilo si apre dal nome Francesco Urilli in basso nella barra laterale; su browser piccoli dal nome nell’intestazione. Non compare nel menu principale.

I moduli supportano creazione e modifica, bozze riapribili senza duplicazioni, allegati locali, approvatori e persone in copia multipli. Le richieste inviate e i periodi bloccati rispettano la sola lettura. L’inserimento delle ore rispetta il limite giornaliero di otto ore, comprese le assenze approvate.

Nel riepilogo della quindicina i giorni con annotazioni mancanti hanno un indicatore; l’elenco mostra ogni attività, cliente, commessa, giorno e ore. Cliccando l’avviso si apre l’attività corretta. L’invio richiede ore e note complete.

## Esecuzione locale
`python3 -m http.server 4173 --directory dist`

## Dati e limiti
Salvataggio locale nel browser, chiave compatibile con il motore dimostrativo dell’app. Nessun backend aziendale, sincronizzazione con l’iPhone o invio reale: gli invii cambiano lo stato locale. Il sito resta privato su Sites. Il progetto non contiene i dati effettivamente inseriti dagli utenti nel browser.

Il calendario dimostrativo usa otto ore lun–ven. Restano le date e le assenze approvate delle fixture, anche future; le regole effettive aziendali non sono collegate. Per nuove installazioni viene aggiunta un’attività di esempio senza nota nel giorno corrente, se lavorativo, per rendere verificabile l’avviso.

## Struttura
- `core/`: motore, traduzioni e componenti ripresi dall’app; la versione iPhone resta separata.
- `workspace.js`, `workspace.css`: adattamento desktop, navigazione, Home e avvisi delle annotazioni.
- `home-template.js`, `styles.css`: struttura e identità della Home web approvata.

## Verifica
48 controlli funzionali WebKit superati, inclusa la regressione del periodo storico nel riepilogo. 480 casi di layout: 20 pagine/stati, tre lingue, due temi, quattro larghezze (320/375/768/1440). Controllati visivamente Home, Timesheet, Assenze, Impostazioni e avvisi della quindicina. Navigazioni orizzontali e tabelle mantengono lo scorrimento previsto.
