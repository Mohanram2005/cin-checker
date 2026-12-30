// Turns pasted text into a list of checked rows. Pure: no page access.
import { checkIdentifier } from "./check.js";

export const MAX_ROWS = 20000;
const SHAPED = /(?<![A-Z0-9])(?:[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}|[A-Z]{3}-?\d{4})(?![A-Z0-9])/gi;
const HEADING = /^(cin|llpin|cins?\s*(\/|and|or)\s*llpins?|corporate identity number)$/i;

// One line normally holds one number. Copying from Excel, Word or email can add
// row numbers, labels, a company name, or several numbers on one line.
export function splitLine(line) {
  const text = line
    .replace(/^\s*(?:\d{1,5}[.)]\s+|[-•*]\s+)/, "")
    .replace(/^\s*(?:cin|llpin)\s*(?:no\.?|number)?\s*[:#-]\s*/i, "")
    .replace(/^["'“‘\s]+|["'”’,;\s]+$/g, "");
  const pieces = text.split(/[,;\t|]+/).map((p) => p.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
  const out = [];
  let ignored = false;
  for (const piece of pieces) {
    const found = piece.match(SHAPED) ?? [];
    const rest = piece.replace(SHAPED, " ").trim();
    if (found.length && !/\d/.test(rest)) {
      out.push(...found);
      if (/[\p{L}]/u.test(rest)) ignored = true;
    } else if (pieces.length > 1 && !/\d/.test(piece)) ignored = true; // a name column
    else out.push(piece);
  }
  return out.length ? { values: out, ignored } : { values: text ? [text] : [], ignored: false };
}

export function checkList(input, options = {}) {
  const max = options.max ?? MAX_ROWS;
  const rows = [];
  const seen = new Map();
  let skippedHeadings = 0;
  let leftOut = 0;
  const lines = String(input).split(/\r\n|\r|\n|\u2028|\u2029/);

  lines.forEach((line, i) => {
    if (!line.trim()) return;
    if (HEADING.test(line.trim())) { skippedHeadings++; return; }
    const { values, ignored } = splitLine(line);
    for (const value of values) {
      if (rows.length >= max) { leftOut++; continue; }
      const row = { line: i + 1, ...checkIdentifier(value, options) };
      if (ignored) row.notes.push("Ignored other text on this line.");
      row.duplicateOf = seen.get(row.id) ?? null;
      if (row.duplicateOf === null) seen.set(row.id, row.line);
      rows.push(row);
    }
  });

  const count = (status) => rows.filter((r) => r.status === status).length;
  return {
    rows, skippedHeadings, leftOut,
    counts: { all: rows.length, valid: count("valid"), check: count("check"), invalid: count("invalid") },
    duplicates: rows.filter((r) => r.duplicateOf !== null).length,
  };
}
