#!/usr/bin/env node
/*
 * make_pptx.js — deck.json -> styled CSPA PowerPoint.
 *
 * Usage: node make_pptx.js <deck.json> <out.pptx>
 *
 * deck.json:
 * {
 *   "company": "UOL", "brand": "HUAWEI CLOUD · LATAM",
 *   "title": "CSPA Detail Pack", "date": "19 Nov 2026",
 *   "closing": { "title": "...", "subtitle": "...", "line": "...", "note": "..." },
 *   "slides": [
 *     {"type":"kpi","kicker":"EXECUTIVE SUMMARY","title":"At a glance",
 *      "items":[{"value":"~35M","label":"customers","color":"C8102E"}],"note":"..."},
 *     {"type":"bullets","kicker":"1.1 ...","title":"...","items":["..."],"size":14},
 *     {"type":"table","kicker":"...","title":"...","headers":["a","b"],"rows":[["..",".."]],"colW":[3,9]},
 *     {"type":"cards","kicker":"...","title":"...","cards":[{"title":"..","body":"..","color":"111111"}]},
 *     {"type":"quotes","kicker":"...","title":"...","items":[{"text":"..","who":"..","where":".."}],"synthesis":".."},
 *     {"type":"callout","kicker":"...","title":"...","calloutTitle":"..","text":".."}
 *   ],
 *   "sources": [{"header":"1. ...","links":["https://..."]}]
 * }
 * Cover, closing and source-map slides are generated automatically.
 * Palette fixed: white bg, red #C8102E, black #111111.
 */
const fs = require('fs');
const path = require('path');

let pptxgen;
try { pptxgen = require('pptxgenjs'); }
catch (e) {
  const skillDir = path.resolve(__dirname, '..');
  pptxgen = require(path.join(skillDir, 'node_modules', 'pptxgenjs'));
}

const argv = process.argv.slice(2);
if (!argv.length || argv[0] === '--help' || argv[0] === '-h') {
  console.log('Usage: node make_pptx.js <deck.json> <out.pptx>');
  process.exit(0);
}
const DECK = argv[0], OUT = argv[1];
if (!DECK || !OUT) { console.error('Error: need <deck.json> and <out.pptx>'); process.exit(1); }
const deck = JSON.parse(fs.readFileSync(DECK, 'utf8'));
const company = deck.company || 'Customer';
const BRAND = deck.brand || 'HUAWEI CLOUD · LATAM';
const TITLE = deck.title || 'CSPA Detail Pack';
const DATE = deck.date || new Date().toISOString().slice(0, 10);

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.author = BRAND;
pptx.title = `${company} — ${TITLE}`;

const CW = 13.333, CH = 7.5, MG = 0.55;
const C = {
  navy: '111111', accent: 'C8102E', teal: '333333', light: 'F4F4F4',
  gray: '6B7280', white: 'FFFFFF', line: 'DDDDDD', text: '111111', sub: '555B66'
};
const F = 'Arial';

function header(slide, kicker, title) {
  slide.background = { color: C.white };
  slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: CW, h: 0.09, fill: { color: C.accent } });
  if (kicker) slide.addText(kicker, { x: MG, y: 0.28, w: 11, h: 0.3, fontFace: F, fontSize: 10.5, bold: true, color: C.accent, charSpacing: 1 });
  slide.addText(title || '', { x: MG, y: 0.56, w: CW - 2 * MG, h: 0.7, fontFace: F, fontSize: 24, bold: true, color: C.navy });
  slide.addShape(pptx.ShapeType.line, { x: MG, y: 1.33, w: CW - 2 * MG, h: 0, line: { color: C.line, width: 1 } });
}
function foot(slide, n) {
  slide.addShape(pptx.ShapeType.line, { x: MG, y: CH - 0.5, w: CW - 2 * MG, h: 0, line: { color: C.line, width: 0.75 } });
  slide.addText(`${company} — ${TITLE}  ·  ${BRAND}  ·  ${DATE}`, { x: MG, y: CH - 0.44, w: 9, h: 0.3, fontFace: F, fontSize: 8, color: C.sub });
  slide.addText(String(n), { x: CW - MG - 0.8, y: CH - 0.44, w: 0.8, h: 0.3, fontFace: F, fontSize: 8, color: C.sub, align: 'right' });
}
function bullets(slide, items, x, y, w, h, size = 14) {
  slide.addText(items.map(t => ({ text: String(t), options: { bullet: { code: '25AA' }, breakLine: true } })), {
    x, y, w, h, fontFace: F, fontSize: size, color: C.text, lineSpacingMultiple: 1.05, paraSpaceAfter: 6, valign: 'top'
  });
}
function kpi(slide, x, y, w, h, value, label, color) {
  slide.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: C.light }, line: { color: C.line, width: 1 } });
  slide.addText(String(value), { x: x + 0.1, y: y + 0.1, w: w - 0.2, h: h * 0.5, fontFace: F, fontSize: 22, bold: true, color: color || C.accent, align: 'center', valign: 'middle' });
  slide.addText(String(label), { x: x + 0.1, y: y + h * 0.52, w: w - 0.2, h: h * 0.42, fontFace: F, fontSize: 10, color: C.sub, align: 'center', valign: 'top' });
}
function card(slide, x, y, w, h, title, body, color) {
  slide.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.06, fill: { color: C.white }, line: { color: C.line, width: 1 } });
  slide.addShape(pptx.ShapeType.rect, { x, y, w: 0.09, h, fill: { color: color || C.accent } });
  slide.addText(String(title), { x: x + 0.22, y: y + 0.12, w: w - 0.34, h: 0.4, fontFace: F, fontSize: 13, bold: true, color: C.navy });
  slide.addText(String(body), { x: x + 0.22, y: y + 0.52, w: w - 0.34, h: h - 0.62, fontFace: F, fontSize: 10, color: C.sub, valign: 'top', lineSpacingMultiple: 1.02 });
}
function tableSlide(slide, headers, rows, colW, opts = {}) {
  const totalW = opts.w || (CW - 2 * MG);
  let cw = colW;
  if (!cw) { const n = headers.length; cw = Array(n).fill(totalW / n); }
  const head = headers.map(h => ({ text: String(h), options: { bold: true, color: C.white, fill: { color: C.navy }, fontSize: opts.hfs || 10.5 } }));
  const body = rows.map((r, ri) => r.map(cell => ({
    text: String(cell),
    options: { fontSize: opts.fs || 9.5, color: C.text, fill: { color: ri % 2 ? C.light : C.white }, valign: 'top' }
  })));
  slide.addTable([head, ...body], {
    x: opts.x || MG, y: opts.y || 1.5, w: totalW, colW: cw,
    border: { type: 'solid', color: C.line, pt: 0.5 },
    rowH: opts.rowH || 0.3, fontFace: F, autoPage: false, valign: 'top'
  });
}

let n = 0;
const CARD_COLORS = [C.accent, C.teal, C.accent, C.teal, C.accent];

function addContentSlide(spec) {
  const s = pptx.addSlide(); n++;
  header(s, spec.kicker, spec.title);
  foot(s, n);
  const y0 = 1.5;
  if (spec.type === 'kpi') {
    const items = spec.items || [];
    const cols = Math.min(items.length, 6);
    const gap = 0.14;
    const cw = (CW - 2 * MG - (cols - 1) * gap) / cols;
    items.forEach((it, i) => kpi(s, MG + i * (cw + gap), y0 + 0.12, cw, 1.4, it.value, it.label, it.color ? it.color.replace('#', '') : C.accent));
    let by = y0 + 1.75;
    const body = spec.body || spec.itemsText;
    if (body) { if (Array.isArray(body)) bullets(s, body, MG, by, CW - 2 * MG, 4.2, spec.size || 13); else s.addText(body, { x: MG, y: by, w: CW - 2 * MG, h: 4.4, fontFace: F, fontSize: 12.5, color: C.text, valign: 'top', lineSpacingMultiple: 1.05 }); }
  } else if (spec.type === 'bullets') {
    bullets(s, spec.items || [], MG, y0 + 0.1, CW - 2 * MG, 5.3, spec.size || 14);
  } else if (spec.type === 'table') {
    tableSlide(s, spec.headers || [], spec.rows || [], spec.colW, { fs: spec.fs, hfs: spec.hfs, rowH: spec.rowH, y: spec.y || 1.5 });
  } else if (spec.type === 'cards') {
    const cards = spec.cards || [];
    const gap = 0.2;
    const cw = (CW - 2 * MG - (cards.length - 1) * gap) / cards.length;
    const h = spec.h || 4.5;
    cards.forEach((c, idx) => card(s, MG + idx * (cw + gap), 1.7, cw, h, c.title, c.body, (c.color || CARD_COLORS[idx % CARD_COLORS.length]).replace('#', '')));
    if (spec.footer) s.addText(spec.footer, { x: MG, y: 1.7 + h + 0.1, w: CW - 2 * MG, h: 0.6, fontFace: F, fontSize: 10, italic: true, color: C.sub });
  } else if (spec.type === 'quotes') {
    const items = spec.items || [];
    const cols = 2, gap = 0.3;
    const cw = (CW - 2 * MG - (cols - 1) * gap) / cols;
    const chh = spec.h || 1.55;
    items.forEach((q, idx) => {
      const x = MG + (idx % cols) * (cw + gap);
      const y = 1.55 + Math.floor(idx / cols) * (chh + 0.15);
      s.addShape(pptx.ShapeType.roundRect, { x, y, w: cw, h: chh, rectRadius: 0.05, fill: { color: C.light }, line: { color: C.line, width: 1 } });
      s.addShape(pptx.ShapeType.rect, { x, y, w: 0.08, h: chh, fill: { color: C.accent } });
      s.addText(`"${q.text}"`, { x: x + 0.2, y: y + 0.1, w: cw - 0.35, h: chh - 0.60, fontFace: F, fontSize: 10.5, italic: true, color: C.text, valign: 'top' });
      s.addText(q.who || '', { x: x + 0.2, y: y + chh - 0.5, w: cw - 0.35, h: 0.22, fontFace: F, fontSize: 9, bold: true, color: C.navy });
      s.addText(q.where || '', { x: x + 0.2, y: y + chh - 0.29, w: cw - 0.35, h: 0.2, fontFace: F, fontSize: 8, color: C.sub });
    });
    if (spec.synthesis) s.addText(spec.synthesis, { x: MG, y: 6.45, w: CW - 2 * MG, h: 0.6, fontFace: F, fontSize: 10.5, bold: true, color: C.accent, valign: 'top' });
  } else if (spec.type === 'callout') {
    if (spec.items) bullets(s, spec.items, MG, 1.6, CW - 2 * MG, 3.9, spec.size || 14);
    s.addShape(pptx.ShapeType.roundRect, { x: MG, y: 5.5, w: CW - 2 * MG, h: 1.1, rectRadius: 0.05, fill: { color: 'FBEDE8' }, line: { color: C.accent, width: 1 } });
    s.addText([{ text: (spec.calloutTitle ? spec.calloutTitle + '  ' : ''), options: { bold: true, color: C.accent } }, { text: spec.text || '', options: { color: C.text } }], { x: MG + 0.2, y: 5.58, w: CW - 2 * MG - 0.4, h: 0.95, fontFace: F, fontSize: 12, valign: 'middle' });
  }
  if (spec.note) s.addText(spec.note, { x: MG, y: 6.75, w: CW - 2 * MG, h: 0.3, fontFace: F, fontSize: 8.5, italic: true, color: C.sub });
  return s;
}

// ---------- cover ----------
{
  const s = pptx.addSlide(); n++;
  s.background = { color: C.white };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: CW, h: 0.28, fill: { color: C.accent } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: CH - 0.28, w: CW, h: 0.28, fill: { color: C.accent } });
  s.addText(BRAND, { x: MG, y: 1.1, w: 9, h: 0.4, fontFace: F, fontSize: 13, bold: true, color: C.accent, charSpacing: 2 });
  s.addText(String(company).toUpperCase(), { x: MG, y: 1.55, w: 11, h: 1.2, fontFace: F, fontSize: 60, bold: true, color: C.navy });
  s.addText(TITLE, { x: MG, y: 2.85, w: 11, h: 0.8, fontFace: F, fontSize: 32, bold: true, color: C.accent });
  s.addShape(pptx.ShapeType.line, { x: MG, y: 3.68, w: 4.5, h: 0, line: { color: C.accent, width: 2 } });
  s.addText(deck.subtitle || 'Customer Business · Financial · Strategy · IT & AI Analysis', { x: MG, y: 3.84, w: 11.5, h: 0.5, fontFace: F, fontSize: 15, color: C.text });
  s.addText(`Prepared: ${DATE}   ·   For: ${BRAND} CSPA`, { x: MG, y: 5.55, w: 11.5, h: 0.4, fontFace: F, fontSize: 12, color: C.text });
  s.addText('Research dossier — drop-in content for CSPA 1.1–1.4. Template file NOT modified. Figures dated & sourced; see source map + data caveats.', { x: MG, y: 6.0, w: 12, h: 0.6, fontFace: F, fontSize: 9.5, italic: true, color: C.sub });
}

// ---------- content slides ----------
(deck.slides || []).forEach(addContentSlide);

// ---------- closing ----------
{
  const cl = deck.closing || {};
  const s = pptx.addSlide(); n++;
  s.background = { color: C.white };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: CW, h: 0.28, fill: { color: C.accent } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: CH - 0.28, w: CW, h: 0.28, fill: { color: C.accent } });
  s.addText(cl.title || `${company} × Huawei Cloud`, { x: MG, y: 1.7, w: 12, h: 1.0, fontFace: F, fontSize: 38, bold: true, color: C.navy });
  s.addText(cl.subtitle || 'Where they are going, and where Huawei Cloud fits', { x: MG, y: 2.8, w: 12, h: 0.6, fontFace: F, fontSize: 20, color: C.accent });
  s.addShape(pptx.ShapeType.line, { x: MG, y: 3.62, w: 4.5, h: 0, line: { color: C.accent, width: 2 } });
  s.addText(cl.line || 'AI compute · media/CDN · data platforms · sovereign cloud · channel partnership', { x: MG, y: 4.75, w: 12, h: 0.5, fontFace: F, fontSize: 15, color: C.text });
  s.addText(cl.note || `Companion artefacts: ${company}_CSPA_Details.md · .pdf`, { x: MG, y: 5.75, w: 12, h: 0.4, fontFace: F, fontSize: 11, color: C.sub });
}

// ---------- source map ----------
const sources = deck.sources || [];
if (sources.length) {
  const chunk = 6;
  const pages = Math.ceil(sources.length / chunk);
  for (let pi = 0; pi < pages; pi++) {
    const s = pptx.addSlide(); n++;
    header(s, 'APPENDIX — SOURCE MAP', `Every page header & where its data came from (${pi + 1}/${pages})`);
    foot(s, n);
    const slice = sources.slice(pi * chunk, pi * chunk + chunk);
    const rows = slice.map((e, k) => [String(pi * chunk + k + 1), e.header || e.h || '', (e.links || e.sources || []).join('\n')]);
    tableSlide(s, ['#', 'Page header', 'Source link(s) — internet reference'], rows, [0.55, 2.55, CW - 2 * MG - 3.1], { y: 1.5, fs: 7.5, hfs: 9, rowH: 0.35 });
  }
}

pptx.writeFile({ fileName: OUT }).then(() => console.log('PPTX written:', OUT, '| slides:', n)).catch(e => { console.error(e); process.exit(1); });
