# CIN checker

Paste a list of CINs and LLPINs, one per line. For each one the page shows whether it is valid, what is wrong if not, and the company type, listing, state and year of incorporation.

Live page: add your link here

## Run it

No build step and no packages to install.

```
npm start    # opens a local server, then visit the address it prints
npm test     # runs the tests (Node 20 or newer)
```

Opening `index.html` by double-click will not work, because browsers block JavaScript modules on `file://`.

## How the parts connect

```
pasted text
  -> src/core/list.js      split into lines, drop headings, find repeats
  -> src/core/check.js     check ONE number, return a plain result object
       uses src/data/codes.js   state and company type tables
  -> src/core/describe.js  turn a result into words, CSV and Excel rows
  -> src/ui/render.js      turn a result into a table row
     src/ui/app.js         buttons, filters, paging
```

`src/core` never touches the page, so it is tested without a browser and could move to an API unchanged. The page and the CSV take their words from the same function, so they cannot disagree.

Example: `L17110MH1973PLC019786` splits by position into `L | 17110 | MH | 1973 | PLC | 019786`. `MH` and `PLC` are looked up in `codes.js`, the year must fall between 1850 and the current year in India, and the result reads: listed, Maharashtra, 1973, public limited company.

## Decisions

| Choice | Why | What it costs |
|---|---|---|
| Runs fully in the browser | Client lists stay private, and there is no server to fail | It cannot say whether a company exists |
| Plain HTML, CSS and JavaScript | One page does not need a framework, and any static host works | No ready-made components |
| Three results: valid, valid but unusual, not valid | `L` with `PTC` has the right format but contradicts itself. Calling it invalid would overstate what the number proves | One more idea for the user to learn |
| A correction is offered, never applied silently | Changing a company identifier unseen is dangerous | One extra click |
| Industry code shown but not translated | CINs were issued under different NIC editions, so the same five digits can mean different industries | One less detail |
| LLP state and year shown as "Not in an LLPIN" | The number does not contain them, and guessing would mislead | The cell looks emptier |

## Where the rules come from

- The CIN layout and the 12 company type codes appear in several published guides, including Bajaj Finserv, Tata Capital and Falcon eBiz. The guides disagree on `FLC` ("financial lease company" in some, "public company, subsidiary of a foreign company" in others). This project uses the second.
- LLPIN format: the MCA's own list of LLPs registered in 2012 shows the pattern `AAA-7497`.
- State codes follow the Falcon eBiz table. The new ROC offices that opened on 16 February 2026 are confirmed by a government press release (PIB). Their two-letter codes (`DC`, `MR`, `ME`, `UW`, `WR`) come from that one table only.
- `UK`, `CG` and `LA` are treated as wrong because that table does not list them. If MCA does issue one, add a line to `src/data/codes.js`.

## Limits

- A CIN has no check digit, so a wrong registration number that still has 6 digits cannot be detected.
- "Valid" describes the format. It does not prove that the company exists or is active.
- One check covers up to 20,000 numbers. The page says so if more are pasted.

Fonts: Anek Latin and Spline Sans Mono, both under the SIL Open Font License (see `assets/fonts`).
