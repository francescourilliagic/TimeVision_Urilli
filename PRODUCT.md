# TimeVision Web

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The Home presents an employee’s work overview; the supplied demo is personalized for Francesco Urilli at AGIC Technology.

## Product Purpose

Bring the current half-month timesheet status, annual chargeability, monthly trend, and pending work summaries into one readable Home.

## Capabilities and Constraints

- This delivery implements Home only, as a responsive, local, buildless HTML/CSS/JavaScript demo in `dist/`.
- The current half-month follows the device date. Completed days and registered hours are illustrative, with weekdays treated as working days; no holiday calendar is integrated.
- Year selection changes chart data and project/client summaries. Only 2026 contains demo activity; other offered years show explicit empty states. November 2026 is partial through 11 November.
- The period action opens a read-only calendar summary. Expenses, pending leave requests, projects, and clients open quick summary dialogs.
- Timesheet, Spese, and Assenze are future destinations and remain disabled. No hour entry, expense editing, absence management, authentication, backend, or data synchronization is implemented.
- Light/dark appearance follows the system initially; an explicit theme choice is saved locally when storage is available.

## Brand Commitments

Extend the established TimeVision iPhone identity: AGIC branding, orange–coral–magenta accents, native system sans typography, neutral surfaces, the two-line “Ciao, / Francesco” greeting, continuous period progress, and a monthly line chart. Keep the tone calm, direct, and Italian. No gamification.

## Evidence on Hand

The implementation is in `dist/index.html`, `dist/styles.css`, and `dist/app.js`, with the supplied logo in `dist/logo.png`. Local browser captures are available outside this package at `../../work/timevision-web-desktop.png` and `../../work/timevision-web-mobile.png`.

## Open Decisions

Production data integration, authentication, authorization, editing workflows, and deployment are future work. Demo amounts, percentages, people, and work records must not be presented as live account data.
