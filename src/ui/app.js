// Connects the page to the checker: reads the box, calls checkList, draws the result.
import { checkList } from "../core/list.js";
import { toCsv, toTabs } from "../core/describe.js";
import { STATES, COMPANY_TYPES } from "../data/codes.js";
import { el, rowView, codeList } from "./render.js";

const PAGE = 100; // rows drawn at a time, so a 20,000-line list does not freeze a phone
const SAMPLE = `L17110MH1973PLC019786
U72900KA2010PTC086596
ACC-0023
L1711OMH1973PLC019786
U74999ZZ2018OPC330012
L17110MH1973PLC01978`;

const $ = (id) => document.getElementById(id);
const state = { result: null, filter: "all", shown: PAGE };
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

function run({ jump = false } = {}) {
  const text = $("input").value;
  updateBox();
  if (!text.trim()) {
    hideResults();
    say("Paste at least one CIN or LLPIN first, or try the example list.");
    $("input").focus();
    return;
  }
  const result = checkList(text);
  if (!result.rows.length) {
    hideResults();
    say("There is only a heading here. Paste the numbers below it too.");
    return;
  }
  say("");
  Object.assign(state, { result, shown: PAGE });
  if (state.filter !== "all" && !result.counts[state.filter]) state.filter = "all";
  draw();
  if (jump) {
    $("results").focus({ preventScroll: true });
    $("results").scrollIntoView({ block: "start" });
  }
}

function hideResults() {
  state.result = null;
  $("results").hidden = true;
}

function say(message) {
  $("message").textContent = message;
  $("input").toggleAttribute("aria-invalid", Boolean(message));
}

function updateBox() {
  const lines = $("input").value.split("\n").filter((l) => l.trim()).length;
  $("line-count").textContent = lines ? plural(lines, "line") : "";
  $("clear").hidden = !$("input").value;
}

const visibleRows = () => state.result.rows.filter((r) => state.filter === "all" || r.status === state.filter);

function draw() {
  const { counts, duplicates, skippedHeadings, leftOut } = state.result;
  const good = counts.valid + counts.check;
  $("results").hidden = false;
  $("summary").textContent = counts.invalid === 0
    ? (counts.all === 1 ? "This number is valid" : `All ${counts.all.toLocaleString("en-IN")} numbers are valid`)
    : good === 0 && counts.all === 1 ? "This number is not valid"
    : `${good.toLocaleString("en-IN")} of ${plural(counts.all, "number")} ${good === 1 ? "is" : "are"} valid`;
  $("summary-note").textContent = [
    duplicates && `${plural(duplicates, "repeat")} in the list.`,
    skippedHeadings && `Skipped ${plural(skippedHeadings, "heading line")}.`,
    leftOut && `Checked the first ${counts.all.toLocaleString("en-IN")}. ${plural(leftOut, "more number")} left out: check those in a second batch.`,
  ].filter(Boolean).join(" ");

  const filters = [["all", "All"], ["valid", "Valid"], ["check", "Unusual"], ["invalid", "Not valid"]];
  $("filters").replaceChildren(...filters.filter(([key]) => key === "all" || counts[key]).map(([key, label]) =>
    el("button", {
      type: "button", "data-status": key, "aria-pressed": String(state.filter === key),
      onclick: () => {
        Object.assign(state, { filter: key, shown: PAGE });
        draw();
        $("filters").querySelector(`[data-status=${key}]`).focus();
      },
    }, `${label} `, el("b", {}, counts[key].toLocaleString("en-IN")))));

  const rows = visibleRows();
  $("rows").replaceChildren(...rows.slice(0, state.shown).map((row) => rowView(row, applyFix)));
  const left = rows.length - state.shown;
  $("more").hidden = left <= 0;
  $("more").textContent = `Show ${Math.min(PAGE, left)} more of ${left.toLocaleString("en-IN")}`;
}

function applyFix(row) {
  const lines = $("input").value.split(/\r\n|\r|\n|\u2028|\u2029/);
  // A function replacement keeps "$" in pasted text from being treated as a pattern.
  lines[row.line - 1] = lines[row.line - 1].replace(row.raw, () => row.suggestion);
  $("input").value = lines.join("\n");
  run();
  $("results").focus({ preventScroll: true });
}

let timer;
$("input").addEventListener("input", (event) => {
  updateBox();
  say("");
  clearTimeout(timer);
  if (!$("input").value.trim()) return hideResults();
  // A paste is a finished thought, so check at once. Typing is not, so wait for the
  // button the first time and only then keep results up to date.
  if (event.inputType === "insertFromPaste") run();
  else if (state.result) timer = setTimeout(run, 400);
});
$("input").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run({ jump: true }); }
});
$("form").addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(timer); run({ jump: true }); });
$("sample").addEventListener("click", () => { $("input").value = SAMPLE; run({ jump: true }); });
$("clear").addEventListener("click", () => {
  clearTimeout(timer);
  $("input").value = "";
  say("");
  hideResults();
  updateBox();
  $("input").focus();
});
$("more").addEventListener("click", () => {
  const firstNew = state.shown;
  state.shown += PAGE;
  draw();
  const next = $("rows").children[firstNew];
  next?.setAttribute("tabindex", "-1");
  next?.focus({ preventScroll: true });
});
$("download").addEventListener("click", () => {
  const blob = new Blob(["\uFEFF", toCsv(visibleRows())], { type: "text/csv;charset=utf-8" });
  const link = el("a", { href: URL.createObjectURL(blob), download: "cin-check.csv" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
$("copy").addEventListener("click", async () => {
  let done = "Copied";
  try { await navigator.clipboard.writeText(toTabs(visibleRows())); } catch { done = "Copy blocked. Use Download."; }
  $("copy").textContent = done;
  setTimeout(() => { $("copy").textContent = "Copy for Excel"; }, 2000);
});

codeList($("type-codes"), COMPANY_TYPES);
codeList($("state-codes"), STATES);
updateBox();
