# Demo AGIC · dicembre 2026

Dati fittizi per presentazione e verifica funzionale. La persona della sessione rimane Francesco Urilli; colleghi e candidati sono inventati. Clienti, codici cliente, commesse e task riutilizzano il catalogo TimeVision esistente.

## Organizzazione

30 profili nelle sedi di Milano, Roma e Bologna. Service line Business Central, CRM, Power BI e Low Code; livelli Junior, Experienced Analyst, Consultant, Team Leader, Manager, Partner e Senior Partner. Direzione con CEO, CTO e CFO; funzioni People, IT, Finance, Procurement e Facilities. Il catalogo precedente resta nello storico.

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
