# Home per ruolo: analisi dei widget

3 dicembre 2026. Questa è una proposta di prodotto basata sulle home, sui flussi e sulle fixture presenti nel sito. I dati sono locali al browser e dimostrativi; un grafico non deve suggerire uno storico o un consuntivo che non esiste.

## Decisione di design

Ogni home deve rispondere, in quest'ordine, a tre domande: **che cosa richiede un'azione**, **che cosa sta cambiando o è sbilanciato**, **dove apro la pratica**. Usare al massimo due visualizzazioni nella prima schermata. Un valore già espresso dal grafico non ricompare in una card numerica: la home Project Manager ha appena corretto questa duplicazione. Le righe operative sono distinte dai grafici perché portano alla singola pratica.

Le visualizzazioni non sono tutte istogrammi. Usare barre per confronti fra nomi o periodi, anello per composizione con poche parti, timeline per scadenze, progressione per un processo, calendario compatto per occupazione/spazi. Un funnel è corretto solo se indica la consistenza corrente delle fasi; per tassi di conversione servono eventi di attraversamento completi e una coorte definita.

## Proposta per ogni ruolo

| Ruolo | Widget prioritario | Secondo widget o area operativa | Fonte attuale e limite |
| --- | --- | --- | --- |
| Dipendente | Quindicina: ore registrate, da completare e chargeability; selezione giorno apre il Timesheet preciso | Agenda personale con assenze, firme, spese da integrare e prossimo incontro | Motore TimeVision, report e pratiche personali. La home nativa ha già andamento annuale: riusarlo, senza un secondo grafico di ore. |
| Responsabile | Copertura del team nei prossimi 14/30 giorni come calendario o timeline, con assenze e turni | Decisioni ordinate per scadenza; la riga apre approvazione o pratica | `calendario-team`, turni e richieste. Limitare al perimetro di business unit; non mostrare una percentuale di capacità senza disponibilità contrattuale affidabile. |
| Project Manager | Valore previsto per mese e composizione della pipeline in **due card distinte**, già presenti | Pratiche da far avanzare, assegnazioni in scadenza e opportunità apribili singolarmente | `vendite`, `assegnazioni`. Oggi due opportunità demo: i grafici sono una fotografia, non una serie di vendite realizzate. Eliminare altri contatori che li ripetono. |
| Recruiter | Pipeline candidati per fase, con anello o funnel di consistenza corrente | Posizioni approvate senza candidatura e prossimi colloqui/offerte | `recruiting`, `organico`. Niente conversion rate o tempo medio di selezione finché non c'è uno storico affidabile per candidatura. |
| HR | Percorsi di ingresso/uscita per stato, in barre impilate o progressione | Scadenze firme, valutazioni e richieste formazione, ordinate per data | `ingressi`, `uscite`, `firme`, `performance`, `richieste-formazione`. Mostrare solo dati aggregati autorizzati; evitare grafici con informazioni personali o riservate. |
| Finance | Pratiche economiche per stato e prossimo carico monetario, con importi distinti per tipo | Azioni rapide: verifica giustificativo, crea/assegna carta, riconcilia, prepara pagamento | `revisioni-spese`, `carte`, `transazioni`, `tesoreria`, `costi`. La prima card dei giustificativi oggi ha una sola pratica: con campioni così piccoli è preferibile una lista compatta o un grafico che occupi meno spazio. Non sommare limiti carta, spese e pagamenti come se fossero lo stesso valore. |
| Procurement | Avanzamento richieste → ordine → ricezione, con barre per stato | Consegne parziali, scadenze e prossima azione sulla singola richiesta | `acquisti` e ricevute. Il grafico deve usare lo stato corrente, non percentuali di conversione. |
| IT | Ticket per stato/categoria e anzianità delle richieste aperte | Accessi da eseguire, beni in restituzione, licenze in scadenza | Ticket locali, `applicazioni`, `inventario`, `software`. Per SLA e tempi medi servono timestamp coerenti su tutti i ticket; oggi meglio evidenziare i casi aperti e le date note. |
| Facilities | Prenotazioni prossime per sede/spazio in calendario compatto | Stato dei servizi e uffici: spazi disponibili, segnalazioni e prenotazioni sovrapposte | `portalSpaces`, prenotazioni e turni. La vista è di supervisione, non di sola prenotazione. Non mostrare “occupazione %” senza capacità e intervalli completi; nessuna vista 3D. |
| Direzione | Piano assunzioni: FTE e costo previsto per scenario, confrontati con lo stato di approvazione | Decisioni imminenti su organico, pagamenti, revisioni e costi; portafoglio opportunità solo in lettura | `organico`, `costi`, `tesoreria`, `revisioni`, `vendite`. Distinguere pianificato, consuntivo demo e valore commerciale previsto. Nessuna somma “ricavi” di opportunità non vinte. |
| Amministratore | Stato operativo di workflow, permessi e configurazioni, come matrice per stato | Audit recente ed errori/escalation da aprire | `workflow`, `permessi`, `configurabili`, `audit`, `escalation`. Evitare grafici di uptime o salute integrazioni: non esiste telemetria reale. |
| Tutor | Progressione dei percorsi assegnati, con prossima tappa e data | Elenco dei nuovi ingressi da accompagnare | `ingressi`, `esecuzioni`. Pochi percorsi: progress card e timeline sono più utili di una torta. |
| Preassunto | Checklist personale del primo giorno, con avanzamento e prossima azione | Informazioni pratiche e documenti dell'ingresso | `preboarding`, `ingressi`. Nessun grafico aggregato: la home riguarda una sola persona. |
| Gestore canale | Pratiche riservate per stato e urgenza in elenco protetto | Accesso diretto alla pratica assegnata | `canale`. Evitare grafici aggregati che possano rivelare volume o contenuti sensibili; mantenere il perimetro autorizzato. |

## Interazione comune

1. Ogni card indica titolo, periodo, unità di misura e provenienza demo. Un grafico senza dati mostra uno stato vuoto utile, non una figura fittizia.
2. Clic su segmento/voce apre il registro **già focalizzato sullo stato o periodo scelto**; clic su riga apre direttamente il dettaglio destro. Oggi alcuni grafici aprono soltanto il modulo: il passaggio di stato/periodo nella URL o nello stato del registro è un lavoro da implementare.
3. Tooltip e hover aggiungono spiegazioni, ma etichette e valori essenziali restano sempre visibili. Tastiera, focus, tema scuro, testo ingrandito e mobile devono dare le stesse informazioni. Per ogni grafico serve un equivalente testuale/tabellare accessibile.
4. I widget si aggiornano dal medesimo store e dalle transizioni esistenti, dopo un salvataggio riuscito. Nessuna copia statica dei numeri demo nel markup.
5. Se ci sono meno di 3 record significativi, preferire una mini lista o una visualizzazione più piccola. Un grafico enorme di una sola barra non aiuta a decidere.

## Ordine di lavoro proposto

1. **Rifinire le due home pilota**: Finance (ridurre il grafico se il campione resta uno; scegliere carico e importi senza mescolare unità) e Project Manager (mantenere due card distinte e nessun KPI duplicato). Aggiungere il drilldown preciso dalle visualizzazioni.
2. **Ruoli con dati e decisioni pronti**: Responsabile, Direzione, Recruiter, Procurement. Per ciascuno un widget di lettura e una lista prioritaria, senza rifare il layout da zero.
3. **Ruoli operativi di servizio**: HR, IT, Facilities, Tutor. Verificare perimetro, capacità e date prima di calcolare percentuali.
4. **Home personali e riservate**: Dipendente, Preassunto, Gestore canale. Usare progressione e pratiche, evitando grafici aggregati inutili o sensibili.

## Verifiche per ogni implementazione

- Numeri riconciliati con i record visibili al ruolo, inclusi stati vuoti e mutazioni salvate.
- Nessuna duplicazione del medesimo indicatore in KPI, grafico e testo.
- Destinazione corretta per segmento, riga e azione; autorizzazioni preservate.
- 390, 1024 e 1440 px; tema chiaro/scuro, tastiera, focus e testo ingrandito.
- Nessun grafico di trend, conversione o utilizzo senza dati sufficienti a sostenerlo.
