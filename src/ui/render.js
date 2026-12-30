// Builds page elements from result objects. Pasted text only ever goes in through
// textContent, so it can never run as HTML.
import { describe } from "../core/describe.js";

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") node.className = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (value !== null && value !== undefined && value !== false) node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.filter((c) => c !== null && c !== ""));
  return node;
}

const shorten = (text) => (text.length > 60 ? `${text.slice(0, 60)}…` : text);

function numberView(row) {
  if (!row.segments.length) return el("span", { class: "id plain" }, shorten(row.id || row.raw));
  const parts = row.segments.filter((s) => s.text).map((s) =>
    el("span", { "data-part": s.key, class: s.bad ? "bad" : "" }, shorten(s.text)));
  if (row.kind === "llp") parts.splice(1, 0, "-");
  return el("span", { class: "id" }, ...parts);
}

const dataCell = (label, value, detail) => el("td", { role: "cell", "data-label": label },
  el("span", { class: value.startsWith("Not ") ? "quiet" : "" }, value), detail ? el("small", {}, detail) : null);

export function rowView(row, onFix) {
  const d = describe(row);
  const first = el("td", { role: "cell", class: "main" },
    el("span", { class: "meta" }, el("span", { class: "status" }, d.status),
      d.kind === "Unknown" ? `Line ${row.line}` : `${d.kind}, line ${row.line}`),
    numberView(row));
  if (row.status !== "invalid" && row.warnings.length) first.append(el("p", { class: "warn" }, row.warnings.join(" ")));
  if (d.notes.length) first.append(el("p", { class: "note" }, d.notes.join(" ")));

  const tr = el("tr", { role: "row", "data-status": row.status }, first);
  if (row.status === "invalid") {
    const cell = el("td", { role: "cell", colspan: 4, class: "why" },
      el("ul", {}, ...row.errors.map((e) => el("li", {}, e))));
    if (row.suggestion) {
      cell.append(el("p", { class: "fix" }, "Did you mean ", el("span", { class: "id plain" }, row.suggestion), "? ",
        el("button", { type: "button", onclick: () => onFix(row) }, "Use this")));
    }
    // What could still be read from a broken number.
    const read = [d.type, d.listing, d.state, d.year].filter(Boolean);
    if (read.length) cell.append(el("p", { class: "note" }, `Still readable: ${read.join(", ")}.`));
    tr.append(cell);
  } else {
    tr.append(dataCell("Type", d.type, d.typeDetail), dataCell("Listing", d.listing),
      dataCell("State", d.state, d.stateDetail), dataCell("Incorporated", d.year));
  }
  return tr;
}

export function codeList(target, codes) {
  target.replaceChildren(...Object.entries(codes).map(([code, c]) =>
    el("div", {}, el("dt", {}, code), el("dd", {}, [c.name, c.detail ?? c.office].filter(Boolean).join(", ")))));
}
