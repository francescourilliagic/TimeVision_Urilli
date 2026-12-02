# Demo AGIC · dicembre 2026

Dati fittizi per presentazione e verifica funzionale. La persona della sessione rimane Francesco Urilli; colleghi e candidati sono inventati. Clienti, codici cliente, commesse e task riutilizzano il catalogo TimeVision esistente.

## Organizzazione

33 profili nelle sedi di Milano, Roma e Bologna. Service line Business Central, CRM, Power BI e Low Code; livelli Junior, Experienced Analyst, Consultant, Team Leader, Manager, Partner e Senior Partner. Direzione con CEO, CTO e CFO; funzioni People, IT, Finance, Procurement e Facilities. Il catalogo precedente resta nello storico.

## Percorsi da presentare

- Dipendente: ore chargeable e formazione interna del 1–2 dicembre, spese registrate e in bozza, ferie approvate, permesso da approvare, variazione ferie, feedback ricevuto, incontri 1:1, obiettivi Finance e Operations, formazione e firma simulata del verbale dotazioni.
- Responsabile: turni e cambio turno, rettifica presenze, valutazione 2026 in attesa di giudizio, obiettivi di team, proposta di promozione, evidenze di competenza e delega di fine anno.
- Project Manager: sei assegnazioni su commesse esistenti, formazione e competenze delle persone assegnate, opportunità commerciale, sondaggi e aggregati dimostrativi.
- HR e Recruiter: piano di tre inserimenti, candidature in screening/colloqui/offerta collegate all'organico, preboarding, catalogo professionale, matrice competenze, cicli di valutazione e sondaggi.
- Tutor e Preassunto: percorso iniziale con attività completate e attività da verificare; nuovi ingressi con tutor delle rispettive service line.
- IT e Facilities: notebook assegnato, inventario disponibile, accesso BC attivo in demo, ticket aperto/risolto, dodici licenze Power BI con quattro assegnazioni, sale e scrivanie nelle tre sedi.
- Finance, Procurement e Direzione: ordine notebook con consegna parziale, pagamento da autorizzare, variabili paghe, incentivo, costi pianificati e consuntivi delle quattro service line, report di dicembre e revisione spese.
- Amministratore: modello ed esecuzione workflow, configurazione piattaforma, verifica permessi, anteprima import, campo personalizzato con valori e bozza di migrazione.
- Canale riservato: conserva lo scenario fittizio e il perimetro separato già presenti.

## Formazione

Preparazione MB-800, MB-820, PL-300 e PL-400, laboratorio Dynamics 365 CRM e sicurezza digitale. Il completamento nel portale produce attestati interni dimostrativi: non certificazioni rilasciate da Microsoft.

Riferimento ufficiale per i percorsi Microsoft: https://learn.microsoft.com/en-us/credentials/certifications/practice-assessments-for-microsoft-certifications

## Salvataggio e verifiche

Il dataset usa ID stabili e una migrazione additiva per browser. Ricaricare la pagina non duplica i record. Le modifiche salvate ai record esistenti vengono conservate. Una posizione del vecchio catalogo viene archiviata soltanto se corrisponde ancora al campione iniziale non modificato.

Dati e azioni restano locali al browser, come nel portale esistente. Accessi, firme, paghe e pagamenti dimostrativi non eseguono operazioni nei sistemi aziendali.

`tests/demo-data.cjs` controlla campi obbligatori, navigazione per tutti i ruoli, dettagli, assenza di errori JavaScript, idempotenza, conservazione delle modifiche e dieci transizioni operative sui nuovi dati.

## Storico Timesheet marzo–dicembre 2026

Da marzo a novembre ogni giorno lavorativo è coperto da 8 ore, includendo le assenze già approvate. Le 18 quindicine storiche sono elaborate; dicembre resta aperto con i giorni compilati fino al 2 dicembre. Ogni attività ha un'annotazione e ogni mese contiene due o tre note spese dimostrative.

La chargeability mensile varia da circa 83% a 92%, con una media annua di circa 87,28%. Il consuntivo esclude i giorni futuri, comprese le ferie già approvate per fine dicembre. Le registrazioni generate e ancora intatte possono essere riclassificate tra ore cliente e ore interne; le attività inserite o modificate dall'utente conservano ore, cliente e note già compilate.

Verifiche dedicate: `tests/timesheet-history.cjs` controlla copertura giornaliera, percentuali, annotazioni, spese, persistenza e ripristino; `tests/timesheet-history-ui.cjs` verifica i totali delle 18 quindicine e il grafico in Chrome.


## Perimetri dei responsabili e gerarchie

La vista Responsabile esplicita la business unit della sessione demo: Business Central, CRM, Power BI o Low Code. Il perimetro comprende i collaboratori diretti e i team sotto i team leader della stessa unità. Liste, dettagli, selettori e azioni operative condividono la stessa regola; HR conserva la consultazione trasversale.

Le richieste di formazione indicano il collaboratore e possono essere proposte dal responsabile per il proprio team. Obiettivi, valutazioni, competenze, attestati e report del responsabile seguono la business unit selezionata. I record demo precedenti ricevono il riferimento al collaboratore e alla business unit mediante una migrazione versionata.

Organigramma e struttura professionale presentano corsie apribili per business unit: blu Business Central, verde CRM, ambra Power BI e viola Low Code. Le etichette riportano sempre anche il nome dell'unità. La gerarchia professionale scende da Senior Partner a Partner, Manager, Team Leader, Consultant, Experienced Analyst e Junior. Le persone dell'organigramma aprono la gerarchia dei riporti effettivi. Le funzioni aziendali condivise restano distinte dalle unità operative.

`tests/business-units.cjs` verifica i quattro perimetri, le richieste di formazione, il blocco di dettagli e azioni fuori perimetro, la vista HR, la gerarchia, apertura/chiusura delle corsie, contrasto nel tema scuro e layout da 390 a 1600 pixel.

## Interazioni web

Dettagli laterali, indicatore delle schede, menu, calendari, dialoghi e rami degli alberi hanno transizioni brevi coerenti con il layout TimeVision. L'indicatore in testata distingue modifiche da salvare, salvataggi riusciti ed errori di scrittura. Il comportamento non introduce un salvataggio automatico dove il modulo richiede conferma.

`tests/web-motion.cjs` verifica navigazione, pannelli, schede, calendario, rami, salvataggio effettivo, conservazione dei dati dopo un errore, assenza di cicli di animazione e movimento ridotto del sistema e dell'applicazione.

## Primo componente originale Kokonut UI

Save Status sostituisce l'indicatore personalizzato e compare come editor completo nei punti da discutere degli incontri 1:1 aperti della vista dipendente. Sono usati il sorgente ufficiale, React, Motion e Lucide; il file originale resta conservato con impronta SHA-256 e licenza. Le note si salvano realmente nel browser dopo la pausa di digitazione o con Ctrl/Cmd+S. Il cambio pagina conserva il testo; errori e riprova sono collegati all'esito effettivo della scrittura. Non sono simulate connessioni o sincronizzazioni aziendali.
