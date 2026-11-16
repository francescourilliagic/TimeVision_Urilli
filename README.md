# TimeVision · Home web

Responsive Home preview extending the existing TimeVision iPhone identity. The deliverable is static and buildless: serve the contents of `dist/` with any static HTTP server.

From this directory, for example:

```sh
python3 -m http.server 8080 --directory dist
```

Open [localhost:8080](http://localhost:8080). There are no package installations or build steps.

## Included

- Current half-month progress and a read-only period calendar dialog.
- Year selection, monthly chargeability chart, pointer/keyboard month selection, and empty-data states.
- Quick dialogs for draft expenses, pending leave requests, projects, and clients.
- Responsive desktop/mobile layouts and a system-aware light/dark theme with a locally saved override.

## Scope

Home only. Timesheet, Spese, and Assenze are future destinations and are disabled where shown. All records are demonstrative; there is no authentication, backend, synchronization, or editing/submission workflow. The period uses the local device date, while the chart’s sample activity belongs to 2026.

## Verification

Browser checks covered widths of 320, 375, 768, 1280, and 1440px without horizontal overflow. Year/month controls, empty years, dialogs, and theme switching were manually checked. These are browser viewport checks; physical iPhone testing was not performed.

See `PRODUCT.md` for product boundaries and `DESIGN.md` for the inherited visual system. Source files are `dist/index.html`, `dist/styles.css`, and `dist/app.js`.
