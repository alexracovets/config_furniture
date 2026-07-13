/**
 * One-off generator: IMPLEMENTATION.PLAN.md → IMPLEMENTATION.PLAN.pdf
 * Run: node scripts/generate-plan-pdf.mjs
 */
import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const mdPath = path.join(root, "IMPLEMENTATION.PLAN.md");
const outPath = path.join(root, "IMPLEMENTATION.PLAN.pdf");
const fontRegular = "C:/Windows/Fonts/arial.ttf";
const fontBold = "C:/Windows/Fonts/arialbd.ttf";

const md = fs.readFileSync(mdPath, "utf8");
const lines = md.split(/\r?\n/);

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 48, bottom: 48, left: 48, right: 48 },
  info: {
    Title: "3D Cabinet Configurator — План реалізації",
    Author: "config_furniture",
  },
});

doc.pipe(fs.createWriteStream(outPath));
doc.registerFont("Body", fontRegular);
doc.registerFont("Bold", fontBold);

function ensureSpace(h = 14) {
  if (doc.y + h > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
  }
}

function drawHr() {
  ensureSpace(12);
  doc
    .moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .strokeColor("#cccccc")
    .lineWidth(0.5)
    .stroke();
  doc.moveDown(0.6);
}

for (const raw of lines) {
  const line = raw.replace(/\t/g, "  ");

  if (line.startsWith("# ")) {
    ensureSpace(36);
    doc.font("Bold").fontSize(18).fillColor("#111111").text(line.slice(2), {
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
    });
    doc.moveDown(0.4);
    continue;
  }

  if (line.startsWith("## ")) {
    ensureSpace(28);
    doc.moveDown(0.3);
    doc.font("Bold").fontSize(14).fillColor("#111111").text(line.slice(3));
    doc.moveDown(0.25);
    continue;
  }

  if (line.startsWith("### ")) {
    ensureSpace(22);
    doc.moveDown(0.2);
    doc.font("Bold").fontSize(12).fillColor("#222222").text(line.slice(4));
    doc.moveDown(0.15);
    continue;
  }

  if (line.trim() === "---") {
    drawHr();
    continue;
  }

  if (line.startsWith("```")) {
    // skip fence; code blocks rendered as monospace paragraphs between fences
    continue;
  }

  if (line.startsWith("|") && line.includes("|")) {
    // simple table row as plain text
    const cells = line
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);
    if (cells.every((c) => /^[-:]+$/.test(c))) continue;
    ensureSpace(14);
    doc
      .font("Body")
      .fontSize(9)
      .fillColor("#333333")
      .text(cells.join("  ·  "), {
        width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
      });
    continue;
  }

  if (/^\s*-\s+\[[ xX]\]\s+/.test(line)) {
    const text = line.replace(/^\s*-\s+\[[ xX]\]\s+/, "☐ ");
    ensureSpace(14);
    doc
      .font("Body")
      .fontSize(10)
      .fillColor("#222222")
      .text(text, {
        width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
        indent: 8,
      });
    continue;
  }

  if (/^\s*-\s+/.test(line)) {
    const text = line.replace(/^\s*-\s+/, "• ");
    ensureSpace(14);
    doc
      .font("Body")
      .fontSize(10)
      .fillColor("#222222")
      .text(text, {
        width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
        indent: 8,
      });
    continue;
  }

  if (/^\d+\.\s+/.test(line.trim())) {
    ensureSpace(14);
    doc
      .font("Body")
      .fontSize(10)
      .fillColor("#222222")
      .text(line.trim(), {
        width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
        indent: 8,
      });
    continue;
  }

  if (line.trim() === "") {
    doc.moveDown(0.25);
    continue;
  }

  // strip simple markdown bold/code for readability
  const cleaned = line
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1");

  ensureSpace(14);
  doc
    .font("Body")
    .fontSize(10)
    .fillColor("#222222")
    .text(cleaned, {
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
      align: "left",
    });
}

doc.end();
console.log("Wrote", outPath);
