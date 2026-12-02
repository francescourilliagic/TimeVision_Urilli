# Audit e riallineamento del layout TimeVision

Data: 2 dicembre 2026. Superficie: Operate. Base: sorgente completa del sito, successiva alla versione 49.

## Esito

La base comune ora governa tabelle ordinarie, campi, testate dei registri, pulsanti e pannelli di dettaglio. Le responsabilità e le autorizzazioni dei ruoli restano quelle dei flussi. Timesheet, organigramma e pipeline conservano la struttura richiesta dai rispettivi compiti, ma condividono tipografia, superfici e regole di interazione del portale.

## Copertura verificata

- 14 ruoli e 318 combinazioni ruolo/percorso accessibile, comprese le pagine comuni ripetute nei vari contesti. Non sono 318 pagine funzionali distinte.
- 636 render per passaggio: 1440×1000 e 390×844, prima e dopo le correzioni.
- 70 moduli di creazione aperti e chiusi senza invio: 312 campi renderizzati.
- 84 azioni disponibili nei dati correnti aperte e annullate: altri 43 campi renderizzati; molte azioni hanno la sola conferma.
- 249 coppie modulo/campo nello schema dei workflow; 717 occorrenze considerando i ruoli autorizzati. Tipi, obbligatorietà, minimi, massimi e numero di opzioni sono nel CSV.
- 42 stati aggiuntivi: tablet 1024px, tema scuro e scala del testo 1,25 per ciascun ruolo.
- 20 combinazioni di accettazione su 390, 1024, 1440 e 1600px per registri rappresentativi.

| Ruolo | Percorsi | Moduli di creazione aperti | Moduli di azione aperti |
|---|---:|---:|---:|
| Dipendente | 56 | 13 | 4 |
| Responsabile | 40 | 10 | 14 |
| Preassunto | 4 | 0 | 0 |
| Tutor | 14 | 1 | 1 |
| Project manager | 16 | 3 | 5 |
| Recruiter | 17 | 2 | 3 |
| HR | 47 | 21 | 28 |
| Finance | 25 | 6 | 11 |
| Procurement | 13 | 1 | 2 |
| IT | 22 | 4 | 6 |
| Facilities | 15 | 1 | 0 |
| Direzione | 23 | 1 | 2 |
| Amministratore | 23 | 7 | 8 |
| Gestore canale | 3 | 0 | 0 |

## Problemi rilevati e correzioni

### P2 — Apertura righe differente tra registri

Prima: Da fare aveva un pulsante testuale Apri in ogni riga; i registri nativi avevano una freccia; alcuni registri HR solo un nome collegato. Ora: ogni tabella composta da record con una destinazione univoca dispone di una sola freccia finale con nome accessibile, dell’apertura sull’intera riga e del supporto a Invio. Il titolo resta un collegamento. I riepiloghi numerici senza una pratica specifica non ricevono frecce artificiali. Le righe con azioni indipendenti mantengono i propri controlli.

Componenti: dist/record-rows.js, Da fare e decisioni, registri dei workflow, directory e tabelle native.

### P2 — Densità e allineamenti non condivisi

Misure iniziali: richieste d’acquisto con celle da 12px; Spese da 14×16px; Da fare da 16×18px. Ora: celle ordinarie da 14×16px, intestazioni da 12×16px, altezza minima della riga 64px; le righe con testo su più linee possono crescere. È intenzionale: non vengono tagliati nomi, riferimenti o azioni per forzare un’altezza identica.

Importi, prezzi, quantità e FTE riconosciuti sono allineati a destra, con cifre tabulari. I titoli delle colonne e i relativi valori condividono lo stesso asse. La matrice del Timesheet mantiene la sua geometria giornaliera.

### P2 — Campi e ricerche di dimensioni differenti

Prima: controlli visibili tra 38 e 46px, angoli da 8 o 10px e caratteri da 14 o 16px senza una regola comune. Ora: base 44px, angoli 10px, testo 14px su desktop e 16px su mobile per i campi; scala testo rispettata. Etichetta/campo: 8px; gruppi di campi: 16px. Textarea, checkbox, caricamento file e altre tipologie speciali non vengono forzati ad avere la stessa altezza dei campi monoriga.

Ricerca e comandi dei registri sono raccolti in una testata compatta. La ricerca di Da fare resta l’unico criterio testuale di selezione di quella tabella: nessun filtro di colonna è stato reintrodotto. Nei moduli che già possiedono il filtro Stato il controllo resta disponibile e usa la stessa geometria dei selettori.

Nel form Finance il Titolare carta è indicato come obbligatorio anche nell’HTML, coerentemente con la validazione già presente al salvataggio. La richiesta del dipendente resta intestata a sé stesso.

### P2 — Pannelli laterali e contenitori incoerenti

Il dettaglio operativo usava 560px e un offset fisso di 64px anche quando la testata mobile era alta 56px. Ora usa le variabili del pannello nativo e della barra del workspace. Padding 24px su desktop, 16px orizzontali su mobile; niente pannelli con bordo annidati dentro l’inspector. Chiusura, focus, ricerca e ritorno al contesto restano funzionanti.

### P3 — Spaziatura e gerarchia dei titoli

Scala comune: 28px per il titolo pagina desktop, 24px mobile, 18px per il titolo sezione; ingrandimento rispettato. Intervallo principale tra gruppi 20px, ridotto a 16px su mobile; pannelli con padding 24×20px desktop e 16px mobile. Le intestazioni e le azioni di registro si dispongono sulla stessa fascia e vanno a capo quando lo spazio lo richiede.

## Componenti preservati e casi particolari

- Timesheet: matrice, giorni, raggruppamenti, celle e totali persistenti.
- Pipeline: card da 16px, trascinamento e menu Sposta; una card non viene trattata come una riga di tabella.
- Organigramma e alberi: corsie, gerarchia e perimetri delle unità.
- Preassunto e Gestore canale: viste dedicate, senza registri o comandi non autorizzati.
- Report e riepiloghi: tabelle aggregate restano leggibili senza suggerire che ogni numero sia una pratica apribile.
- I dati demo, gli stati e la matrice di autorizzazione non sono stati migrati o azzerati.

## Evidenze e controlli

- Audit dei due passaggi: nessun errore JavaScript e nessun overflow orizzontale della pagina nei 636 render di ciascun passaggio. Le tabelle ampie e la pipeline possono scorrere internamente.
- Nessuna etichetta mancante nei 312 campi di creazione e nei 43 campi di azione ispezionati.
- Contrasto del token testo secondario sulla superficie: circa 5,99:1 in chiaro e 9,54:1 in scuro. È una misura del token, non una certificazione del contrasto di ogni pixel.
- business-units.cjs: quattro perimetri, visibilità e azioni, HR trasversale e layout 390–1600px superati.
- finance-spaces.cjs: sostituzione ricevuta, correzione, esclusione carta dal rimborso, prenotazioni simultanee superati. Il test è aggiornato per contare le prenotazioni della propria data, oltre alle due fixture demo già esistenti.
- Dettagli laterali: apertura da dieci ruoli, selezione, mantenimento tabella, Invio, Escape e mobile superati.
- Pipeline: trascinamento reale, annullamento, modulo preventivo, persistenza, cronologia e sola lettura Direzione superati.
- Controlli sintattici JavaScript e git diff --check superati.

## Limiti dell’analisi

Il detector Impeccable non ha potuto avviarsi: il motore 0.1.17 non è installato e la cache standard non è scrivibile nell’ambiente. Non sono riportati risultati del detector né un punteggio WCAG inventato. L’analisi usa codice, misure DOM e screenshot in Chrome.

I campi dei workflow sono inventariati anche quando una transizione non è raggiungibile nei dati correnti. Sono stati aperti i moduli effettivamente disponibili, senza generare tutte le combinazioni possibili degli stati e senza confermare le azioni durante l’audit. I campi speciali fuori dallo schema dei workflow sono coperti dalle viste e dai componenti comuni; non sono descritti nel CSV dello schema. Questo lavoro non certifica integrazioni aziendali, accessibilità completa o resa su dispositivi fisici e browser diversi da Chrome.

## File per riprendere il lavoro

- [Inventario campo per ruolo e modulo](docs/layout-audit/fields.csv)
- [Misure prima](docs/layout-audit/baseline.json)
- [Misure dopo e moduli ispezionati](docs/layout-audit/final.json)
- [Verifiche di accettazione mirate](docs/layout-audit/acceptance.json)
- [Script riproducibile](scripts/audit-layout.cjs)
- [Regole comuni](src/personale/layout-system.css)
- Screenshot baseline-* e final-* in docs/layout-audit/.
