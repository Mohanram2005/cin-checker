// Checks ONE identifier. Pure function: text in, plain object out. No page access.
import { STATES, STATE_HINTS, COMPANY_TYPES, TYPE_FIXES } from "../data/codes.js";

const PARTS = [
  { key: "listing", label: "Listing letter", start: 0, size: 1, digits: false },
  { key: "industry", label: "Industry code", start: 1, size: 5, digits: true },
  { key: "state", label: "State code", start: 6, size: 2, digits: false },
  { key: "year", label: "Year", start: 8, size: 4, digits: true },
  { key: "type", label: "Company type", start: 12, size: 3, digits: false },
  { key: "number", label: "Registration number", start: 15, size: 6, digits: true },
];
// India's first company registration law was Act XLIII of 1850.
const FIRST_YEAR = 1850;
const TO_DIGIT = { O: "0", Q: "0", I: "1", L: "1", Z: "2", S: "5", G: "6", B: "8" };
const TO_LETTER = { 0: "O", 1: "I", 2: "Z", 5: "S", 6: "G", 8: "B" };

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const isDigit = (c) => c >= "0" && c <= "9";

export function currentYearInIndia(date = new Date()) {
  return Number(new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric" }).format(date));
}

/**
 * status: "valid" | "check" (right format, unusual combination) | "invalid"
 * kind:   "company" | "llp" | "unknown"
 */
export function checkIdentifier(raw, { year = currentYearInIndia() } = {}) {
  const { text, notes } = tidy(raw);
  const result = {
    raw, id: text, kind: "unknown", status: "invalid", segments: [],
    listing: null, state: null, year: null, type: null,
    errors: [], warnings: [], notes, suggestion: null,
  };

  const odd = [...text].find((c) => !/[A-Z0-9]/.test(c));
  if (odd) {
    const foreign = /\p{L}/u.test(odd);
    result.errors.push(foreign
      ? `Contains “${odd}”, which is not an English letter even if it looks like one. Retype it.`
      : `Contains “${odd}”. Only letters A to Z and digits belong here.`);
    if (/^[LU]\d/.test(text)) result.kind = "company";
    return result;
  }

  const other = recogniseOther(text);
  if (other) {
    result.errors.push(other);
    return result;
  }
  if (/^[LU]\d/.test(text) || (/\d/.test(text) && text.length >= 13 && text.length <= 30)) checkCin(result, text, year);
  else if (looksLikeLlpin(text)) checkLlpin(result, text);
  else {
    result.errors.push(
      `Not a CIN or an LLPIN. It has ${text.length.toLocaleString("en-IN")} characters; a CIN has 21 and an LLPIN has 7.`);
  }

  if (result.errors.length) result.status = "invalid";
  else result.status = result.warnings.length ? "check" : "valid";
  if (result.status === "invalid") result.suggestion = suggest(text, result.kind, year);
  return result;
}

// Harmless differences are cleaned and reported in `notes`, never hidden.
function tidy(raw) {
  const notes = [];
  const base = String(raw).normalize("NFKC").replace(/[\u200B-\u200F\u2060\uFEFF\u00AD]/g, "").trim();
  if (/[a-z]/.test(base)) notes.push("Read small letters as capitals.");
  let text = base.toUpperCase();
  const llpin = /^[A-Z]{1,5}[\s-]*\d{1,6}$/.test(text);
  const packed = text.replace(/[\s\-‐‑‒–—−/._]/g, "");
  if (packed !== text && !llpin) notes.push("Ignored spaces and punctuation inside the number.");
  if (/^[A-Z]{3}\d{4}$/.test(text)) notes.push("Added the missing hyphen.");
  return { text: packed, notes };
}

// Other Indian ID numbers that end up in the same spreadsheets.
function recogniseOther(text) {
  if (/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(text)) return "This looks like a GSTIN, not a CIN or LLPIN.";
  if (/^[A-Z]{5}\d{4}[A-Z]$/.test(text)) return "This looks like a PAN, not a CIN or LLPIN.";
  if (/^[A-Z]{4}\d{5}[A-Z]$/.test(text)) return "This looks like a TAN, not a CIN or LLPIN.";
  if (/^F\d{5}$/.test(text)) return "This looks like an FCRN, the number for a foreign company’s office in India. It is not a CIN.";
  if (/^F[A-Z]{3}\d{4}$/.test(text)) return "An LLPIN has 3 letters, this has 4. It may be a foreign LLP’s number (FLLPIN).";
  if (/^\d{8}$/.test(text)) return "This looks like a DIN, a director’s number. It is not a CIN or LLPIN.";
  if (/^\d{6}$/.test(text)) return "This is only a 6-digit registration number. Paste the full 21-character CIN.";
  return null;
}

function looksLikeLlpin(text) {
  return /^[A-Z]{2,5}\d{2,6}$/.test(text) || (text.length === 7 && /[A-Z]/.test(text) && /\d/.test(text));
}

function checkLlpin(result, text) {
  result.kind = "llp";
  const parts = /^([A-Z]+)(\d+)$/.exec(text);
  if (parts) {
    const [, letters, digits] = parts;
    if (letters.length !== 3) result.errors.push(`An LLPIN starts with 3 letters. This has ${letters.length}.`);
    if (digits.length !== 4) result.errors.push(`An LLPIN ends with 4 digits. This has ${digits.length}.`);
    result.segments = [
      { key: "letters", text: letters, bad: letters.length !== 3 },
      { key: "digits", text: digits, bad: digits.length !== 4 },
    ];
    result.id = `${letters}-${digits}`;
  } else {
    const letters = text.slice(0, 3);
    const digits = text.slice(3);
    if (/\d/.test(letters)) result.errors.push(`An LLPIN starts with 3 letters. Found “${letters}”.`);
    if (/[A-Z]/.test(digits)) result.errors.push(`An LLPIN ends with 4 digits. Found “${digits}”.`);
    result.segments = [
      { key: "letters", text: letters, bad: /\d/.test(letters) },
      { key: "digits", text: digits, bad: /[A-Z]/.test(digits) },
    ];
  }
}

function checkCin(result, text, thisYear) {
  result.kind = "company";
  // Letters and digits alternate in a CIN, so a run that is too short or long
  // shows WHICH part is wrong, not only that the total is not 21.
  const runs = /^([A-Z]*)(\d+)([A-Z]+)(\d+)([A-Z]+)(\d+)$/.exec(text)?.slice(1);
  const slots = text.length === 21 ? PARTS.map((p) => text.slice(p.start, p.start + p.size)) : null;
  const badRuns = runs?.filter((v, i) => v.length !== PARTS[i].size).length ?? Infinity;
  const badSlots = slots?.filter((v, i) => [...v].some((c) => isDigit(c) !== PARTS[i].digits)).length ?? Infinity;
  // Both readings can fit a 21-character number. Trust the one that blames fewer parts:
  // in L1711OMH… the real fault is one letter O, not a short code beside a long one.
  if (runs && badRuns < badSlots) {
    PARTS.forEach((part, i) => {
      const value = runs[i];
      const wrong = value.length !== part.size;
      result.segments.push({ key: part.key, text: value, bad: wrong });
      if (!wrong) return;
      result.errors.push(value.length === 0
        ? "The first letter is missing. A CIN starts with L (listed) or U (unlisted)."
        : `${part.label} must be ${plural(part.size, part.digits ? "digit" : "letter")}. “${value}” has ${value.length}.`);
    });
    if (text.length !== 21) result.errors.push(`${plural(text.length, "character")} in total. A CIN has 21.`);
  } else if (slots) {
    PARTS.forEach((part, i) => {
      const at = [...slots[i]].findIndex((c) => isDigit(c) !== part.digits);
      result.segments.push({ key: part.key, text: slots[i], bad: at >= 0 });
      if (at < 0) return;
      const c = slots[i][at];
      result.errors.push(`${part.label} must be ${part.digits ? "digits" : "letters"} only. ` +
        `Character ${part.start + at + 1} is the ${isDigit(c) ? "digit" : "letter"} “${c}”.`);
    });
  } else {
    result.errors.push(`Has ${plural(text.length, "character")}. A CIN has 21.`);
    return;
  }

  const seg = Object.fromEntries(result.segments.map((s) => [s.key, s]));
  const fail = (key, message) => { seg[key].bad = true; result.errors.push(message); };

  if (!seg.listing.bad) {
    if (seg.listing.text === "L") result.listing = "Listed";
    else if (seg.listing.text === "U") result.listing = "Unlisted";
    else fail("listing", `Starts with “${seg.listing.text}”. A CIN starts with L (listed) or U (unlisted).`);
  }
  const state = STATES[seg.state.text];
  if (!seg.state.bad) {
    if (state) result.state = { code: seg.state.text, ...state };
    else fail("state", `“${seg.state.text}” is not a state code used in CINs.` +
      (STATE_HINTS[seg.state.text] ? ` ${STATE_HINTS[seg.state.text]}` : ""));
  }
  if (!seg.year.bad) {
    const y = Number(seg.year.text);
    if (y > thisYear) fail("year", `Year ${seg.year.text} is in the future.`);
    else if (y < FIRST_YEAR) fail("year", `Year ${seg.year.text} is too early. India began registering companies in ${FIRST_YEAR}.`);
    else result.year = y;
  }
  const type = COMPANY_TYPES[seg.type.text];
  if (!seg.type.bad) {
    if (type) result.type = { code: seg.type.text, ...type };
    else fail("type", `“${seg.type.text}” is not a company type code.` +
      (TYPE_FIXES[seg.type.text] ? ` Did you mean ${TYPE_FIXES[seg.type.text]}?` : ""));
  }
  if (!seg.number.bad && /^0+$/.test(seg.number.text)) fail("number", "The registration number cannot be all zeros.");

  // Contradictions between parts: the format is right, so warn instead of failing.
  if (result.listing === "Listed" && type?.closely) {
    result.warnings.push(`Starts with L (listed), but ${type.name.toLowerCase()} shares are not normally listed. Check the source.`);
  }
  if (state?.from && result.year && result.year < state.from) {
    result.warnings.push(`Code ${seg.state.text} (${state.office}) was first used in ${state.from}, but the year here is ${result.year}.`);
  }
}

// Offers a correction only when swapping look-alikes gives a number that passes every check.
function suggest(text, kind, year) {
  let fixed = null;
  const swap = (c, digits) => (digits ? TO_DIGIT[c] : TO_LETTER[c]) ?? c;
  if (kind === "company" && text.length === 21) {
    fixed = PARTS.map((p) => {
      const part = text.slice(p.start, p.start + p.size);
      if (p.key === "listing") return part === "1" ? "L" : part;
      const swapped = [...part].map((c) => swap(c, p.digits)).join("");
      return p.key === "type" ? TYPE_FIXES[swapped] ?? swapped : swapped;
    }).join("");
  } else if (kind === "llp" && text.length === 7) {
    fixed = [...text].map((c, i) => swap(c, i > 2)).join("");
  }
  if (!fixed || fixed === text) return null;
  const again = checkIdentifier(fixed, { year });
  return again.status === "valid" ? again.id : null;
}
