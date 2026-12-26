---
order: 4
title: Blue Quire
summary: Print ordering for copy shops. Customers scan a QR code, upload documents and see the price, and the shop gets a ready order with a ticket number.
kind: Web platform
year: 2026
status: In progress
stack: ['Python', 'JavaScript', 'HTML', 'CSS', 'PostgreSQL', 'SQLite', 'pypdf', 'Poppler', 'Razorpay', 'Docker', 'GitHub Actions', 'Vercel', 'Supabase']
features:
  - Upload and order without an account, then follow the order from a private tracking link.
  - A live preview of the printed page, with one, two or four pages per sheet.
  - Prices worked out on the server from each shop’s own rates, counted in sheets of paper.
  - A dashboard for review, payment, refunds, print approval and collection.
  - An optional print agent that sends approved work to the shop’s own printer, on Linux or Windows.
  - A console for running many shops, with sign-up approval, plans and limits.
links:
  repo: https://github.com/deneal2005/Blue-Quire
  live: https://blue-quire.vercel.app/
screens:
  - src: ../../assets/work/blue-quire-home.jpg
    alt: The Blue Quire page for print shops, headed “No more WhatsApp files. No more crowded counter.” beside an example ticket with a file, print options and a price.
    caption: The page for print shops.
  - src: ../../assets/work/blue-quire-phone.jpg
    alt: Print settings on a phone for a twelve-page sample document, with colour, sides, paper, pages per sheet and copies, and a total of ₹24 at the bottom.
    caption: Every setting changes the price before anything is ordered.
  - src: ../../assets/work/blue-quire-preview.jpg
    alt: The print preview for a sample document, showing the first of twelve sides with controls for pages per sheet, colour, orientation and zoom.
    caption: The preview, with a sample document.
---

## What it is

Blue Quire takes the queue out of the print shop. A customer scans the shop’s code, uploads their files, picks the print options and sees the price before ordering. The shop gets a ticket with everything already decided, and works through review, payment, printing and collection in one dashboard.

## How it’s built

The server is Python with no web framework and only a handful of dependencies, and the pages are plain HTML, CSS and JavaScript. It keeps its records in SQLite on a single machine, or in *PostgreSQL* when it runs on Vercel, where there is no disk to keep files on. pypdf and Poppler lay out the pages and draw the previews.

## The preview is the print

Two or four pages on a sheet, both sides, odd page counts: the layout decides how much paper is used, and so the price. The preview is built from the same layout as the file that goes to the printer, and the quote counts the sheets it produces. If a price or a document changes before the order is placed, the customer reviews it again.

## Not claiming what it can’t know

A printer queue accepting a job doesn’t mean paper came out, so staff confirm the print themselves. A customer saying they paid by UPI doesn’t mean the money arrived, so only the shop can mark an order paid, after checking.

## Known limits

This is a trial, not a finished launch. PostgreSQL support hasn’t been tested under real load, online payment is limited to one approved shop, uploads aren’t scanned for malware, and the setup hasn’t been verified with a real printer. The policy pages are drafts.
