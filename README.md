# Press

A tender platform for printing companies in Bangladesh. (In development)

Live demo: https://mahamudul-h-siam.github.io/Press/

## Problem
Many printing companies do not find work directly. They depend on
tenders or third-party middlemen.

## Goal
Help printing companies find tenders and bid for work directly.

## Current Status
Front-end demo in English and Bangla. It always opens in English, and a header button switches to Bangla. Sample data is kept in the browser. All company and press names are fictional.
- Printing job list, job ticket, sealed bids with a cost breakdown, questions and answers
- Three press tiers by job budget: up to 10 lakh, 10 to 50 lakh, above 50 lakh taka
- Company, press and admin dashboards that share the same data, so a posted job can be bid on and awarded
- Machine fit check is rule based (not connected to a real AI yet)

## Two Languages
The site opens in English every time. The header button switches to Bangla for that visit only. A link ending in `?lang=bn` opens in Bangla.
Page text is written in pairs with `tx('বাংলা', 'English')`, and sample data holds `{ bn, en }`. See `src/i18n/Lang.jsx`.

## Tech Stack
React, Vite, Tailwind CSS, React Router

## Folders
```
src/
  pages/       one file per page
  components/  parts shared by the pages
  data/        sample jobs, presses, bids and the form options
  i18n/        the English and Bangla switch
  lib/         numbers, dates, money and sizes
  store/       demo state kept in the browser
  tokens.css   colours, fonts and sizes
public/        icon and the picture shown when a link is shared
.github/       builds and publishes the site
```

## Run Locally
```bash
npm install
npm run dev
```

## Publishing
Every push to `main` builds the site and puts it on the `gh-pages` branch, which GitHub Pages serves (`.github/workflows/site.yml`).

## Planned
Backend, database, real login and a real AI assistant
