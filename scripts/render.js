#!/usr/bin/env node
/*
 * render.js — PDF -> PNG for visual QA.
 * Usage: node render.js <in.pdf> <outDir> [page ...]
 * Example: node render.js out.pdf /tmp/cspa-png 1 2 7 15 16
 */
const fs = require('fs');
const path = require('path');

let pdfToPng;
try { ({ pdfToPng } = require('pdf-to-png-converter')); }
catch (e) {
  const skillDir = path.resolve(__dirname, '..');
  ({ pdfToPng } = require(path.join(skillDir, 'node_modules', 'pdf-to-png-converter')));
}

const argv = process.argv.slice(2);
if (argv.length < 2) { console.error('Usage: node render.js <in.pdf> <outDir> [page ...]'); process.exit(1); }
const [pdf, outDir, ...pages] = argv;
fs.mkdirSync(outDir, { recursive: true });
const pagesToProcess = pages.length ? pages.map(Number) : [1];

(async () => {
  const res = await pdfToPng(pdf, { pagesToProcess, viewportScale: 1.4, outputFolder: outDir, outputFileMask: 'page' });
  res.forEach(p => console.log('rendered', p.name));
})().catch(e => { console.error(e.message); process.exit(1); });
