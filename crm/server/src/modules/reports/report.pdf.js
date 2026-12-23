import PDFDocument from "pdfkit";

const INK = "#171614", CLAY = "#9A4E32", STONE = "#8a8378", LINE = "#d9d2c5";
const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = (v) => (v == null ? "-" : typeof v === "number" ? v.toLocaleString("en-US") : String(v));

/** Renders a report as a plain, printable PDF (key figures, then the table). Resolves to a Buffer. */
export function reportPdf({ name, meta, rows, figures }, workspace = "ORLA CRM") {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: `${title(name)} report`, Producer: "ORLA CRM" } });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c)).on("end", () => resolve(Buffer.concat(chunks))).on("error", reject);

    doc.fillColor(CLAY).font("Helvetica-Bold").fontSize(9).text(workspace.toUpperCase(), { characterSpacing: 1.5 });
    doc.moveDown(0.3).fillColor(INK).font("Times-Roman").fontSize(26).text(`${title(name)} report`);
    doc.fillColor(STONE).font("Helvetica").fontSize(9).text(`${meta.from?.slice(0, 10)}  to  ${meta.to?.slice(0, 10)}`).moveDown(1.2);

    doc.fillColor(INK).font("Helvetica-Bold").fontSize(10).text("Key figures").moveDown(0.4);
    for (const f of figures) {
      doc.font("Helvetica").fontSize(10).fillColor(STONE).text(f.metric.replace(/([A-Z])/g, " $1").toLowerCase(), { continued: true, width: 300 }).fillColor(INK).text(`   ${fmt(f.value)}`);
    }
    if (rows?.length) {
      doc.moveDown(1).font("Helvetica-Bold").fontSize(10).fillColor(INK).text("Detail").moveDown(0.4);
      const cols = Object.keys(rows[0]).slice(0, 6);
      const w = (doc.page.width - 96) / cols.length;
      const line = (vals, bold) => {
        if (doc.y > doc.page.height - 70) doc.addPage();
        const y = doc.y;
        vals.forEach((v, i) => doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(8.5).fillColor(bold ? STONE : INK).text(bold ? String(v).toUpperCase() : fmt(v), 48 + i * w, y, { width: w - 6, lineBreak: false, ellipsis: true }));
        doc.y = y + 15;
        doc.moveTo(48, doc.y - 3).lineTo(doc.page.width - 48, doc.y - 3).strokeColor(LINE).lineWidth(0.5).stroke();
      };
      line(cols, true);
      for (const r of rows.slice(0, 500)) line(cols.map((c) => r[c]), false);
      if (rows.length > 500) doc.moveDown(0.5).fillColor(STONE).fontSize(8).text(`Showing 500 of ${rows.length} rows. Export CSV for the full set.`);
    }
    doc.end();
  });
}
