# Press

A tender platform for printing companies in Bangladesh. (In development)

Live demo: https://mahamudul-h-siam.github.io/Press/

## Problem
Many printing companies do not find work directly. They depend on
tenders or third-party middlemen.

## Goal
Help printing companies find tenders and bid for work directly.

## Two Versions
The same pages run in two ways:

| | Full site | Demo |
|---|---|---|
| Data | PostgreSQL database, through the API in `server/` | Sample data kept in the browser |
| Accounts | Register and log in with a password | Pick a sample account, no password |
| Rates | The server sends them only to people allowed to see them | Only hidden on the page |
| Where | Your computer, or any Node.js host with PostgreSQL | GitHub Pages |

The site opens in English and a header button switches to Bangla. All sample company and press names are fictional.

## Run Locally
```bash
npm install
npm run dev
```
This starts the database, the API and the site together, with nothing else to install. The local database is [PGlite](https://pglite.dev), which is PostgreSQL running inside Node, and it lives in the `.data` folder. The first start fills it with sample data.

Log in with password `press-sample` as `meghmala@example.com` (company), `tinronga@example.com` (press) or `admin@example.com`. To start over, run `npm run dev -- --reset`. The old demo runs with `npm run dev:demo`.

## Database
The tables are in `server/db/migrations/001_init.sql`.

```mermaid
erDiagram
  companies ||--o{ users : has
  presses ||--o{ users : has
  users ||--o{ sessions : "logs in"
  companies ||--o{ tenders : posts
  tenders ||--o{ tender_materials : needs
  tenders ||--o{ tender_finishes : needs
  tenders ||--o{ tender_pictures : shows
  tenders ||--o{ tender_parts : "calendar sheets"
  tenders ||--o{ bids : receives
  presses ||--o{ bids : sends
  tenders ||--o{ questions : about
  presses ||--o{ questions : asks
  companies ||--o{ applications : "waits for check"
  presses ||--o{ applications : "waits for check"
  presses ||--o{ press_machines : owns
  presses ||--o{ press_papers : proves
  press_papers ||--o| press_works : "work order"
  press_papers ||--o| press_accounts : "bank account"
```

There are also small lists (papers, colours, finishes, districts and so on) filled from `src/data`, and an `audit_log` of who did what.

To change the tables, add a new file such as `002_add_something.sql`. It runs once at the next start. Never edit a file that has already run; the server refuses to start if you do.

## From Tender to Winner
1. A company posts a tender. For a company with no account, an admin adds the tender from the company's own website with a link to the original notice (`tenders.source_url`), and runs it for them.
2. Presses bid online and get a receipt for each bid. Until the last day has passed nobody sees any price, and a press is never told who else is bidding or how many.
3. All bids open together. The company, or the admin for an outside tender, picks the best 5 to 7 presses and calls them to the office with a day, an address and the papers to bring. Only the picked presses see those details.
4. The job goes to one of them.

## Company Inbox
A company's tenders are listed like email: a category menu on one side, and only the subject (such as "Calendar tender"), the name and the date on the other. No rate shows in the list. Opening a tender shows each press, its rate, the total, the days and all details. Categories and their subjects are in `src/data/options.js`.

## Box and Bag Sizes
"9 x 5 x 4" does not say which number is the height, so boxes and shopping bags have their own fields for length, width, height and the unit (cm, inch or mm). Presses see each number with its name and a drawing of the box. The fields are `tenders.box_length`, `box_width`, `box_height` and `box_unit`, and a tender without all three is refused. `size_bn` and `size_en` hold the same size in one line, always length × width × height, written by the server. Tenders from before this change keep their size as it was typed. The code is in `src/lib/box.js`.

## Calendar Tenders
A calendar tender says whether it is a wall calendar, a desk calendar or a diary. For wall and desk calendars the company gives each part on its own, and a tender without these details is refused:

- Date sheets: how many (3, 6, 7, 12 or any number), paper and colours
- Top sheet, if there is one: its own paper and colours, such as one colour over four-colour sheets
- Board: thickness and size

The sheets are in `tender_parts` and the board is on the tender. `tenders.leaves`, `paper_id` and `colour_id` are filled from the parts, and the materials are counted part by part. Kinds, parts and board sizes are in `src/data/options.js`.

## Who Sees Rates
| | Budget | Bids |
|---|---|---|
| Visitor | no | how many, after bidding ends |
| Company | its own tenders | its own tenders, after bidding ends; until then how many |
| Press, after its check | open tenders, and tenders it bid on | only its own |
| Press waiting for its check | no | how many, after bidding ends |
| Admin | all | all, after bidding ends; until then how many |

A tender from a company's website can have no budget. Everyone then sees "Budget not stated".

These rules are in `server/queries.js` and tested in `test/rates.test.js` and `test/fair.test.js`. They cover the site and its API. Someone with the database password can still read the tables, so keep that to as few people as possible.

## Tender Pictures
A company adds the pictures to print while it posts a tender, or later on the tender page until bidding ends. Every picture must be 5K: at least 5,120 pixels on the long side, JPG or PNG, up to 40 MB, 30 per tender. The browser checks the size before sending, the server opens the file and checks again, and the `tender_pictures` table refuses anything smaller. The rule is in `src/lib/picture.js`.

The original file is kept exactly as given in S3-style storage (`server/files.js`, settings in `.env.example`), and a small copy in the database is shown on the page. Pictures are seen by the same people as the budget. Others only see how many there are. On your own computer the files go to `.data/pictures`. The demo checks the size too, but keeps only a small copy in the browser.

## Press Profiles
A press uploads each paper once (`press_papers`, file in `press_paper_files`, PDF or picture up to 3 MB). An admin checks it. Companies then see it on `/presses/<press>` next to the tenders the press has won here, which the site records itself. A verified company can open the file once a tender the press bid on has closed.

The papers are trade licence, TIN, BIN, VAT challan, income tax return proof, BG Press circular, fire licence, environment clearance, bank account, solvency certificate and work orders (`DOCS` in `src/data/options.js`). A work order also says who the job was for, the year and the amount (`press_works`).

The bank account number (`press_accounts`) goes only to the press itself and the admin. Companies get the last four digits and cannot open that file. Like bids, it can be read by anyone with the database password.

## Press Standard
The site works out a standard for each press from its checked papers that are still valid. Nobody sets it by hand. It is information for the company and does not stop a press from bidding.

| | Papers | Past work |
|---|---|---|
| A | trade licence, TIN, BIN, VAT challan, BG Press circular, fire licence, bank account | one job of ৳50 lakh or more in the last 5 years, and a work order at least 3 years old |
| B | trade licence, TIN, BIN, fire licence | one job of ৳10 lakh or more in the last 5 years |
| C | trade licence, TIN, BIN | none |

It also says what size of work the press's past jobs cover: its largest job of the last 5 years must be worth at least 80% of the new one, so a ৳2 crore job proves work up to ৳2.5 crore. The 80% and the 3 years follow the guidance in the government's [standard tender document e-PG3](https://bppa.gov.bd/upload/standarddocument/2026-04-07-16-10-18-e-PG3.pdf). The rules are in `src/lib/standard.js`, and the facts they use come from `FACTS` in `server/queries.js`.

## Put It Online
It needs a Node.js host and a PostgreSQL database. Settings are environment variables, listed in `.env.example`. Never commit real ones.

```bash
npm ci
npm run build
npm start                              # updates the tables, then serves the site and the API
npm run db:admin -- you@example.com    # makes the first admin and prints its password once
```
There is also a `Dockerfile`. `/api/live` says the server is up, and `/api/health` also checks the database. For a trial site, set `SAMPLE_PASSWORD` and an empty database gets the sample data and accounts. Turn on daily backups at the database host before using real data.

## Tests
```bash
npm test
```
They use PGlite. Set `TEST_DATABASE_URL` to run the same tests on a PostgreSQL server, as GitHub does on every pull request.

## Changing Company Names
Sample company names, products and tender counts are in `src/data/companies.js`. Change a name there and it changes in the demo, and in the local database after `npm run dev -- --reset`.

## How Materials Are Counted
`src/lib/materials.js` works from the size, quantity, paper, colours and finishing of a tender. It assumes 28 x 40 inch sheets and 5% waste, so treat the numbers as estimates. In the full site the result is saved with the tender when it is posted.

## Two Languages
The site opens in English every time. The header button switches to Bangla for that visit only. A link ending in `?lang=bn` opens in Bangla.
Page text is written in pairs with `tx('বাংলা', 'English')`, and sample data holds `{ bn, en }`. See `src/i18n/Lang.jsx`.

## Tech Stack
PostgreSQL, Node.js, Fastify, React, Vite, Tailwind CSS, React Router

## Folders
```
src/
  pages/       one file per page
  components/  parts shared by the pages
  data/        sample companies, tenders, presses, bids and the form options
  i18n/        the English and Bangla switch
  lib/         numbers, dates, money, sizes and the materials estimate
  store/       ApiStore talks to the server, DemoStore keeps the demo in the browser
  tokens.css   colours, fonts and sizes
server/
  db/          connection, table changes (migrations) and sample data
  routes/      the API: accounts, tenders, press profiles, admin
  queries.js   everything that is read, and who may see rates
  files.js     where the original pictures are kept
  auth.js      passwords, sessions and log in
test/          tests for rates, tenders, pictures and accounts
public/        icon and the picture shown when a link is shared
.github/       runs the tests, and publishes the demo
```

## Publishing the Demo
Every push to `main` builds the demo and puts it on the `gh-pages` branch, which GitHub Pages serves (`.github/workflows/site.yml`).

## Planned
Reset a forgotten password by SMS or email, payment for press levels, and a real AI assistant
