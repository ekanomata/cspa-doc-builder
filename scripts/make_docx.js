#!/usr/bin/env node
/*
 * make_docx.js — Markdown -> full CSPA documentation as an editable Word .docx.
 *
 * Emits the WHOLE written CSPA pack (sections 1.1–1.4, field mapping, tables,
 * quotes, data caveats) plus the source-map appendix — styled white/red/black —
 * so it can be filled into / mirror the CSPA template.
 *
 * Usage:
 *   node make_docx.js <content.md> <out.docx> [sources.json] [flags]
 * Flags: --company "UOL" --title "CSPA Detail Pack"
 *        --brand "HUAWEI CLOUD · LATAM"
 *        --subtitle "Customer Business · Financial · Strategy · IT & AI Analysis"
 *        --date "19 Nov 2026"
 *
 * Palette fixed: white bg, red #C8102E details, black #111111 lettering.
 * (PDF builder: make_pdf.js · deck builder: make_pptx.js — all three coexist.)
 */
const fs = require('fs');
const path = require('path');

let D;
try { D = require('docx'); }
catch (e) {
  const skillDir = path.resolve(__dirname, '..');
  D = require(path.join(skillDir, 'node_modules', 'docx'));
}
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, BorderStyle, AlignmentType, ShadingType, Footer, PageNumber, PageBreak
} = D;

// ---------- args ----------
const argv = process.argv.slice(2);
if (!argv.length || argv[0] === '--help' || argv[0] === '-h') {
  console.log('Usage: node make_docx.js <content.md> <out.docx> [sources.json] [--company X] [--title X] [--brand X] [--subtitle X] [--date X]');
  process.exit(0);
}
const flags = {}; const pos = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) flags[argv[i].slice(2)] = argv[++i];
  else pos.push(argv[i]);
}
const SRC = pos[0], OUT = pos[1], SOURCES = pos[2];
if (!SRC || !OUT) { console.error('Error: need <content.md> and <out.docx>'); process.exit(1); }
const md = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');

let company = flags.company;
if (!company) { const m = md.match(/^#\s+(.+)$/m); company = m ? m[1].trim() : 'Customer'; }
const BRAND = flags.brand || 'HUAWEI CLOUD · LATAM';
const TITLE = flags.title || 'CSPA Detail Pack';
const SUBTITLE = flags.subtitle || 'Customer Business · Financial · Strategy · IT & AI Analysis';
const DATE = flags.date || new Date().toISOString().slice(0, 10);

const RED = 'C8102E', BLACK = '111111', SUB = '6B7280', LINE = 'DDDDDD', SOFT = 'F5F5F5', WHITE = 'FFFFFF';
const FONT = 'Arial';
const CONTENT_W = 9026; // twips (A4 minus 1" margins)

function stripMarks(t) { return t.replace(/\*\*/g, '').replace(/`/g, ''); }

// inline **bold** and `code` -> TextRun[]
function inlineRuns(str, opts = {}) {
  const size = opts.size || 20, color = opts.color || BLACK;
  const parts = String(str).split('**');
  const out = [];
  parts.forEach((seg, i) => {
    const txt = seg.replace(/`/g, '');
    if (txt === '') return;
    out.push(new TextRun({ text: txt, bold: i % 2 === 1 || !!opts.bold, color, size, italics: !!opts.italics, font: FONT }));
  });
  if (!out.length) out.push(new TextRun({ text: '', size, font: FONT }));
  return out;
}

// ---------- markdown -> docx blocks ----------
const children = [];
let firstH1 = true;

function addHeading(text, level) {
  const t = stripMarks(text);
  if (level === 1) children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 300, after: 160 }, children: [new TextRun({ text: t, bold: true, color: BLACK, size: 40, font: FONT })] }));
  else if (level === 2) children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 280, after: 120 }, border: { bottom: { color: RED, style: BorderStyle.SINGLE, size: 8, space: 2 } }, children: [new TextRun({ text: t, bold: true, color: BLACK, size: 30, font: FONT })] }));
  else if (level === 3) children.push(new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 200, after: 80 }, children: [new TextRun({ text: t, bold: true, color: RED, size: 24, font: FONT })] }));
  else children.push(new Paragraph({ heading: HeadingLevel.HEADING_4, spacing: { before: 160, after: 60 }, children: [new TextRun({ text: t, bold: true, color: BLACK, size: 22, font: FONT })] }));
}
function addParagraph(text) {
  children.push(new Paragraph({ spacing: { after: 120 }, children: inlineRuns(text, { size: 20 }) }));
}
function addBullet(text) {
  children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 70 }, children: inlineRuns(text, { size: 20 }) }));
}
function addQuote(text) {
  children.push(new Paragraph({
    spacing: { before: 80, after: 120 },
    shading: { type: ShadingType.CLEAR, fill: SOFT },
    border: { left: { color: RED, style: BorderStyle.SINGLE, size: 18, space: 8 } },
    children: inlineRuns(text, { size: 19, italics: true, color: '333333' })
  }));
}
function cellBorder() { return { style: BorderStyle.SINGLE, size: 4, color: LINE }; }
function addTable(block) {
  const rows = block.filter(l => !(/^\|?[\s:\-|]+\|?$/.test(l) && l.includes('-')))
    .map(l => { let s = l.trim(); if (s.startsWith('|')) s = s.slice(1); if (s.endsWith('|')) s = s.slice(0, -1); return s.split('|').map(c => c.trim()); });
  if (!rows.length) return;
  const ncol = Math.max(...rows.map(r => r.length));
  // width heuristic
  const minw = [], maxlen = [];
  for (let c = 0; c < ncol; c++) {
    let mx = 4, mw = 3;
    rows.forEach(r => { const t = stripMarks(r[c] || ''); mx = Math.max(mx, t.length); t.split(/[\s\/]+/).forEach(w => { if (w.length > mw) mw = w.length; }); });
    minw.push(mw * 8 * 0.62 + 10); maxlen.push(mx);
  }
  const sumMin = minw.reduce((a, b) => a + b, 0);
  let widths;
  if (sumMin >= 1) { const extra = Math.max(0, CONTENT_W - sumMin); const tot = maxlen.reduce((a, b) => a + b, 0) || 1; widths = minw.map((v, i) => v + extra * (maxlen[i] / tot)); }
  else widths = minw;
  const totW = widths.reduce((a, b) => a + b, 0);
  const colW = widths.map(w => Math.round(w / totW * CONTENT_W));
  const header = rows[0], body = rows.slice(1);
  const trs = [];
  trs.push(new TableRow({
    tableHeader: true,
    children: header.map((cell, c) => new TableCell({
      width: { size: colW[c], type: WidthType.DXA },
      shading: { type: ShadingType.CLEAR, fill: BLACK },
      borders: { top: cellBorder(), bottom: cellBorder(), left: cellBorder(), right: cellBorder() },
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      children: [new Paragraph({ children: [new TextRun({ text: stripMarks(cell || ''), bold: true, color: WHITE, size: 17, font: FONT })] })]
    }))
  }));
  body.forEach((r, ri) => {
    trs.push(new TableRow({
      children: r.map((cell, c) => new TableCell({
        width: { size: colW[c], type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: ri % 2 ? SOFT : WHITE },
        borders: { top: cellBorder(), bottom: cellBorder(), left: cellBorder(), right: cellBorder() },
        margins: { top: 40, bottom: 40, left: 80, right: 80 },
        children: inlineRuns(cell || '', { size: 17 }).map(rt => rt) // TextRun[] directly is allowed in Paragraph children
          .length ? [new Paragraph({ children: inlineRuns(cell || '', { size: 17 }) })] : [new Paragraph({ children: [] })]
      }))
    }));
  });
  children.push(new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: colW, rows: trs, borders: { top: cellBorder(), bottom: cellBorder(), left: cellBorder(), right: cellBorder(), insideHorizontal: cellBorder(), insideVertical: cellBorder() } }));
  children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
}

// parse body
const lines = md.split('\n');
let i = 0;
while (i < lines.length) {
  const t = lines[i].trim();
  if (t === '') { i++; continue; }
  if (/^# /.test(t)) { if (firstH1) { firstH1 = false; i++; continue; } addHeading(t.slice(2), 1); i++; continue; }
  if (/^#### /.test(t)) { addHeading(t.slice(5), 4); i++; continue; }
  if (/^### /.test(t)) { if (!/^###\s+Supporting content/i.test(t)) addHeading(t.slice(4), 3); i++; continue; }
  if (/^## /.test(t)) { addHeading(t.slice(3), 2); i++; continue; }
  if (/^> /.test(t)) { addQuote(t.slice(2)); i++; continue; }
  if (t === '---') { i++; continue; }
  if (t.startsWith('|')) { const block = []; while (i < lines.length && lines[i].trim().startsWith('|')) { block.push(lines[i]); i++; } addTable(block); continue; }
  if (/^[-*] /.test(t)) { addBullet(t.slice(2)); i++; continue; }
  if (/^\d+\.\s/.test(t)) { const m = t.match(/^(\d+)\.\s(.*)$/); addBullet(m[1] + '. ' + m[2]); i++; continue; }
  let para = [t]; i++;
  while (i < lines.length) {
    const n = lines[i].trim();
    if (n === '' || n.startsWith('#') || n.startsWith('|') || n.startsWith('>') || n === '---' || /^[-*] /.test(n) || /^\d+\.\s/.test(n)) break;
    para.push(n); i++;
  }
  addParagraph(para.join(' '));
}

// ---------- source map appendix ----------
let sources = null;
if (SOURCES && fs.existsSync(SOURCES)) { try { sources = JSON.parse(fs.readFileSync(SOURCES, 'utf8')); } catch (e) { console.error('WARN: bad sources JSON:', e.message); } }
if (Array.isArray(sources) && sources.length) {
  children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
  addHeading('Appendix — Source map: page headers → internet sources', 2);
  children.push(new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: 'Every content header in this document, with the internet source(s) behind it. Verify access dates before publishing.', italics: true, color: SUB, size: 18, font: FONT })] }));
  sources.forEach(e => {
    children.push(new Paragraph({ spacing: { before: 110, after: 20 }, children: [new TextRun({ text: e.header || e.page || e.h || '(untitled)', bold: true, color: BLACK, size: 19, font: FONT })] }));
    (e.links || e.sources || e.u || []).forEach(u => {
      children.push(new Paragraph({ spacing: { after: 10 }, indent: { left: 220 }, children: [new TextRun({ text: String(u), color: RED, size: 16, font: FONT })] }));
    });
    if (e.note) children.push(new Paragraph({ spacing: { after: 20 }, indent: { left: 220 }, children: [new TextRun({ text: e.note, color: SUB, size: 16, italics: true, font: FONT })] }));
  });
} else if (SOURCES) { console.error('WARN: sources file missing/empty; skipping source map:', SOURCES); }

// ---------- cover (prepended) ----------
const cover = [
  new Paragraph({ spacing: { before: 1200, after: 60 }, children: [new TextRun({ text: BRAND, bold: true, color: RED, size: 24, font: FONT, characterSpacing: 40 })] }),
  new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: String(company).toUpperCase(), bold: true, color: BLACK, size: 80, font: FONT })] }),
  new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: TITLE, bold: true, color: RED, size: 52, font: FONT })] }),
  new Paragraph({ spacing: { after: 260 }, border: { bottom: { color: RED, style: BorderStyle.SINGLE, size: 16, space: 1 } }, children: [] }),
  new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: SUBTITLE, color: BLACK, size: 24, font: FONT })] }),
  new Paragraph({ spacing: { after: 900 }, children: [new TextRun({ text: 'Supporting content for a Huawei Cloud LATAM CSPA detail pack', color: SUB, size: 20, font: FONT })] }),
  new Paragraph({ children: [new TextRun({ text: 'Prepared: ' + DATE, color: BLACK, size: 20, font: FONT })] }),
  new Paragraph({ children: [new TextRun({ text: 'Prepared for: ' + BRAND + ' CSPA', color: BLACK, size: 20, font: FONT })] }),
  new Paragraph({ spacing: { before: 160 }, children: [new TextRun({ text: 'Research dossier — drop-in content for CSPA sections 1.1–1.4. The CSPA template file itself is NOT modified. All figures dated and sourced; see the source map appendix and the data-caveats section.', italics: true, color: SUB, size: 17, font: FONT })] }),
  new Paragraph({ children: [new PageBreak()] })
];

// ---------- document ----------
const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: 20, color: BLACK } } } },
  sections: [{
    properties: { page: { margin: { top: 1134, bottom: 1134, left: 1440, right: 1440 } } },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.RIGHT,
          border: { top: { color: LINE, style: BorderStyle.SINGLE, size: 4, space: 4 } },
          children: [
            new TextRun({ text: `${company} — ${TITLE}  ·  ${BRAND}  ·  ${DATE}      `, color: SUB, size: 15, font: FONT }),
            new TextRun({ text: 'Page ', color: SUB, size: 15, font: FONT }),
            new TextRun({ children: [PageNumber.CURRENT], color: SUB, size: 15, font: FONT }),
            new TextRun({ text: ' of ', color: SUB, size: 15, font: FONT }),
            new TextRun({ children: [PageNumber.TOTAL_PAGES], color: SUB, size: 15, font: FONT })
          ]
        })]
      })
    },
    children: [...cover, ...children]
  }]
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync(OUT, buf);
  console.log('DOCX written:', OUT, '| bytes:', buf.length);
}).catch(e => { console.error(e); process.exit(1); });
