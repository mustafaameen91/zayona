---
version: 1
slug: "src-app-app-layout-tsx"
primary_target: "src/app/(app)/layout.tsx"
related_targets: ["src/app/login/page.tsx"]
---

Scope: app shell (navigation, page header pattern) and login. Mode: Operate.
Audience: the two partners, all-day use, desktop at the counter and phone on the move. Task: reach any module in one or two taps; see money state at a glance.
Constraints: Arabic RTL, brand green #0E3B2E + gold #C9A24A pinned by user, logo in brand/.
Decision round skipped: the user told me to proceed without approval on 2026-11-30; assigned direction built unattended.

## Direction contract
THESIS: The shop's ledger as a gold-souk display tray: deep green velvet holds the tools, gold marks only what is money or the current choice. Refuses the grey SaaS admin with a blue accent.
OWN-WORLD: Emerald rail (#0B5A45) for navigation, pale green-tinted ground for work areas, white panels with one hairline border, champagne gold (#C4A469) reserved for value and selection, red for overdue held until handled. Readex Pro, tabular figures everywhere money appears. Radius 12px panels, 10px controls.
STORY: The partner opens the app, sees where they are in the rail, reads today's money state, and acts with standard buttons, inputs and tables.
FIRST VIEWPORT: Desktop: green rail on the right (RTL) with the arch mark, grouped nav, active item lit by a gold inset tab; content to its left with a page header (title, one primary action). Phone: top bar with mark and title, bottom bar of four daily actions plus "المزيد" opening the full nav sheet.
FORM: candidate 4 of 7 (gold-souk display tray), seed:525f1243126d8201. Signature move: installment schedules drawn as a gold chain, one link per installment, filled when paid, hollow when due, red when overdue. Raise from gate board (declined): an overdue state stays lit until acknowledged. Raise from datamatics (declined): tabular numerals at data density on every amount.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
