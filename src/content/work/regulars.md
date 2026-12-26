---
order: 3
title: Regulars
summary: A café management platform. Guests scan a table QR code for the menu, ordering, booking and rewards, and staff run the floor from one dashboard.
kind: Café management
year: 2026
status: Live
stack: ['TypeScript', 'Next.js', 'React', 'Tailwind CSS', 'PostgreSQL', 'Drizzle', 'Row-level security', 'Zod', 'WhatsApp Cloud API', 'Stripe', 'Vitest', 'Playwright', 'Sentry', 'PostHog', 'Vercel']
features:
  - A page for each café, opened by QR code or NFC tag at the table. Menu, ordering, booking, rewards and private feedback, with no app to install.
  - Orders that reach the kitchen and floor boards on their own, from the table, for takeaway or for delivery.
  - Reservations with a calendar, a table plan and live availability.
  - Loyalty points earned only from bills that staff record at the till.
  - WhatsApp updates and campaigns, sent only to guests who agreed to them.
  - A separate platform console for accounts and plans, with no access to guest records.
links:
  live: https://smart-cafe-management-brown.vercel.app/
screens:
  - src: ../../assets/work/regulars-home.jpg
    alt: The Regulars homepage, headed “Turn first-timers into regulars.” beside a drawing of a smiling coffee cup on the run with a croissant on a tray.
    caption: The homepage.
  - src: ../../assets/work/regulars-phone.jpg
    alt: A café’s own page on a phone, with a drawn shopfront, buttons to book a table and order food, and today’s offers.
    caption: What a guest sees, here for the demo café.
  - src: ../../assets/work/regulars-analytics.jpg
    alt: The analytics page of the café dashboard, filled with sample data. A chart of portal visitors and verified visits above panels for visitor actions, guests and loyalty points.
    caption: The café’s analytics, with sample data.
---

## What it is

Regulars is a multi-tenant platform for cafés, restaurants and bakeries. A guest scans the code on the table and lands on that café’s own page in the browser: menu, ordering, offers, rewards, booking and private feedback. Behind it, staff work from one dashboard for orders, the kitchen, the till, reservations, guests and campaigns.

## How it’s built

One Next.js app serves the guest pages, the café dashboard, the platform console and the API. The data lives in *PostgreSQL*, reached through Drizzle, and every server action checks its input with Zod. A background worker delivers messages and runs the daily jobs.

## Each café sees only its own data

The separation is enforced by the database. The app connects as a role that owns nothing, every request sets the café it belongs to for the length of one transaction, and row-level security filters every query. A query that forgets to say which café it is for gets nothing back. The guest tables have no policy for the platform’s own operators, so they can’t read customer records even by mistake.

## One table, one booking

Two guests can ask for the same table at the same moment. A booking places a hold on a table and a time range, and an exclusion constraint in PostgreSQL makes overlapping holds impossible. A test sends three bookings at once for one table and checks that exactly one goes through.

## Points that add up

Loyalty points move through an append-only ledger. The same bill can’t earn twice, a balance can’t go below zero, and a refund posts a linked reversal instead of editing history. Each entry keeps the rule it was earned under, so changing the rules never rewrites the past.

## Known limits

Online payment works for one restaurant for now; the others take cash. There is no connection to a point-of-sale system yet, and the legal pages are still drafts. The source code is in a private repository.
