<h1><picture><source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg"><img src="assets/logo.svg" alt="Frankli" width="280"></picture></h1>

Swiss tax helper for families. Works out a family's salary, social contributions, family allowances, and federal, cantonal and communal income tax for a year. It runs on your own computer. English, French and German.

**For information only.** This is not tax advice, and the official assessment prevails. Frankli is independent, not an official service of the Confederation, the cantons or the communes.

## Run it

You need [Node](https://nodejs.org) 18 or newer. Nothing else gets installed.

```sh
git clone https://github.com/ArjunRachithcf/frankli
cd frankli
node server.mjs
```

Then open http://localhost:8734.

The first start takes a few seconds: your computer reads the public tables of the [federal tax calculator](https://swisstaxcalculator.estv.admin.ch) and keeps them in `data/estv.json`. It reads them again when they are more than a week old. If the site can't be reached, it uses the last copy.

| To do this | Run |
|---|---|
| Read the tables now | `node server.mjs --refresh` |
| Use another port | `PORT=9000 node server.mjs` |
| Open it from a phone at home | `HOST=0.0.0.0 node server.mjs`, then `http://<your computer's address>:8734` |

Your entries stay in your browser. The server never sees them. Settings > *Save or load your data* moves them to another device.

You can also open `index.html` as a file, without the server. Then only federal tax and Fribourg are worked out, and you type the communal coefficient yourself. Chrome also doesn't always keep entries of a page opened this way, so use the server for anything you want to come back to.

Reading a salary certificate from a photo or PDF works only when the page runs as an artifact in Claude, because Claude does the reading. Certificates in euros, dollars or another currency are recognised too: the amounts stay as printed and are converted at the federal rate for those months, or at your own rate.

## What it covers

| | |
|---|---|
| Years | 2025 and 2026 |
| Federal tax | Married couples and single people |
| Fribourg | Income and wealth tax, compared with a complete tax return |
| Estimates | 18 more cantons: ZH, BE, LU, UR, SZ, OW, GL, ZG, SO, BS, BL, AR, AI, SG, GR, AG, VS, JU. Needs the local server |
| Federal tax only | NW, SH, TG, TI, VD, NE, GE |
| Work | Swiss employers, employers of record (EOR), and EU/EFTA employers where you pay the contributions yourself (ANobAG) |
| During the year | Changes of job, address and currency, month by month |
| Family | Allowances of all cantons, daycare, births during the year |
| Next year | Copy costs, names, address or jobs from the year before |
| Tax return | The amounts, line by line, with the codes used in FriTax (Fribourg only) |
| Individual taxation | Preview for couples. It takes effect in 2032 |

The 18 estimates agree with the federal calculator for the cantonal capitals, within about 20 francs for salaries up to one million. No complete tax return has been compared outside Fribourg. Church tax is not included, nor the small personal tax of some communes in Solothurn and Valais. Fribourg has not published its 2026 instructions yet, so 2026 uses the 2025 ones for the canton. The page marks each number with its source and says whether it is confirmed.

## Where the tables come from

This repository holds the rules of calculation, not the federal tables. The federal administration [keeps the rights to its data](https://www.admin.ch/gov/en/start/terms-and-conditions.html), so each copy of Frankli reads them for its own use:

- **Tariffs, deductions and the rates of every commune:** Federal Tax Administration. Six requests in total, one after the other.
- **Index of the communes in Valais:** the list of the canton, as kept by the open-source project [devbrains-com/swisstaxcalculator](https://github.com/devbrains-com/swisstaxcalculator) (MIT).

The server answers only your own computer and home network. Please don't put it, or your `data/` folder, on the internet: that would pass the tables on. New tables are checked before they replace the old ones; if one is missing or has a new form, the old copy stays.

## Change it

Edit the files in `src/`, never `index.html` directly. Then build and test, with Python 3 and Node 18 or newer. Tests that need the federal tables run once the server has read them:

```sh
sh build.sh
```

| File | What it holds |
|---|---|
| `src/head.html` | Styles and page structure |
| `src/engine.js` | All tax rules and calculations, separate from the page |
| `src/ui1.js`, `src/ui2.js`, `src/ui3.js` | Screens, sheets, expert mode, guided questions, settings |
| `src/cantons.js` | How each of the other cantons counts |
| `src/commune-names.txt` | Second names of communes, such as Freiburg |
| `server.mjs`, `server/estv.mjs` | The local server, and how it reads the federal tables |
| `src/reference/` | Exchange rates, and the calendar of yearly numbers |
| `src/cert.js` | Reading a salary certificate |
| `src/words1.txt`, `src/words2.txt` | Translations, one per line: `English \| French \| German` |
| `src/gen.py` | Turns the translations and exchange rates into JavaScript |
| `tools/` | The weekly update and its checks |
| `test/test.mjs` | Checks of the calculation |
| `assets/` | The logo |

### Add a year or a canton

Federal and Fribourg numbers sit in `PARAMS` at the top of `src/engine.js`, by year, with value, unit, source and status. Rules of other cantons go in `CANTON_RULES` in `src/cantons.js`. Then add a test with amounts from an official calculator or table.

## How the numbers stay up to date

GitHub runs `.github/workflows/reference-data.yml` every Monday. It never reads the tables of the Federal Tax Administration.

- **Exchange rates** update by themselves. The newest month comes from the Federal Office for Customs and Border Security. It is saved only if the month follows the last one, no rate moved by more than 10%, and every test passes. Otherwise nothing changes and the run fails.
- **Tables of the cantons and communes** are read again by your local server when they are more than a week old.
- **Yearly numbers in the code** (federal tariff, limits, allowances, rules) are never changed without a person. `src/reference/calendar.json` knows when each set is published. When one is out and not loaded, an issue named *Yearly numbers to load* lists it with its source. The issue closes itself once everything is loaded.

Run `git pull` for the newest exchange rates and rules.

## Licence

MIT, see `LICENSE`.

## Privacy

Don't commit your own data, salary certificates or tax returns. The households in the code and the tests are invented.
