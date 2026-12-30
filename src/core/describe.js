// The words shown for a result. The page and the CSV both use this, so they cannot disagree.
export const STATUS_LABEL = { valid: "Valid", check: "Valid, but unusual", invalid: "Not valid" };
export const KIND_LABEL = { company: "Company", llp: "LLP", unknown: "Unknown" };

export function describe(row) {
  const llp = row.kind === "llp";
  const ok = row.status !== "invalid";
  const missing = llp && ok ? "Not in an LLPIN" : "";
  return {
    status: STATUS_LABEL[row.status],
    kind: KIND_LABEL[row.kind],
    type: llp ? (ok ? "Limited liability partnership" : "") : row.type?.name ?? "",
    typeDetail: row.type?.detail ?? "",
    listing: llp && ok ? "Not applicable" : row.listing ?? "",
    state: row.state?.name ?? missing,
    stateDetail: row.state?.office ?? "",
    year: row.year ? String(row.year) : missing,
    reasons: [...row.errors, ...row.warnings],
    notes: [...row.notes, ...(row.duplicateOf ? [`Repeats line ${row.duplicateOf}.`] : [])],
  };
}

const COLUMNS = ["Line", "Number", "Result", "What is wrong", "Company or LLP", "Company type",
  "Listed or unlisted", "State", "Year of incorporation", "Notes"];

function table(rows) {
  const join = (a, b) => (b ? `${a} (${b})` : a);
  const body = rows.map((row) => {
    const d = describe(row);
    return [row.line, row.id, d.status, d.reasons.join(" "), d.kind, join(d.type, d.typeDetail),
      d.listing, join(d.state, d.stateDetail), d.year, d.notes.join(" ")];
  });
  // A leading ' stops Excel running pasted text as a formula.
  return [COLUMNS, ...body].map((r) => r.map((v) => String(v).replace(/^(?=[=+\-@\t\r])/, "'")));
}

const quote = (text) => (/[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);

export const toCsv = (rows) => table(rows).map((r) => r.map(quote).join(",")).join("\r\n");
export const toTabs = (rows) => table(rows).map((r) => r.map((v) => v.replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n");
