---
order: 7
title: MLBB Store
tier: secondary
summary: A shop for Mobile Legends game accounts, with checkout, encrypted delivery of the login, and an admin for stock, orders and profit.
kind: Online shop
year: 2026
status: In progress
stack: ['TypeScript', 'Next.js', 'React', 'Tailwind CSS', 'PostgreSQL', 'Drizzle', 'Zod', 'Razorpay', 'WhatsApp Cloud API', 'Blender', 'GitHub Pages']
features:
  - Browse by rank, skin, hero and price, then pay in full or by instalments.
  - Logins encrypted with AES-256-GCM and shown only on the buyer’s own order page.
  - An admin with two-factor sign-in for stock, orders, coupons, instalments and profit.
  - Player names and IDs wiped from screenshots in the browser, before anything is uploaded.
links:
  repo: https://github.com/deneal2005/Game-Selling-web
  other:
    - label: Preview
      href: https://deneal2005.github.io/Game-Selling-web/
screens:
  - src: ../../assets/work/mlbb-store-home.jpg
    alt: The MLBB Store homepage, headed “Skip the grind. Keep the skins.” beside five glowing crystal weapons. A bar at the top says it is a preview and nothing is for sale.
    caption: The homepage of the preview.
  - src: ../../assets/work/mlbb-store-phone.jpg
    alt: The MLBB Store homepage on a phone, with the crystal weapons above the headline and a navigation bar at the bottom.
    caption: The same page on a phone.
---

## What it is

A shop that sells one-of-a-kind stock: each game account exists once. Customers browse, pay and read the login on their own order page, while staff run stock, orders and payments from an admin.

## How it’s built

A Next.js app on *PostgreSQL* through Drizzle, with Razorpay for payments. The crystal weapons that stand in for missing screenshots are original artwork, rendered with Python scripts and Blender.

## Selling something only once

Placing an order reserves the account. If the payment arrives after the hold has ended and somebody else has the account, the order is flagged for a refund instead of being delivered twice.

## Private data stays private

Costs, owners, notes and logins live in a table of their own. The code behind the public pages never reads it, and a test checks that. Every time a login is viewed, it goes into the activity log.

## Known limits

The shop isn’t open. The public preview is a copy to look at, with sample accounts and no cart, sign-in or payment. Whether the game’s terms allow accounts to be resold still has to be settled before a first real sale, and the policy pages are drafts.
