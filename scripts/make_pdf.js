#!/usr/bin/env node
/*
 * make_pdf.js — Markdown -> styled CSPA PDF.
 *
 * Usage:
 *   node make_pdf.js <content.md> <out.pdf> [sources.json] [flags]
 * Flags:
 *   --company "UOL" --title "CSPA Detail Pack"
 *   --brand "HUAWEI CLOUD · LATAM"
 *   --subtitle "Customer Business · Financial · Strategy · IT & AI Analysis"
 *   --date "19 Nov 2026"
 *
 * Palette is fixed: white bg, red #C8102E details, black #111111 lettering.
 */
const fs = require('fs');
const path = require('path');

// Resolve pdfkit from the skill dir even when invoked from elsewhere.
let PDFDocument;
try { PDFDocument = require('pdfkit'); }
catch (e) {
  const skillDir = path.resolve(__dirname, '..');
  PDFDocument = require(path.join(skillDir, 'node_modules', 'pdfkit'));
}

// ---------- args ----------
const argv = process.argv.slice(2);
if (!argv.length || argv[0] === '--help' || argv[0] === '-h') {
  console.log(`Usage: node make_pdf.js <content.md> <out.pdf> [sources.json] [--company X] [--title X] [--brand X] [--subtitle X] [--date X]`);
  process.exit(0);
}
const flags = {}; const pos = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { flags[argv[i].slice(2)] = argv[++i]; }
  else pos.push(argv[i]);
}
const SRC = pos[0], OUT = pos[1], SOURCES = pos[2];
if (!SRC || !OUT) { console.error('Error: need <content.md> and <out.pdf>'); process.exit(1); }

const md = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');

// derive company from first H1 if not given
let company = flags.company;
if (!company) {
  const m = md.match(/^#\s+(.+)$/m);
  company = m ? m[1].trim() : 'Customer';
}
const BRAND = flags.brand || 'HUAWEI CLOUD · LATAM';
const TITLE = flags.title || 'CSPA Detail Pack';
const SUBTITLE = flags.subtitle || 'Customer Business · Financial · Strategy · IT & AI Analysis';
const DATE = flags.date || new Date().toISOString().slice(0, 10);

const C = {
  navy: '#111111', accent: '#C8102E', teal: '#C8102E',
  gray: '#555B66', light: '#F5F5F5', line: '#DDDDDD', white: '#FFFFFF',
  text: '#111111', sub: '#6B7280'
};
const FONT = '/usr/share/fonts/truetype/dejavu/';
const doc = new PDFDocument({ size: 'A4', margins: { top: 64, bottom: 40, left: 54, right: 54 }, bufferPages: true, autoFirstPage: true });
doc.registerFont('R', FONT + 'DejaVuSans.ttf');
doc.registerFont('B', FONT + 'DejaVuSans-Bold.ttf');
doc.registerFont('I', FONT + 'DejaVuSans.ttf');       // no Oblique on this box
doc.registerFont('BI', FONT + 'DejaVuSans-Bold.ttf');
doc.pipe(fs.createWriteStream(OUT));

const M = doc.page.margins;
const W = doc.page.width - M.left - M.right;
const BOTTOM = doc.page.height - M.bottom - 20;

function clean(t) {
  return t.replace(/\*\*/g, '').replace(/`/g, '').replace(/⚠️/g, '⚠').replace(/️/g, '');
}
function paragraph(str, opts = {}) {
  const size = opts.size || 9.5, lineGap = 2, color = opts.color || C.text;
  const x = M.left + (opts.indent || 0);
  const w = W - (opts.indent || 0) - (opts.right || 0);
  const parts = str.split('**');
  doc.fontSize(size).fillColor(color);
  let cx = x, cy = doc.y;
  for (let i = 0; i < parts.length; i++) {
    let seg = parts[i].replace(/`/g, '');
    if (seg === '') continue;
    const f = (i % 2 === 1) ? 'B' : 'R';
    doc.font(f).fontSize(size);
    const words = seg.split(/(\s+)/);
    for (const word of words) {
      if (word === '') continue;
      // Ensure vertical room before drawing (covers first word of a line, not just wraps).
      if (word.trim() !== '' && cy + size > BOTTOM) { doc.addPage(); cy = M.top; cx = x; }
      const ww = doc.widthOfString(word);
      if (cx + ww > x + w && word.trim() !== '') {
        cx = x; cy += size + lineGap;
        if (cy + size > BOTTOM) { doc.addPage(); cy = M.top; }
      }
      doc.fillColor(color).text(word, cx, cy, { lineBreak: false });
      cx += ww;
    }
  }
  doc.y = cy + size + (opts.after || 4);
}
function bullet(str, marker, indent) {
  const x = M.left + indent;
  if (doc.y + 12 > BOTTOM) { doc.addPage(); doc.y = M.top; }
  doc.font('B').fontSize(9.5).fillColor(C.accent).text(marker, x, doc.y, { lineBreak: false });
  doc.x = x + 14;
  paragraph(str, { indent: indent + 14, after: 3 });
}
function heading(str, level) {
  let size, color = C.navy, sb = 10, sa = 4;
  if (level === 1) { size = 22; color = C.navy; sb = 6; sa = 6; }
  else if (level === 2) { size = 14.5; color = C.navy; sb = 14; sa = 5; }
  else if (level === 3) { size = 11.5; color = C.accent; sb = 10; sa = 3; }
  else { size = 10; color = C.teal; sb = 8; sa = 2; }
  if (doc.y + size + sb > BOTTOM) doc.addPage();
  doc.y += sb;
  if (level <= 2) {
    const y = doc.y;
    doc.save().fillColor(level === 2 ? C.accent : C.navy).rect(M.left, y + 2, 4, size + 2).fill().restore();
    doc.font('B').fontSize(size).fillColor(color).text(clean(str), M.left + 10, y);
  } else {
    doc.font('B').fontSize(size).fillColor(color).text(clean(str), M.left, doc.y);
  }
  doc.y += sa;
  if (level === 2) {
    const y = doc.y - 2;
    doc.save().strokeColor(C.line).lineWidth(0.7).moveTo(M.left, y).lineTo(M.left + W, y).stroke().restore();
    doc.y += 3;
  }
}
function hr() {
  if (doc.y + 10 > BOTTOM) doc.addPage();
  const y = doc.y + 4;
  doc.save().strokeColor(C.line).lineWidth(0.7).moveTo(M.left, y).lineTo(M.left + W, y).stroke().restore();
  doc.y = y + 6;
}
function quote(str) {
  const w = W - 14;
  const h = doc.font('I').fontSize(9.5).heightOfString(clean(str), { width: w });
  if (doc.y + h + 10 > BOTTOM) doc.addPage();
  const y = doc.y;
  doc.save().fillColor(C.light).rect(M.left, y, W, h + 10).fill().restore();
  doc.save().fillColor(C.accent).rect(M.left, y, 3, h + 10).fill().restore();
  doc.font('I').fontSize(9.5).fillColor(C.gray).text(clean(str), M.left + 10, y + 5, { width: w });
  doc.y = y + h + 12;
}

// ---------- table ----------
function parseRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map(c => c.trim());
}
function isSep(line) { return /^\|?[\s:\-|]+\|?$/.test(line) && line.includes('-'); }
function table(lines) {
  const rows = lines.filter(l => !isSep(l)).map(parseRow);
  if (!rows.length) return;
  const ncol = Math.max(...rows.map(r => r.length));
  const maxlen = [], minw = [];
  for (let c = 0; c < ncol; c++) {
    let mx = 4, mw = 3;
    rows.forEach(r => {
      const t = clean(r[c] || '');
      mx = Math.max(mx, t.length);
      t.split(/[\s\/]+/).forEach(word => { if (word.length > mw) mw = word.length; });
    });
    maxlen.push(mx);
    minw.push(mw * 8 * 0.62 + 10);
  }
  const sumMin = minw.reduce((a, b) => a + b, 0);
  let widths;
  if (sumMin >= W) widths = minw.map(v => v * W / sumMin);
  else {
    const extra = W - sumMin;
    const totalLen = maxlen.reduce((a, b) => a + b, 0) || 1;
    widths = minw.map((v, i) => v + extra * (maxlen[i] / totalLen));
  }
  const pad = 4, fs = 8, hfs = 8;
  const header = rows[0], body = rows.slice(1);
  const cellH = (text, w, font, size) => {
    doc.font(font).fontSize(size);
    return doc.heightOfString(clean(text || ''), { width: w - pad * 2 });
  };
  function drawRow(cells, isHeader, shade) {
    let rh = 0; const heights = [];
    for (let c = 0; c < ncol; c++) {
      const h = cellH(cells[c] || '', widths[c], isHeader ? 'B' : 'R', isHeader ? hfs : fs) + pad * 2;
      heights.push(h); rh = Math.max(rh, h);
    }
    if (doc.y + rh > BOTTOM) doc.addPage();
    let y = doc.y, x = M.left;
    if (isHeader) doc.save().fillColor(C.navy).rect(M.left, y, W, rh).fill().restore();
    else if (shade) doc.save().fillColor(C.light).rect(M.left, y, W, rh).fill().restore();
    x = M.left;
    for (let c = 0; c < ncol; c++) {
      const txt = clean(cells[c] || '');
      doc.font(isHeader ? 'B' : 'R').fontSize(isHeader ? hfs : fs)
        .fillColor(isHeader ? C.white : C.text)
        .text(txt, x + pad, y + pad, { width: widths[c] - pad * 2, height: rh - pad * 2 });
      x += widths[c];
    }
    doc.save().strokeColor(C.line).lineWidth(0.5);
    doc.moveTo(M.left, y).lineTo(M.left + W, y).stroke();
    doc.moveTo(M.left, y + rh).lineTo(M.left + W, y + rh).stroke();
    let gx = M.left;
    for (let c = 0; c < ncol; c++) { doc.moveTo(gx, y).lineTo(gx, y + rh).stroke(); gx += widths[c]; }
    doc.moveTo(M.left + W, y).lineTo(M.left + W, y + rh).stroke();
    doc.restore();
    doc.y = y + rh;
  }
  drawRow(header, true, false);
  body.forEach((r, i) => drawRow(r, false, i % 2 === 1));
  doc.y += 8;
}

// ---------- cover ----------
doc.save().fillColor(C.accent).rect(0, 0, doc.page.width, 10).fill().restore();
doc.save().fillColor(C.accent).rect(0, doc.page.height - 10, doc.page.width, 10).fill().restore();
doc.font('B').fontSize(12).fillColor(C.accent).text(BRAND, M.left, 88, { charSpace: 1 });
doc.font('B').fontSize(48).fillColor(C.navy).text(String(company).toUpperCase(), M.left, 128);
doc.font('B').fontSize(26).fillColor(C.accent).text(TITLE, M.left, 200);
doc.save().strokeColor(C.accent).lineWidth(2).moveTo(M.left, 250).lineTo(M.left + 150, 250).stroke().restore();
doc.font('R').fontSize(12).fillColor(C.text).text(SUBTITLE, M.left, 268, { width: W });
doc.font('R').fontSize(10).fillColor(C.sub).text('Supporting content for a Huawei Cloud LATAM CSPA detail pack', M.left, 298);
doc.font('R').fontSize(10).fillColor(C.text).text('Prepared: ' + DATE, M.left, 420);
doc.font('R').fontSize(10).fillColor(C.text).text('Prepared for: ' + BRAND + ' CSPA', M.left, 438);
doc.font('I').fontSize(9.5).fillColor(C.sub).text('Research dossier — drop-in content for CSPA sections 1.1–1.4. The CSPA template file itself is NOT modified. All figures dated and sourced; see the source map appendix and the data-caveats section.', M.left, 472, { width: W });

// ---------- body ----------
const lines = md.split('\n');
let i = 0, firstH1 = true;
doc.addPage();
while (i < lines.length) {
  const line = lines[i];
  const t = line.trim();
  if (t === '') { i++; continue; }
  if (/^# /.test(t)) { if (firstH1) { firstH1 = false; i++; continue; } heading(t.slice(2), 1); i++; continue; }
  if (/^#### /.test(t)) { heading(t.slice(5), 4); i++; continue; }
  if (/^### /.test(t)) { if (!/^###\s+Supporting content/i.test(t)) heading(t.slice(4), 3); i++; continue; }
  if (/^## /.test(t)) { heading(t.slice(3), 2); i++; continue; }
  if (/^> /.test(t)) { quote(t.slice(2)); i++; continue; }
  if (t === '---') { hr(); i++; continue; }
  if (t.startsWith('|')) {
    const block = [];
    while (i < lines.length && lines[i].trim().startsWith('|')) { block.push(lines[i]); i++; }
    table(block); continue;
  }
  if (/^[-*] /.test(t)) { bullet(t.slice(2), '•', 0); i++; continue; }
  if (/^\d+\.\s/.test(t)) { const m = t.match(/^(\d+)\.\s(.*)$/); bullet(m[2], m[1] + '.', 0); i++; continue; }
  let para = [t]; i++;
  while (i < lines.length) {
    const n = lines[i].trim();
    if (n === '' || n.startsWith('#') || n.startsWith('|') || n.startsWith('>') || n === '---' || /^[-*] /.test(n) || /^\d+\.\s/.test(n)) break;
    para.push(n); i++;
  }
  paragraph(para.join(' '), { after: 5 });
}

// ---------- source map appendix (optional) ----------
let sources = null;
if (SOURCES && fs.existsSync(SOURCES)) {
  try { sources = JSON.parse(fs.readFileSync(SOURCES, 'utf8')); }
  catch (e) { console.error('WARN: could not parse sources JSON:', e.message); }
}
if (Array.isArray(sources) && sources.length) {
  doc.addPage();
  heading('Appendix — Source map: page headers → internet sources', 2);
  paragraph('Every content header in this document, with the internet source(s) behind it. Links are shown in full; long URLs may wrap. Verify access dates before publishing.', { size: 9, color: C.sub, after: 8 });
  function linkWrap(url, size) {
    doc.font('R').fontSize(size).fillColor(C.accent);
    let rest = String(url);
    while (rest.length) {
      let lo = 1, hi = rest.length, fit = 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (doc.widthOfString(rest.slice(0, mid)) <= W - 16) { fit = mid; lo = mid + 1; } else hi = mid - 1;
      }
      if (fit < 1) fit = 1;
      const chunk = rest.slice(0, fit); rest = rest.slice(fit);
      if (doc.y + size + 2 > BOTTOM) doc.addPage();
      doc.text(chunk, M.left + 12, doc.y, { lineBreak: false });
      doc.y += size + 1.5;
    }
    doc.x = M.left;
  }
  sources.forEach(e => {
    if (doc.y + 26 > BOTTOM) doc.addPage();
    doc.font('B').fontSize(9.5).fillColor(C.navy).text(e.header || e.page || e.h || '(untitled)', M.left, doc.y, { width: W });
    doc.y += 2;
    (e.links || e.sources || e.u || []).forEach(u => linkWrap(u, 8));
    if (e.note) { doc.font('R').fontSize(8).fillColor(C.sub).text(e.note, M.left + 12, doc.y, { width: W - 12 }); doc.y += 9; }
    doc.y += 5;
  });
} else if (SOURCES) {
  console.error('WARN: sources file not found/empty; skipping source map appendix:', SOURCES);
}

// ---------- footers ----------
const range = doc.bufferedPageRange();
for (let p = range.start; p < range.start + range.count; p++) {
  doc.switchToPage(p);
  if (p === 0) continue;
  const y = doc.page.height - M.bottom - 12;
  doc.save().strokeColor(C.line).lineWidth(0.6).moveTo(M.left, y - 8).lineTo(M.left + W, y - 8).stroke().restore();
  doc.font('R').fontSize(7.5).fillColor(C.sub)
    .text(`${company} — ${TITLE} · ${BRAND} · ${DATE}`, M.left, y, { width: W * 0.7, lineBreak: false });
  doc.font('R').fontSize(7.5).fillColor(C.sub)
    .text(`${p + 1} / ${range.count}`, M.left + W - 60, y, { width: 60, align: 'right', lineBreak: false });
}

doc.end();
console.log('PDF written:', OUT, '| pages:', range.count);
