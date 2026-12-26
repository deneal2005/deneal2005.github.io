---
order: 6
title: Harbor
tier: secondary
summary: Invoice follow-up for small businesses. It forecasts the next cash shortage and shows which unpaid invoice to chase first.
kind: Finance tool
year: 2026
status: Live
stack: ['JavaScript', 'React', 'Vite', 'Tailwind CSS', 'Express', 'PostgreSQL', 'Vitest', 'GitHub Actions', 'Render']
features:
  - A 13-week cash forecast that marks the first week the balance falls below a safety buffer.
  - A priority score for each unpaid invoice, with the reasons beside it.
  - Reminders prepared for WhatsApp, email or SMS, in English or Hindi. The owner sends them.
  - Bank statement matching that suggests and explains, and changes nothing until confirmed.
links:
  repo: https://github.com/deneal2005/harbor
  live: https://harbor-app-g6jt.onrender.com/
screens:
  - src: ../../assets/work/harbor-home.jpg
    alt: The Harbor dashboard with demo data. A bank balance of ₹2,85,000 that is about to drop below the safety buffer, beside a card naming the invoice to follow up first.
    caption: The dashboard, with demo data.
  - src: ../../assets/work/harbor-forecast.jpg
    alt: The 13-week cash forecast in Harbor with demo data. A line chart dips below the dashed safety buffer in early November, then recovers.
    caption: The forecast, with demo data.
---

## What it is

Harbor answers one question each morning: what should I do today so that I don’t run short of cash? It ties unpaid invoices to the salaries, rent and taxes coming up, finds the first gap, and suggests which customer to follow up with first. It was built by two people for the HackCache ’26 hackathon.

## How it’s built

A React app on an Express server with *PostgreSQL*. The money rules are plain functions shared by both sides: the browser applies a change at once, the server runs the same function inside a transaction, and if the server refuses, the change is undone. Amounts are whole paise, never fractions.

## Nothing happens behind the owner’s back

Harbor sends no messages by itself. A customer who says they paid creates a note to check, never a paid invoice. The priority score is explained as a way to order the work, not a probability of payment.

## Known limits

All the data in the demo is invented. The tax rates are examples and haven’t been checked by a professional, no user research has been done, and there is no password reset by email yet.
