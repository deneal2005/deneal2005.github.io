---
order: 2
title: GreenUP
summary: A student sustainability tracker. Log trees and clean-ups with photo and GPS proof, and watch them appear on a live world map.
kind: Web app
year: 2026
status: Live
stack: ['JavaScript', 'HTML', 'CSS', 'ES modules', 'Supabase', 'PostgreSQL', 'Row-level security', 'SQL', 'IndexedDB', 'Google Maps API', 'OpenStreetMap', 'GitHub Pages', 'Claude Code']
features:
  - Before-and-after photo pairs with GPS and a timestamp as proof. The comparison slider is the verification.
  - A live world map of logged actions.
  - Points, levels from Seed to Forest Guardian, and a leaderboard.
  - Teams with their own dashboards, pooled stats and achievements.
  - A daily quiz, and light and dark themes.
links:
  repo: https://github.com/deneal2005/GreenUP
  live: https://deneal2005.github.io/GreenUP/
plate: greenup
alt: A sapling growing from the top of a globe printed in pale dots on black, with gold map pins scattered across it.
screens:
  - src: ../../assets/work/greenup-dashboard.jpg
    alt: The GreenUP dashboard in dark mode, filled with sample data. Trees planted, clean-ups and weight collected along the top, a ring at 68 percent towards the next level, a shelf of badges and a list of recent actions.
    caption: The dashboard in dark mode, with sample data.
  - src: ../../assets/work/greenup-log.jpg
    alt: Logging a tree on a phone. The slot for the “before” photo is open. The “after” slot below it is greyed out.
    caption: The “after” slot stays locked until the “before” photo is stored.
  - src: ../../assets/work/greenup-home.jpg
    alt: The GreenUP homepage, headed “We plant, we clean, the planet keeps score.” beside a drawing of a tree with floating cards for a badge, points and GPS coordinates.
    caption: The homepage.
---

## What it is

GreenUP turns planting a tree or clearing a patch of litter into something you can prove. You photograph the spot before and after, the app pins it with GPS and a timestamp, and the action appears on a shared world map. Points, levels and teams turn it into something a class or a campus can do together.

## How it’s built

Plain HTML, CSS and JavaScript loaded as ES modules: no framework and no build step. Supabase provides the database, sign-in, photo storage and the realtime updates behind the world map. One SQL file sets up the tables, the row-level-security policies, a sign-up trigger and the storage buckets, and it is safe to run again after every change.

## The before photo can’t be lost

Logging an action isn’t one moment. You take the *before* photo, spend twenty minutes planting or clearing, then take the *after*. In between, the tab gets backgrounded, the phone sleeps, the connection drops.

So the before photo is written to IndexedDB the moment it’s picked and queued for upload. The upload keeps going if you leave the screen, a refresh or a crash restores the draft, failed uploads retry with backoff and again when the device comes back online, and the after slot stays locked until the before photo is safely stored. The honest limit, stated in the README: a web page can’t send bytes while it is fully closed. What it guarantees is that the bytes are never lost.

## When the map fails

If Google Maps can’t load, the app falls back to OpenStreetMap on its own, so nothing breaks while the key is being fixed, and goes back to Google on the next visit once it works.

## Known limits

The README lists what is still simulated: the EXIF and duplicate checks in the verification preview, the donation checkout, and currency conversion, which uses fixed approximate rates.

<!--
  Add your own sections here, for example:
  ## My role
  ## What was hard
  ## What I learned
-->
