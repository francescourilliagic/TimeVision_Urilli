---
name: TimeVision Web Home
description: A calm work overview extending the established TimeVision iPhone identity.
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
    fontSize: "32px"
    fontWeight: 650
    lineHeight: 1.17
    letterSpacing: "-1px"
  title:
    fontSize: "19px"
    fontWeight: 650
    lineHeight: 1.4
rounded:
  panel: "16px"
  action: "11px"
---

# Design System: TimeVision Web Home

## Overview

Preserve the existing TimeVision identity while adapting Home to a browser. Neutral surfaces carry the information; the AGIC color family identifies progress, performance, and the primary action. This is an extension of the iPhone app, with a restrained desktop workspace and a compact mobile flow.

## Colors

The frontmatter records the light palette. The graph and continuous progress bar use the original orange–coral–magenta gradient; the white-text primary action uses the darker action gradient for contrast. Magenta marks selection and chargeable values.

Dark appearance uses page `#171719`, surface `#202023`, secondary `#2b2b30`, text `#f4f4f6`, muted `#b2b2bc`, line `#37373e`, accent `#ff73b6`, and soft accent `#302129`. Preserve the logo’s white backing in both themes.

## Typography

Use the native system sans stack throughout. The greeting stays on two lines and reduces to 29px on smaller layouts. Section titles are compact; most supporting text is 11–14px. Numeric summaries use tabular figures where alignment matters. Keep Italian sentence case and comma decimal formatting.

## Layout

Desktop uses a fixed 216px sidebar, a 73px top bar, and a content container up to 1512px. The main dashboard pairs the period/chart column with a 288px summary column. Panels use 24–28px padding and generous separation.

At 1180px the workspace tightens; at 900px the sidebar becomes an icon rail and content stacks. At 560px the sidebar becomes a compact brand header. Mobile reading order is period, quick summaries, then performance. The primary action spans the available width, and the chart keeps all twelve month labels.

## Elevation & Depth

Use neutral tonal layers and thin separators. Resting panels have no decorative shadows. The year menu has a small positioning shadow; the native modal dialog uses a dim backdrop. Avoid glass effects and ornamental depth.

## Shapes

Panels and dialogs use 16px corners, the primary action 11px, and smaller controls roughly 7–10px. Circular treatment is reserved for the avatar and small state markers. Use one continuous progress track.

## Components

- **Period:** soft accent panel, readable completed-day/hour totals, continuous gradient progress, and a single primary action opening the read-only calendar dialog.
- **Performance:** annual value and target above a monthly line chart. Missing months break the line; missing data stays explicitly empty. Year changes also update project/client totals. Month selection supports pointer input, previous/next controls, and arrow/Home/End keys.
- **Quick summaries:** simple rows separated by rules, with counts and chevrons. Detail dialogs support close, Escape, backdrop dismissal, and restored trigger focus.
- **Navigation:** Home is selected. Future destinations are visibly disabled on wide layouts and omitted from compact navigation.
- **Accessibility:** visible focus outlines, labeled icon controls, a skip link, a live month detail region, native dialog behavior, and at least 44px icon buttons. Respect reduced motion.

## Do's and Don'ts

- Do preserve the AGIC logo, two-line greeting, continuous progress, monthly line, and clear empty states.
- Do retain the darker primary-action gradient with white text.
- Don't add scores, streaks, badges of achievement, or other gamification.
- Don't imply that disabled destinations or read-only demo dialogs are completed workflows.
## Estensione a tutte le pagine — 16 novembre 2026

La Home approvata ora usa il motore dati dell’app e naviga a pagine complete. Il desktop mantiene una barra laterale e una testata; il Timesheet dispone calendario orizzontale ed editor affiancati. Liste e moduli condividono componenti, dimensioni e stati dell’app; su schermi ridotti diventano una colonna. L’accesso al Profilo è sul nome dell’account, non nel menu principale. I pannelli di scelta conservano ricerca, selezione e ripristino del focus.

La quindicina evidenzia separatamente annotazioni e ore mancanti, con avvisi ambra e collegamenti diretti alle attività da correggere. Le annotazioni mancanti bloccano l’invio senza cancellare i valori inseriti. Periodi e scorrimento sono mantenuti per sezione. La navigazione conserva la protezione dei moduli modificati.

Le sezioni sotto documentano la prima Home e i token originari. I limiti “Home-only” e le destinazioni disabilitate sono superati da questa estensione; palette e direzione restano valide.

