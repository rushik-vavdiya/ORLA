/** Minimal RFC 4180 CSV reader/writer: quotes, escaped quotes, CRLF, BOM, newlines inside cells. */

export function detectDelimiter(text) {
  const first = text.slice(0, text.search(/\r?\n/) === -1 ? undefined : text.search(/\r?\n/));
  const counts = [",", ";", "\t"].map((d) => [d, first.split(d).length - 1]);
  return counts.sort((a, b) => b[1] - a[1])[0][1] ? counts[0][0] : ",";
}

/** @returns {string[][]} rows of cells. Throws on an unterminated quote. */
export function parseCsv(input, delimiter) {
  const text = input.replace(/^\uFEFF/, "");
  const d = delimiter ?? detectDelimiter(text);
  const rows = [];
  let row = [], cell = "", q = false, i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i += 2; continue; } q = false; i++; continue; }
      cell += ch; i++; continue;
    }
    if (ch === '"' && cell === "") { q = true; i++; continue; }
    if (ch === d) { row.push(cell); cell = ""; i++; continue; }
    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = ""; i++;
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = []; continue;
    }
    cell += ch; i++;
  }
  if (q) throw new Error("The file has an unclosed quote");
  if (cell !== "" || row.length) { row.push(cell); if (row.length > 1 || row[0] !== "") rows.push(row); }
  return rows;
}

/** A cell that starts with = + - @ is prefixed with ' so spreadsheets never run it as a formula. */
export function cell(v) {
  let s = v == null ? "" : v instanceof Date ? v.toISOString() : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const line = (vals) => vals.map(cell).join(",") + "\r\n";
