# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router) + Supabase (self-hosted on the company server), installed as a PWA. Chosen by the user.

## Users

The two partners who own بورصة زيونة, both full admins. They use the app all day: at the counter on a desktop for sales and purchase orders, and on a phone for checking collections, overdue customers and cash on the move. Field reps and cashiers have no login in v1.

## Product Purpose

Run an Iraqi installment-sales business end to end: products and one warehouse (FIFO cost), purchase orders and supplier accounts, a POS for cash and installment sales, dynamic installment plans (daily, weekly, monthly), customer statements, collections, two cash boxes (IQD and USD), partner cash injections, expenses, payroll with incentives and advances, reports, and push alerts for overdue customers and cash-flow risk. Success means the partners stop using spreadsheets and WhatsApp notes and can see, at any moment, who owes what and whether collections keep up with sales.

## Positioning

Built around how installment shops in Iraq actually work: daily installments with no holidays, IQD with USD at the day's rate on every transaction, reps who both sell and collect, and partners who inject cash that the company owes back.

## Operating Context

- Iraqi Arabic speakers; interface is Arabic RTL only.
- Amounts are large IQD figures (hundreds of thousands to millions); USD appears with an exchange rate.
- Printed documents matter: receipts, installment contracts, vouchers, statements, salary slips handed to customers and staff.
- Phone use is frequent and one-handed; desktop use is for data entry.

## Capabilities and Constraints

Full functional spec: [SPEC.md](SPEC.md). Task list: [TODO.md](TODO.md).

## Brand Commitments

- Name: بورصة زيونة (Zayona Bourse).
- Colours: emerald green #0B5A45 and champagne gold #C4A469 (user: logo fixed, colours flexible).
- Visual direction (2026-11-30): the user rejected the first design as empty and template-like, declined two rounds of generated directions, and chose the Dribbble shot "Flowly Dashboard" (Designflöd) as the look: soft cool ground, white cards with one soft shadow, tinted icon chips, smooth line chart, gradient feature card, recent-transactions list, progress bars. Built in emerald instead of Flowly's blue.
- Logo: an arch (the shop doorway) holding three rising bars (installments), in `brand/` (mark.svg, mark-gold.svg, lockup.svg). Replaced the earlier ز mark at the user's request; old files in `brand/old/`, other candidates in `brand/options/`.

## Evidence on Hand

No real customer or sales data yet. Any sample data in the UI is synthetic and must be labelled as such.

## Product Principles

1. Money is never ambiguous: every amount shows its currency, and every USD amount keeps its rate.
2. A sale, once made, is a frozen record. Later price or plan changes never rewrite history.
3. Overdue money surfaces itself. The partners should not have to go looking.
4. Fast on a phone: the common daily actions (record a payment, look up a customer) take a few taps.

## Accessibility & Inclusion

Arabic RTL throughout, Arabic-Indic or Western digits applied consistently, WCAG AA contrast, touch targets at least 44px.

<!-- Inferred from the conversation and SPEC.md: the user told me to proceed without further questions on 2026-11-30. -->
