# TimeVision Web

## Scopo
Applicazione operativa web per ore, spese, assenze e abilitazioni commesse. Adatta al PC i flussi e il motore dimostrativo dell’app iPhone, mantenendo l’identità AGIC approvata.

## Superficie e comportamento
Il sito è destinato a finestre orizzontali di almeno 1024 pixel CSS, con larghezza maggiore o uguale all’altezza. Finestre più strette o verticali mostrano l’invito ad allargare la finestra o usare l’app su iPhone.

La Home presenta la quindicina corrente e gli elementi da completare, poi andamento annuale e riepilogo commesse/clienti. Il Timesheet apre una matrice della quindicina: una cella mostra le attività del giorno e un’attività apre l’editor a destra. Spese, Assenze e Abilitazioni commesse usano elenchi tabellari e dettagli contestuali. Il Profilo si apre dal nome dell’account in fondo alla barra laterale; non è una voce del menu principale. Le Impostazioni sono organizzate su due colonne.

Moduli e bozze salvano nel browser. Ricerca e selettori conservano il comportamento da tastiera; chiudere il dettaglio ripristina posizione e focus nell’elenco. Le modifiche non salvate mantengono la protezione della bozza. Home e periodi delle sezioni sono indipendenti: consultare una quindicina storica non cambia la Home corrente. Il riepilogo conserva il periodo scelto nel Timesheet, distingue ore e annotazioni mancanti e collega ciascun avviso all’attività da correggere. Ore e annotazioni incomplete bloccano l’invio.

## Identità
Palette AGIC, font di sistema, superfici neutre, saluto su due righe, progressione continua e grafico a linea. Italiano, inglese e tedesco; chiaro/scuro; testo configurabile. L’adattamento desktop estende il sistema esistente.

## Limiti
Demo locale nel browser, con fixture e allegati locali. Nessuna integrazione aziendale, sincronizzazione con l’iPhone o approvazione reale. Gli invii modificano soltanto lo stato locale; le notifiche sono preferenze, non notifiche push. L’accesso privato al sito tramite ChatGPT non sostituisce l’autenticazione aziendale.

## Riepilogo ore della quindicina
Regola confermata dall’utente il 17 novembre 2026: le ore su clienti esterni sono chargeable; le ore AGIC, ferie e permessi approvati sono unchargeable. Il riepilogo inferiore usa il conteggio canonico della giornata, evita copie delle assenze e rimane invariato quando si richiudono i gruppi. Gli indicatori delle spese aprono il giorno esatto; le spese collegate esplicitamente a un’attività sono riconoscibili anche nella cella.
