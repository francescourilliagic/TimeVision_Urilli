# Verifica del portale locale

Entrambe le suite end-to-end sono passate in Chrome. La suite TimeVision ha superato 17 controlli, tra cui inserimento di ore intere, limite giornaliero, note obbligatorie all’invio, periodi bloccati, salvataggio delle bozze e approvazione della quindicina dal portale.

La suite del portale ha verificato la variazione delle ore dopo un inserimento, le esclusioni dal calcolo, la classificazione delle registrazioni preesistenti, l’assenza di una percentuale con denominatore zero, il dettaglio per commessa, la directory, la presa visione, l’onboarding collegato, la formazione, le misure obiettivo, gli incontri 1:1, la gestione del ticket, le decisioni su assenze e commesse, il registro presenze e i conflitti di prenotazione. Nessun errore JavaScript rilevato nelle due suite.

Verifica del layout a 1440, 768, 390 e 320 px. Home, report e pagine principali senza scroll orizzontale della pagina. Le tabelle larghe scorrono all’interno del proprio pannello. Verifica visiva di Home desktop, tablet e mobile e del tema scuro. L’ispettore ha segnalato le etichette compatte e le altezze diverse dei pannelli accostati nella Home.

Le verifiche coprono il portale locale con dati di test. I casi UAT della specifica completa e le integrazioni aziendali restano da eseguire.

## Estensione Factorial V2

Tre suite Chrome passate con apertura diretta da file. La suite Factorial ha aperto tutte le 48 aree dai contesti previsti. Ha inoltre verificato segregazione dei percorsi su URL diretti, avanzamento preboarding, ricezione parziale, passaggio Recruiting → ingresso, variazioni assenza sul Timesheet, blocco di chiusura offboarding dopo errore servizi, flusso di tesoreria simulato, incentivo di esempio da 2.040,00 €, soglia eNPS, accesso a report e procedure, import idempotente, prerequisiti workflow, finalizzazione salariale, migrazione con storico e promemoria omesso dopo l’invio della quindicina.

Catalogo e pagine rappresentative verificati a 1440, 768, 390 e 320 px. L’ispettore automatico della Home ha riportato zero errori di layout e due avvisi sulle etichette compatte e sulle altezze dei pannelli accostati.

I test coprono scenari selezionati della V2. Nella mappa di copertura sono indicati i requisiti ancora aperti e le verifiche sui sistemi aziendali.

## Integrazione nel progetto web del 17 novembre

Verifica in Chrome sul progetto originale servito da un server di test su loopback. Dal menu TimeVision si apre il catalogo Persone e moduli. Timesheet e catalogo leggono lo stesso archivio. Un’assenza approvata in Persone compare nella matrice originale come ore unchargeable. Il report apre il giorno pertinente nella matrice. Il passaggio al catalogo protegge le ore non salvate e permette di restare nell’attività oppure proseguire dopo aver scartato. Passano anche le verifiche originali del riepilogo giornaliero in tema chiaro e scuro.
