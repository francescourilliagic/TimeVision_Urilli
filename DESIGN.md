---
name: TimeVision Web
description: Workspace desktop TimeVision nell’identità AGIC approvata.
colors:
  page: "#fafafa"
  surface: "#ffffff"
  secondary: "#f5f5f7"
  text: "#25252b"
  muted: "#686872"
  line: "#e7e7ec"
  accent: "#d90070"
  accent-soft: "#fff3f8"
  trend-orange: "#f65b2a"
  trend-coral: "#f23e46"
  trend-magenta: "#e5007d"
  action-orange: "#c74318"
  action-coral: "#cc303d"
  action-magenta: "#bd0067"
typography:
  headline:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "30px"
    fontWeight: 650
    lineHeight: 1.15
    letterSpacing: "-0.8px"
  title:
    fontSize: "19px"
    fontWeight: 650
    lineHeight: 1.4
rounded:
  dialog: "16px"
  panel: "14px"
  table: "12px"
  action: "9px"
---

# Design System: TimeVision Web

## Overview

TimeVision conserva il mondo visivo AGIC dell’app iPhone: superfici neutre, tipografia di sistema e gradiente arancio–corallo–magenta. Il desktop usa lo spazio orizzontale per confrontare dati, mantenere il contesto e modificare un documento. La direzione della superficie è descritta in `DESKTOP-BRIEF.md`.

## Colors

Il frontmatter riporta la palette chiara. Il gradiente originale accompagna grafico e progressione continua; il gradiente azione più scuro sostiene il testo bianco dei pulsanti primari. Il magenta identifica selezione e valori di addebitabilità. Gli avvisi di annotazione mancante usano ambra, testo e indicatori espliciti.

Il tema scuro usa pagina `#171719`, superficie `#202023`, superficie secondaria `#2b2b30`, testo `#f4f4f6`, testo secondario `#b2b2bc`, divisori `#37373e`, accento `#ff73b6` e fondo accento `#302129`. Il logo conserva il supporto bianco in entrambi i temi.

## Typography

Usare il carattere nativo di sistema. Il saluto resta su due righe; i titoli delle pagine sono compatti (28px), quelli degli inspector più piccoli (20px). Tabelle e controlli usano principalmente 12–14px; i numeri allineati adottano cifre tabulari. Le dimensioni del desktop rispettano la scala testo configurabile. Applicare le convenzioni della lingua selezionata a date e numeri.

## Layout

Il workspace usa una barra laterale su desktop e un menu apribile sotto i 1024 pixel. Le stesse destinazioni, i dati e il pannello di dettaglio sono disponibili su finestre strette.

La barra laterale resta fissa (216px), con testata superiore (64px) e contenuto scorrevole senza limite globale di larghezza. Il padding orizzontale ordinario è 32px. Tra 1024 e 1199px la barra misura 190px e il padding 24px; da 1600px misurano rispettivamente 232px e 40px.

La Home occupa due righe: quindicina con elementi da completare, poi andamento annuale con riepilogo commesse/clienti. Le colonne laterali misurano 300px, si riducono a 230px sulle finestre desktop minime e arrivano a 350px da 1600px. Da 1300px i valori annuali si dispongono accanto al grafico; sotto restano sopra. Le Impostazioni mantengono due colonne anche a 1024px.

Spese, Assenze e Abilitazioni commesse usano tabelle con intestazioni persistenti, importi allineati e scorrimento interno quando necessario. Il Timesheet apre la matrice della quindicina, con cliente/commessa/attività a sinistra e giorni in colonne; la prima colonna rimane visibile durante lo scorrimento orizzontale. I clienti compaiono una sola volta come gruppi richiudibili; le righe mostrano commessa e task. La matrice occupa lo spazio residuo della finestra, con date e totali fissi. Una cella compilata apre direttamente la relativa attività a destra; una cella vuota apre il giorno nel pannello laterale. L’editor o il dettaglio documento occupa un inspector destro da 420px, ridotto a 390px tra 1024 e 1199px e ampliato a 460px da 1600px. Il contesto resta visibile e inerte finché il documento è aperto.

## Elevation & Depth

Strati neutri e divisori sottili distinguono le superfici. I pannelli a riposo non hanno ombre decorative. I selettori ancorati usano un’ombra di posizionamento (`0 12px 32px #00000024`); i dialoghi di conferma oscurano lo sfondo. Nessun effetto vetro nel workspace desktop. Rispettare la preferenza di movimento ridotto.

## Shapes

Pannelli principali con angoli morbidi, tabelle e gruppi leggermente più compatti, controlli arrotondati secondo i token. L’inspector è un pannello rettangolare separato da una linea verticale. Avatar e piccoli indicatori sono circolari. La progressione usa una sola traccia continua.

## Components

- **Navigazione:** barra laterale con destinazioni operative, stato selezionato magenta e Profilo aperto dal nome dell’account in basso. Nessuna voce Profilo nel menu principale.
- **Quindicina:** riepilogo corrente in Home e controllo del periodo selezionato nel Timesheet. Calendario e lista distinguono ore mancanti da annotazioni mancanti; ogni avviso apre l’attività corretta. L’invio resta bloccato finché i requisiti non sono soddisfatti.
- **Andamento:** valore annuale, obiettivo e linea mensile. I mesi senza dati restano vuoti e interrompono la linea. Cambio anno e selezione mese aggiornano il relativo contesto; sono disponibili controlli da tastiera.
- **Tabelle e inspector:** righe compatte con etichette persistenti, stati testuali e azioni esplicite. Elenco, periodo, scorrimento e focus vengono ripristinati al ritorno; le bozze mantengono la protezione delle modifiche. I documenti inviati o bloccati restano in sola lettura.
- **Campi e selettori:** etichette visibili, ricerca e scelta singola o multipla secondo il campo. I selettori sono ancorati al trigger, si adattano allo spazio sopra o sotto e mantengono ricerca, Escape, navigazione da tastiera e ripristino del focus.
- **Accessibilità:** focus visibile, controlli con nome accessibile, collegamento per saltare la navigazione e attenzione al focus iniziale dei dettagli. Verificare anche testo ingrandito, lingue e temi.

## Do's and Don'ts

- Do mantenere logo AGIC, saluto su due righe, progressione continua, linea mensile e stati vuoti espliciti.
- Do mantenere il gradiente azione scuro per i pulsanti con testo bianco.
- Do conservare il contesto dell’elenco, l’indipendenza dei periodi e la protezione delle bozze.
- Don't introdurre punteggi, serie, premi o altre forme di gamification.
- Il Profilo si apre dall’account in fondo alla navigazione.
- Don't presentare dati e invii locali come integrazione aziendale reale.

## Calendari dei campi data
I campi data condividono un popover da 336 px, contenuto nella finestra e ancorato al controllo. Giorni su sette colonne con sei settimane, selezione AGIC arancio/magenta e contorno per Oggi. Il titolo apre scelta mese e anno; i limiti del campo rendono indisponibili i giorni esclusi. La chiusura conserva i dati e ripristina il focus. Aspetto e lingua seguono le preferenze del sito.

## Lettura del Timesheet
La matrice privilegia le ore presenti: celle vuote senza trattini, simbolo aggiunta al passaggio/focus, separatori verticali ridotti, bordi orizzontali leggeri e intestazioni dei clienti. Le date riservano uno spazio uniforme all’indicatore delle spese, evitando disallineamenti. Note mancanti e ricevute collegate condividono una fascia di indicatori sotto il numero. Il fondo della matrice riporta per ciascun giorno totale ore, chargeable e unchargeable. Le ricevute compaiono nella cella della commessa e aprono le spese della stessa commessa e data. L’elenco laterale delle spese segue il giorno selezionato e conserva il contesto del Timesheet.


## Business unit negli alberi

I colori delle unità classificano l'organizzazione; il magenta AGIC conserva il ruolo di accento per azioni e selezioni. Business Central: testo #235cb2 e superficie #eef4ff; CRM: #146b60 / #ebf7f3; Power BI: #92500d / #fff4e8; Low Code: #7546a4 / #f5effb. Nel tema scuro i testi diventano rispettivamente #a8c9ff, #96d8c8, #edc18c e #d4b8f5, su superfici scure dedicate. Nome dell'unità e livello accompagnano il colore.

Gli alberi usano corsie per unità, richiudibili da tastiera, con livelli in ordine discendente. Le quattro corsie si dispongono su due colonne sotto 1500px e su una sotto 600px. Il contesto del responsabile esplicita unità, referente e numero di collaboratori.

## Motion web

Interazioni ispirate ai pattern di Kokonut UI, adattate ai componenti nativi del portale senza aggiungere React o dipendenze di runtime. I dettagli laterali entrano in 220 ms e il contesto dell'elenco si adatta con trasformazioni FLIP; la chiusura del contesto dura 180 ms. La linea magenta delle schede scorre in 180 ms. Menu e calendari si aprono in 150 ms, i dialoghi in 180 ms; i rami delle business unit si aprono in 180 ms e si richiudono in 110 ms. Nessuna animazione continua o di caricamento delle tabelle.

Le trasformazioni e l'opacità sono eseguite tramite Web Animations API e CSS. Le preferenze di movimento ridotto del sistema e dell'app eliminano gli spostamenti, mantenendo visibili stati e controlli. Le conferme di salvataggio dipendono da scritture riuscite; una modifica non ancora confermata mostra “Da salvare”.

## Save Status originale Kokonut UI

Il componente Save Status è ora un'isola React/Motion reale, ricavata dal registro ufficiale Kokonut UI e conservata in originale in `src/kokonut/vendor/`. L'editor completo è applicato ai punti da discutere degli incontri 1:1; la pillola originale serve gli altri salvataggi in testata. La precedente implementazione personalizzata dell'indicatore è rimossa. Sono preservati transizioni AnimatePresence, adattamento della larghezza, spunta disegnata e conteggio parole animato. Solo testi, superfici e integrazione dati sono adattati al portale; gli adattamenti aggiuntivi per errore e persistenza sono documentati in `src/kokonut/README.md`.


## Geometria condivisa dei registri — 2 dicembre 2026
La superficie resta in modalità Operate. `src/personale/layout-system.css`, generato anche in `dist/`, governa i componenti condivisi dei moduli e dei registri nativi. Scala spaziale da 4px: gap principale 20px, padding pannello 24×20px desktop e 16px mobile; titolo pagina 28/24px e titolo sezione 18px. Campi ordinari da 44px, angoli 10px, gap etichetta 8px e tra gruppi 16px. Celle ordinarie da 14×16px, intestazioni da 12×16px, altezza minima riga 64px con crescita per contenuto. Valori numerici a destra con cifre tabulari. Ogni registro con record apribili adotta una freccia finale discreta, non il testo Apri; clic riga e Invio aprono lo stesso dettaglio destro. Le tabelle aggregate non ricevono frecce prive di destinazione. Gli inspector operativi usano la larghezza e l’altezza della shell nativa, con gli stessi adattamenti responsive. Il Timesheet mantiene la matrice; la pipeline conserva le card arrotondate e i propri controlli. Evidenze e copertura in AUDIT-LAYOUT.md.

Dal 3 dicembre 2026 i registri non mostrano contatori accessori di righe o risultati, né comandi di paginazione. La ricerca agisce sull’intero elenco, senza limite di dieci righe. Le tabelle ampie restano scorrevoli.
