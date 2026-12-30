import test from "node:test";
import assert from "node:assert/strict";
import { checkIdentifier, currentYearInIndia } from "../src/core/check.js";
import { checkList } from "../src/core/list.js";
import { describe, toCsv } from "../src/core/describe.js";

const check = (s) => checkIdentifier(s, { year: 2026 });
const RIL = "L17110MH1973PLC019786";

test("decodes the CIN from the brief", () => {
  const r = check(RIL);
  assert.equal(r.status, "valid");
  assert.equal(r.listing, "Listed");
  assert.equal(r.state.name, "Maharashtra");
  assert.equal(r.year, 1973);
  assert.equal(r.type.name, "Public limited company");
});

test("decodes a private company and real LLPINs", () => {
  assert.equal(check("U72900KA2010PTC086596").type.code, "PTC");
  for (const id of ["AAA-1234", "ACC-0023", "ACB-4473"]) {
    const r = check(id);
    assert.equal(r.status, "valid");
    assert.equal(r.kind, "llp");
    assert.equal(describe(r).year, "Not in an LLPIN");
  }
});

test("accepts harmless differences and says so", () => {
  for (const s of [RIL.toLowerCase(), "L17110 MH 1973 PLC 019786", "L17110-MH-1973-PLC-019786", "Ｌ17110MH1973PLC019786"]) {
    assert.equal(check(s).id, RIL, s);
    assert.equal(check(s).status, "valid", s);
  }
  assert.equal(check("aaa1234").id, "AAA-1234");
  assert.ok(check("aaa1234").notes.length);
});

const broken = [
  ["L17110MH1973PLC01978", /Registration number must be 6 digits.*has 5/],
  ["L1711MH1973PLC019786", /Industry code must be 5 digits.*has 4/],
  ["17110MH1973PLC019786", /first letter is missing/],
  ["L17110MH1973PLC0197866", /22 characters/],
  ["X17110MH1973PLC019786", /starts with L/],
  ["L17110ZZ1973PLC019786", /“ZZ” is not a state code/],
  ["L17110UK1973PLC019786", /UR or UT/],
  ["L17110MH2027PLC019786", /future/],
  ["L17110MH1799PLC019786", /too early/],
  ["L17110MH1973XYZ019786", /“XYZ” is not a company type/],
  ["L17110MH1973PLC000000", /all zeros/],
  ["L1711OMH1973PLC019786", /Character 6 is the letter “O”/],
  ["LI7110MH1973PLC019786", /./],
  ["L17110МH1973PLC019786", /not an English letter/],
  ["AAA-123", /4 digits/],
  ["AA-1234", /3 letters/],
  ["AAAA-1234", /3 letters/],
  ["ABCDE1234F", /PAN/],
  ["27ABCDE1234F1Z5", /GSTIN/],
  ["03287473", /DIN/],
  ["F01234", /FCRN/],
  ["hello", /Not a CIN or an LLPIN/],
];
for (const [input, reason] of broken) {
  test(`explains what is wrong with ${input}`, () => {
    const r = check(input);
    assert.equal(r.status, "invalid");
    assert.match(r.errors.join(" "), reason);
  });
}

test("suggests a fix only when the fix passes", () => {
  assert.equal(check("L1711OMH1973PLC019786").suggestion, RIL);
  assert.equal(check("LI7110MH1973PLC019786").suggestion, RIL);
  assert.equal(check("U72900KA2010PVT086596").suggestion, "U72900KA2010PTC086596");
  assert.equal(check("AAA-12O4").suggestion, "AAA-1204");
  assert.equal(check("L17110ZZ1973PLC019786").suggestion, null);
});

test("flags contradictions without calling them invalid", () => {
  assert.equal(check("L72900KA2010PTC086596").status, "check");
  assert.equal(check("U72900DC2015PTC086596").status, "check");
  assert.equal(check("U72900DC2026PTC086596").status, "valid");
});

test("ROC office codes map to their state", () => {
  assert.equal(check("U72900PN2010PTC136596").state.name, "Maharashtra");
  assert.equal(check("U72900TZ2010PTC016596").state.name, "Tamil Nadu");
});

test("year rolls over on India time", () => {
  assert.equal(currentYearInIndia(new Date("2026-12-31T19:00:00Z")), 2027);
});

test("reads messy lists", () => {
  const { rows, skippedHeadings } = checkList(
    `CIN\r\n1. ${RIL}\n\n  CIN: ${RIL},\nReliance Industries\t${RIL}\n${RIL}, AAA-1234\n${RIL} AAA-1234\n"AAB-1234"`, { year: 2026 });
  assert.equal(skippedHeadings, 1);
  assert.deepEqual(rows.map((r) => r.id), [RIL, RIL, RIL, RIL, "AAA-1234", RIL, "AAA-1234", "AAB-1234"]);
  assert.equal(rows[0].line, 2);
  assert.equal(rows[1].duplicateOf, 2);
});

test("a broken number beside a good one is still reported", () => {
  const { counts } = checkList(`${RIL}, L17110MH1973PLC01978\n${RIL} L17110MH1973PLC01978`, { year: 2026 });
  assert.ok(counts.invalid >= 2);
});

test("empty input gives no rows", () => {
  assert.equal(checkList(" \n\t\n").rows.length, 0);
});

test("long input stays fast and says what was left out", () => {
  const t = performance.now();
  const r = checkList(Array(20005).fill(RIL).join("\n"), { year: 2026 });
  assert.equal(r.rows.length, 20000);
  assert.equal(r.leftOut, 5);
  assert.ok(performance.now() - t < 3000);
});

test("CSV escapes quotes and formulas", () => {
  const csv = toCsv(checkList('=HYPERLINK("x")', { year: 2026 }).rows);
  assert.ok(!/,=HYPER/.test(csv) && !/,"=HYPER/.test(csv));
});

test("text that is not an attempt at a CIN is not called a company", () => {
  assert.equal(check("<img src=x onerror=alert(1)>").kind, "unknown");
  assert.equal(check("A".repeat(5000)).kind, "unknown");
  assert.deepEqual(check("AAA-123").notes, []);
});

test("one letter O blames one part, not its neighbour", () => {
  const r = check("L1711OMH1973PLC019786");
  assert.deepEqual(r.segments.filter((s) => s.bad).map((s) => s.key), ["industry"]);
});
