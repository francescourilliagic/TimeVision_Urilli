# TimeVision Web

Analisi dei widget per le home di tutti i ruoli: [DASHBOARD-WIDGET-ANALYSIS.md](DASHBOARD-WIDGET-ANALYSIS.md).

Primo step dopo l'analisi: la Vista Responsabile mostra i presìdi pubblicati del proprio team nei prossimi 30 giorni, con accesso al turno preciso. La vecchia fila di quattro contatori è rimossa; la lista delle scadenze esclude i turni già mostrati nel widget e non tratta la data di pubblicazione della bacheca come scadenza.

Portale TimeVision nell’identità AGIC. Il sito statico viene pubblicato da `dist/`.

## GitHub e GitHub Pages

La repository consigliata contiene **questa cartella `site/`**: codice sorgente in `src/`, sito statico in `dist/`, script, test, dipendenze bloccate (`package-lock.json`) e documentazione utile. Non caricare `archive/` né duplicare il contenuto in un'altra cartella. `dist/` è mantenuta nel repository per consentire anche la pubblicazione rapida; il workflow GitHub Actions la rigenera dal sorgente e pubblica solo quella cartella.

Per collegare GitHub Pages dopo aver creato una nuova repository personale:

1. Caricare il contenuto di questa cartella nella root della repository.
2. In GitHub aprire **Settings → Pages** e impostare **Source: GitHub Actions**.
3. Eseguire il workflow **Deploy TimeVision to GitHub Pages** nella scheda **Actions** (o fare push sul branch `main`).
4. Copiare l’URL mostrato dal workflow riuscito.

Il job `build` genera e carica l’artefatto anche prima che GitHub Pages sia configurato. Per pubblicarlo, il job `deploy` richiede che **Source: GitHub Actions** sia impostato come al punto 2.

Il workflow usa il percorso standard `/<nome-repository>/`; i link relativi del sito funzionano anche quando la repository non si chiama `username.github.io`.

Questa repository contiene un prototipo dimostrativo. I dati d'esempio nel codice sono pubblici; i dati inseriti nell'app vengono conservati nel browser. Non inserire dati aziendali reali, credenziali o informazioni personali. Il sito pubblicato da GitHub Pages è pubblico, salvo configurazioni GitHub Enterprise specifiche.

### Istruzioni per GitHub Copilot

Usare questa repository come contesto del progetto. Il file `README.md` è la guida principale; `PRODUCT.md` e `DESIGN.md` descrivono prodotto e interfaccia. Per modificare i moduli intervenire in `src/` e rigenerare `dist/` con `npm ci && npm run build`. Non modificare `dist/` a mano. La pubblicazione è gestita da `.github/workflows/pages.yml`.

## Uso e flussi
La barra laterale raccoglie Timesheet, Presenze, Spese, Assenze, Commesse, Persone, Documenti, Crescita e Servizi. Su finestre strette si apre dal pulsante di navigazione. Le aree e le relative azioni seguono la vista di lavoro selezionata.

Home su due righe; Timesheet con matrice della quindicina, dettaglio giornaliero e inspector destro; Spese, Assenze e Abilitazioni commesse in tabelle; Impostazioni su due colonne. Il Profilo si apre dal nome Francesco Urilli in basso nella barra laterale e non compare nel menu principale. Sono disponibili anche Supporto e dettagli.

I moduli supportano creazione e modifica, bozze riapribili senza duplicazioni, allegati locali, approvatori e persone in copia multipli. I selettori con ricerca sono ancorati al campo. Il ritorno dall’inspector ripristina periodo, scorrimento e focus; le modifiche non salvate mantengono la protezione della bozza. Richieste inviate e periodi bloccati rispettano la sola lettura. Il limite giornaliero è di otto ore, comprese le assenze approvate.

La Home resta sulla quindicina corrente; i periodi delle sezioni sono indipendenti. Il riepilogo conserva il periodo scelto nel Timesheet. Calendario e lista segnalano le annotazioni mancanti; ogni avviso apre la relativa attività. L’invio richiede ore e note complete.

## Esecuzione locale
`python3 -m http.server 4173 --directory dist`

## Dati e limiti
Salvataggio locale nel browser, con chiave compatibile con il motore dimostrativo dell’app. Nessun backend aziendale, sincronizzazione con l’iPhone o invio reale: gli invii cambiano lo stato locale. Il sito resta privato su Sites. Il progetto non contiene i dati effettivamente inseriti dagli utenti nel browser.

Il calendario dimostrativo usa otto ore lun–ven. Restano le date e le assenze approvate delle fixture, anche future; le regole effettive aziendali non sono collegate. Per nuove installazioni viene aggiunta un’attività di esempio senza nota nel giorno corrente, se lavorativo, per rendere verificabile l’avviso.

## Struttura
- `dist/core/`: motore, traduzioni e componenti ripresi dall’app; la versione iPhone resta separata.
- `dist/workspace.js`, `dist/workspace.css`: collegamento tra motore, navigazione web e Home approvata.
- `dist/desktop.js`, `dist/desktop.css`: composizione desktop, tabelle, inspector, selettori ancorati e menu per finestre strette; caricati dopo gli adattamenti precedenti.
- `dist/home-template.js`, `dist/styles.css`: struttura e identità della Home web approvata.
- `PRODUCT.md`, `DESIGN.md`, `DESKTOP-BRIEF.md`: contesto prodotto, sistema visivo e contratto della superficie desktop.

## Verifica
Evidenze in `../../work/`: 48 controlli funzionali WebKit superati (`desktop-v3-flow-results.json`) e 23 controlli di interazione desktop superati (`desktop-v3-interaction-results.json`). Il controllo layout comprende 120 casi per larghezza a 1024, 1366, 1440 e 1920px: 20 pagine/stati, tre lingue (it/en/de) e due temi. Altri 120 casi con testo ingrandito a 1024px non riportano errori. I controlli a 900×700 e 1200×1400 confermano schermata di accesso e workspace inerte.

La revisione finale frontend/desktop ha espresso «ship» sulle schermate fornite a 1440×900, 1024×768 e sulla schermata di accesso a 390×844; il revisore non ha eseguito autonomamente il browser. Queste verifiche non attestano dispositivi fisici o compatibilità completa tra browser. Il launcher Impeccable non era disponibile: nessun passaggio del detector è dichiarato. L’assenza preesistente di `.impeccable/design.json` resta uno scostamento dello strumento, senza riparazioni fuori ambito.

## Correzione pannelli — 17 novembre 2026
I pannelli laterali hanno altezza vincolata alla finestra e scorrimento indipendente, anche nei moduli lunghi. Verificati Timesheet, Spese, Assenze e dettaglio in sola lettura a 1024×768 e 1440×900: azioni finali raggiungibili. Impostazioni si apre dal Profilo; Abilitazioni commesse dal menu principale.

Timesheet: testata compatta, matrice a tutta altezza residua e clienti raggruppati/richiudibili. Le attività restano distinte e i totali includono anche i gruppi richiusi. La posizione della matrice viene conservata durante apertura e chiusura del pannello. Verifica con dieci commesse su tre clienti, su 1440×900 e 1024×768.

Correzione interazioni Timesheet: avviso note separato dal numero e limitato alla singola attività; nome della commessa mostrato solo all’inizio dei relativi task. La matrice resta interattiva durante la modifica delle ore. Il cambio cella su un modulo modificato offre salva/continua senza salvare/rimani, rispettando validazione e dati salvati. Verifica dedicata con le celle 2h/3h di Generative Bionics e cambio ripetuto.

Inserimento dalla matrice: una cella vuota apre direttamente una nuova attività con data, cliente, commessa e task della riga, lasciando ore e nota vuote. Le celle compilate mantengono la modifica dell’attività esistente. Restano limite giornaliero, periodi bloccati e protezione del cambio attività. Verificati precompilazione e salvataggio Workshop/Collaudi su 1440×900 e 1024×768.

Assenze approvate nella matrice: righe in sola lettura per ogni richiesta di ferie o permesso, con ore distribuite sui giorni lavorativi del periodo e collegamento alla richiesta originale. I totali usano il conteggio esistente, senza creare registrazioni duplicate. Bozze, richieste in attesa e respinte non alimentano le righe delle assenze approvate. Verificati 19 novembre (8h ferie), 18 novembre (2h permesso), attraversamento quindicina/mese, weekend e righe legacy collegate a un’assenza.

Calendario condiviso nei campi data: pannello AGIC ancorato al campo, griglie per giorni/mese/anno, Oggi, limiti minimi/massimi, scelta da tastiera, chiusura con Escape o clic esterno e ripristino del focus. Le date dei documenti restano in formato ISO. Verificati cambio anno, giorno bisestile, chiaro/scuro, tedesco e testo ingrandito; flussi applicativi48 controlli passati.

Riepiloghi Timesheet: fondo tabella persistente con totale ore, chargeable e unchargeable secondo regola esplicita dell’utente (esterni / AGIC e assenze approvate). Celle vuote e griglia alleggerite; icona ricevuta nelle date con spese e nelle attività con collegamento esplicito. Il dettaglio laterale filtra il singolo giorno, mostra bozze/registrate e consente modifica/ritorno, proteggendo ore non salvate. Moduli e dati restano gestiti dal motore originale.

Aggiornamento: griglia giornaliera ripristinata, celle senza ore vuote; tre righe di riepilogo giornaliero. Ricevute per commessa e giorno, comprese commesse con sole spese e bozze con task incompleto. La classificazione resta quella confermata dall’utente.

## Persone, moduli e chargeability

Le aree operative si aprono nello stesso documento della Home. Le schermate gestionali mostrano l’elenco, i dati della pratica, le azioni consentite e la cronologia. I link precedenti sotto `/people/` riaprono la destinazione nel portale. Il selettore Vista cambia il ruolo dimostrativo nella scheda del browser.

Il grafico della Home e il riepilogo giornaliero usano i dati del Timesheet. Le ore su clienti esterni sono chargeable. Ore AGIC e assenze approvate sono unchargeable. Il calcolo riconosce le vecchie righe del Timesheet già coperte da un’assenza approvata. L’obiettivo dimostrativo è 85%.

I sorgenti dei moduli si trovano in `src/personale/`. Dopo una modifica, eseguire `python3 scripts/build-people.py` per aggiornare JavaScript e CSS in `dist/`. Il modulo usa il router, il menu e l’archivio del Timesheet. Le pratiche e gli allegati vengono conservati nel browser.

Le suite in `tests/` coprono navigazione e dati condivisi, flussi operativi tra ruoli, casi di concorrenza e regressioni di dominio. La mappa in `COPERTURA-FACTORIAL.md` registra flussi disponibili e requisiti ancora aperti.

## Componente originale Kokonut UI

Save Status è installato con React, Motion e Lucide React. Il sorgente originale e la licenza sono in `src/kokonut/vendor/`; provenienza e adattamenti sono descritti in `src/kokonut/README.md`.

Per ricompilare: `npm ci` e `npm run build`. Il risultato rimane un sito statico in `dist/`. La prima applicazione completa del componente è nei punti da discutere degli incontri 1:1 pianificati, con salvataggio reale locale e Ctrl/Cmd+S.

## Dashboard Finance e Facilities
Finance dispone di una home con spese in verifica, carte da emettere, movimenti da riconciliare e pagamenti. Può creare richieste carta assegnate a una persona del catalogo demo; richiedente, titolare e cronologia restano distinti. Il dipendente richiede la carta per sé.
Facilities vede sedi, spazi e prenotazioni future di tutte le persone. La vista spazi usa l’elenco standard di sale e scrivanie con prenotazione. Il controllo dei conflitti resta alla conferma; le prenotazioni altrui sono consultabili da Facilities e non cancellabili come proprie.
Verifica browser: creazione carta per Luca, approvazione, consultazione prenotazione altrui, nessun errore JS o overflow a 390 px.

La vista 3D degli spazi è stata rimossa su richiesta: sono ripristinati elenco e prenotazioni standard.

## Home operative per ruolo
Le home di Direzione, Recruiter, HR, Procurement, IT, Amministratore e Tutor ora mostrano indicatori specifici, pratiche con azioni autorizzate, date operative e registri sintetici. Il piano assunzioni espone FTE approvati e costo annuo previsto. IT include la coda assistenza; i processi distinguono attività disponibili e in attesa di prerequisiti. Le home mantengono le autorizzazioni dei flussi, i record e la persistenza esistenti. Preassunto e Gestore canale conservano le proprie viste dedicate.
Verifica Chrome: sette ruoli, quattro indicatori ciascuno, 99 destinazioni complessive senza accesso limitato, layout 390px senza overflow, nessun errore JavaScript; controllo visivo desktop e mobile. Le date del catalogo posizioni sono escluse dall’agenda operativa.

## Registro Da fare e decisioni
Le attività disponibili sono presentate in una tabella con pratica, ambito, persona/riferimento, stato, data operativa, importo e passaggio disponibile. Un unico campo di ricerca compatto trova pratiche, persone e riferimenti. I filtri per colonna sono rimossi. Scelta delle colonne e ordinamento data conservano il contesto tornando dal dettaglio. Il titolo e il pulsante Apri portano alla pratica esistente, mantenendo permessi e conferme delle azioni. Verifica Chrome su nove ruoli: ricerca, ambito, colonne, ordinamento, apertura/ritorno, nessun errore JS né overflow della pagina a 390px. La tabella scorre orizzontalmente sui dispositivi stretti.


## Apertura uniforme dei dettagli
I registri operativi con pratiche apribili usano un pannello destro condiviso, con tabella visibile, riga selezionata e chiusura tramite pulsante o Escape. La riga intera è cliccabile anche se contiene due link equivalenti alla stessa pratica; le azioni indipendenti mantengono i propri controlli. Invio apre la riga da tastiera. Il dettaglio conserva i flussi e i controlli di autorizzazione esistenti. Da fare mantiene la propria tabella quando apre una pratica di un altro modulo. Su schermi stretti il pannello usa la larghezza disponibile.
Verifica Chrome: apertura e chiusura da Da fare in dieci ruoli, tabella e selezione mantenute, richieste d’acquisto del dipendente apribili con Invio, nessun overflow a 390px e nessun errore JavaScript.

## Pipeline trascinabile
Le card di opportunità e candidature usano angoli da 16px, contesto, titolo e riepilogo leggibile. Il trascinamento evidenzia soltanto le destinazioni autorizzate dalle transizioni esistenti: lo spostamento salva stato e cronologia tramite lo stesso motore delle azioni. Se sono richiesti importo, validità, motivazione o altri dati, si apre il modulo e lo stato cambia solo dopo conferma; annullare conserva lo stato iniziale. Il menu Sposta offre le stesse destinazioni per tastiera e touch. Direzione conserva la sola lettura delle opportunità.
Verifica Chrome: trascinamento reale Nuova → Qualificata e Qualificata → Proposta, annullamento senza modifiche, dati del preventivo, persistenza dopo ricarica, menu Sposta verso Vinta, cronologia senza duplicati, permessi Direzione, layout a 390px senza overflow della pagina e nessun errore JavaScript.

## Coerenza del layout
Il rapporto [AUDIT-LAYOUT.md](AUDIT-LAYOUT.md) raccoglie inventario per ruolo, campi, misure prima/dopo, correzioni e limiti. Le regole comuni sono in `src/personale/layout-system.css`; `scripts/build-people.py` genera il foglio condiviso anche per i registri nativi.

## Semplificazione dei registri — 3 dicembre 2026
Rimossi i contatori accessori degli elenchi (totali in testata, intervalli di risultati e conteggi delle colonne pipeline/report), i comandi Precedenti/Successive e la paginazione di Da fare per tutti i ruoli. Ogni elenco espone tutti i risultati disponibili e conserva ricerca, ordinamento e apertura del dettaglio. Gli indicatori operativi delle dashboard e i progressi dei processi rimangono dati di lavoro.

Il registro Da fare distingue ora tre viste compatte: Da fare (passaggio disponibile al ruolo), In attesa (pratica aperta ma senza passaggio disponibile al ruolo) e Pubblicate e concluse (risultato pubblicato o stato finale). Pubblicare una pratica la rimuove dalla coda operativa anche se rimane possibile archiviarla o ritirarla dal dettaglio. Ricerca e ordinamento operano nella vista scelta; il dettaglio resta accessibile in ogni stato.

## Home Finance: primo grafico
La home Finance mostra la distribuzione dei giustificativi per stato con barre orizzontali e valori espliciti. I dati provengono dalle pratiche `revisioni-spese` visibili a Finance e si aggiornano dopo le decisioni salvate. Ogni riga apre il registro delle revisioni. Le barre non simulano uno storico: con i dati demo iniziali una sola pratica è in verifica.

## Home Project Manager: vendite
La home Project Manager mostra in due card separate il valore previsto delle opportunità aperte per mese di registrazione e la distribuzione delle opportunità per fase della pipeline in un grafico ad anello. I contatori delle opportunità e il totale previsto sono stati rimossi dalla testata per evitare di ripetere i due grafici; restano le righe operative con accesso alle singole pratiche. Sono aggregazioni dei record `vendite` correnti, non vendite incassate né tassi di conversione. Le barre aprono la pipeline; categorie merceologiche non sono rappresentate perché il flusso non dispone di quel campo. Verifica Chrome: dati demo di novembre e dicembre, cinque fasi, navigazione e layout a 390px senza overflow.
