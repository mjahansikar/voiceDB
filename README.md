# Voice Dashboard

Upload any Excel workbook or CSV and ask questions by voice or text in English, Arabic or Hindi. You get tables, pivots, charts and automatic insights, and the answer is read aloud.

## Auto-clean (runs before every analysis)

Real-world sheets are rarely clean. `vd-clean.js` turns each uploaded sheet into one tidy table first:

- skips title rows above the table and finds the real header row (joins two-row headers)
- un-merges merged cells (vertical merges are filled down)
- trims extra or hidden spaces and empties Excel errors (`#N/A`, `#DIV/0!` …)
- removes blank rows and columns, repeated page headers and "Page 1 of 3" footers
- converts numbers stored as text (`AED 1,250.50`, `(200)`, `15%`, Arabic and Hindi digits) and text dates (dd/mm or mm/dd decided per column)
- removes Total / Subtotal / Grand Total / Net Profit rows so nothing is counted twice
- reads report layouts with account codes (`4 → 4-1 → 4-1-2`) or indentation: keeps detail rows, adds Category / Sub Category / Group columns and checks that subtotals add up
- splits a single amount column that mixes income and expense into Income, Expense and Net
- turns wide tables (one column per month, year or quarter) into Period + Amount rows
- finds several tables in one sheet (side by side, one below another, or a grid) and gives each its own dashboard, stacked one under the other; a blank row or an empty spacer column inside one table does not split it
- handles bank statements, Tally trial balances, pasted pivot tables, European CSV (1.234,56), Arabic digits, units (12 pcs), N/A / TBD, mixed date formats

The page shows a report of every fix, a **Show original data** switch, and **Download cleaned Excel**. All cleaning and calculations run in the browser; only column names and a few example values are sent to the AI.

## Misheard names (voice)

Speech engines mishear names: "Zubair" comes out as "Jubair" or "jubai", "Mohammed" as "Muhammad", Arabic or Hindi script instead of English. `vd-match.js` matches what was heard **by sound** against every value in the file:

- sound keys fold letters people and engines swap (z/j, q/k, ph/f, kh/k, sh/s, w/v, vowels, double letters, a dropped last sound) and ignore "Al", "LLC", "Bin" …
- Hindi (Devanagari) and Arabic script are read as Latin sounds; Arabic is compared on consonants because it has no short vowels
- the longest phrase that names something wins ("barka tower" over "tower")
- when two values fit equally well it **asks** with tappable chips (and says the question aloud) instead of guessing
- the choice is **remembered** in that browser, so the same mishearing goes straight through next time
- the speech engine's alternative transcripts are tried, and the one that names something in the data is used
- every substitution is shown at the top of the result and spoken: *You said "jubai" → I used "Al Zubair Trading LLC"* (names, region values and misheard column names like "amont" → Amount)
- when nothing fits well enough, it offers the closest names in the file as buttons instead of "not understood"
- the AI gets the sound-alike values in its prompt, and any name it returns that is not in the data is snapped to the closest-sounding value

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app (UI, charts, voice, AI command understanding) |
| `vd-clean.js` | Auto-clean engine, loaded by `index.html` |
| `vd-match.js` | Sound-alike matcher for misheard names |
| `tests/` | Engine tests: messy samples plus 14 worst-case files in `tests/worst/` (60 checks) |

## Run it

Open `index.html` through any static web server (voice input needs Chrome and `http://localhost` or HTTPS):

```bash
npm start          # serves the folder on http://localhost:3000
```

AI understanding: inside Claude it is built in. On GitHub Pages or any other host, set up the small AI server in `server/` (Cloudflare Worker, free plan) and put its address in `config.js`; then every visitor gets full AI without a key. Without it the site runs in offline mode (short commands only). A visitor can also open ⚙ AI settings and add an Anthropic API key (kept only in that browser), or point it at your own server URL so customers never see your key.

## Test

```bash
npm install
npm test
```
