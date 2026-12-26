---
order: 5
title: ThreatDesk
tier: secondary
summary: A brand-protection case desk. It finds look-alike websites, fake accounts and copycat apps, and turns each one into a case backed by evidence.
kind: Security tool
year: 2026
status: Live
stack: ['Python', 'FastAPI', 'Jinja', 'SQLAlchemy', 'PostgreSQL', 'RapidFuzz', 'Gemini API', 'pytest', 'Docker', 'Vercel', 'Supabase']
features:
  - One look-alike engine for websites, social accounts and apps, which sees through swapped letters and words such as “support” or “official”.
  - A score in which every point comes with its evidence.
  - Cases that go from triage to a takedown packet for a registrar, host or platform.
  - Scheduled scans of social networks, app stores and new domains.
links:
  repo: https://github.com/deneal2005/threatdesk
  live: https://threatdesk-ten.vercel.app/
screens:
  - src: ../../assets/work/threatdesk-home.jpg
    alt: The ThreatDesk dashboard with demo data, showing three high-priority threats, four findings awaiting review, nine monitored assets and a bar of findings by severity.
    caption: The dashboard, with demo data.
  - src: ../../assets/work/threatdesk-finding.jpg
    alt: A finding in ThreatDesk for a made-up phishing site that imitates a demo bank, scored 100 out of 100 and confirmed by an analyst, with the case history beside it.
    caption: One finding, from the recorded demo data.
---

## What it is

A company registers what is really theirs: websites, social accounts, apps and logo. ThreatDesk looks for what pretends to be them, investigates it, and opens a case that an analyst can confirm and send on as a takedown request. It was built by two people.

## How it’s built

A Python app on FastAPI with server-rendered pages and *PostgreSQL*. Investigations run as background jobs that gather domain records, certificates, page content, app-store listings and public scam lists.

## A similar name is not proof

Plenty of innocent sites have a similar name, so for websites, accounts and apps name similarity alone is capped at a low score. It takes other evidence to go higher, such as phishing content, a fresh registration or a copied logo. The tool never calls anything safe either: the lowest verdicts are “No strong signals” and “Insufficient data”. A check that couldn’t run says so.

## Known limits

Scans are scheduled, not real time. Google Play data comes from an unofficial scraper that breaks when the store changes, and most social profiles need a paid data source. There is no password reset yet.
