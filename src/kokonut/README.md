# Kokonut UI Save Status in TimeVision

Source: https://kokonutui.com/r/save-status.json
Docs: https://kokonutui.com/docs/feedback/save-status
License: MIT (included in `vendor/LICENSE`).

`vendor/save-status.original.tsx` is an unchanged copy of the official registry source. Its SHA-256 is recorded in `PROVENANCE.json` and checked by `tests/kokonut-save-status.cjs`.

`components/save-status.tsx` is the integration copy of that component. It retains Kokonut's React/Motion implementation: layout-animated pill, AnimatePresence transitions, drawn check, spinner, rolling word count, text editor, debounce and keyboard shortcut. It is not the previous custom CSS/WAAPI approximation.

TimeVision adaptations:

- Relative `cn` import, Italian labels and TimeVision colors/corners.
- Real `onSave` callback to the personal meeting agenda, after 700 ms of inactivity or Ctrl/Cmd+S.
- Draft persistence and synchronous commit before navigation, close and reload.
- Error/retry state and protection against stale async results.
- 1000-character limit and read-only concluded meetings.
- Removal of the demo's simulated offline toggle: this portal saves locally and does not pretend to synchronize with a server.
- Export of the original `Pill` for save feedback in the top bar on other forms. The full editor suppresses that second indicator to avoid duplicates.
- Scoped Tailwind utilities without preflight, to preserve the rest of TimeVision.
- System and TimeVision reduced-motion preferences.

Runtime dependencies are real React 19, React DOM, Motion and Lucide React. Versions are locked in `package-lock.json`. Build with `npm ci` followed by `npm run build`. The deployed static output includes its bundled dependencies; it does not fetch runtime code from a CDN.

Visible example: Dipendente → Crescita → Incontri 1:1 → incontro pianificato con Giulia Rossi → Punti da discutere.
