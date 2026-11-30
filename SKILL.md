---
name: CSPA Documentation Builder
description: Build a Huawei Cloud CSPA customer documentation pack (sections 1.1 Customer Business Overview, 1.2 Financial Analysis, 1.3 Strategy Analysis, 1.4 IT & AI Analysis) as a styled PDF, editable Word (.docx) and PowerPoint — white background, red details, black lettering — ending with a source map that lists every page header beside the internet link(s) it came from. Use when asked to create or prepare CSPA docs, customer detail packs, account research dossiers, or "CSPA template" content for Huawei Cloud LATAM.
---

# CSPA Documentation Builder

Reusable workflow + tools for producing the **complete CSPA documentation** for a
Huawei Cloud LATAM customer — the full written dossier for template sections
1.1–1.4 delivered as both a **PDF** and an **editable Word (.docx)**, *plus* a
**presentation deck (.pptx)**. It builds the **whole documentation, not just the
deck**, with a fixed **white / red / black** visual identity and a mandatory
**source-map appendix**.

This skill is global (`~/.config/opencode/skills/cspa-doc-builder`) so it works in
any directory. Nothing here depends on the project you run it in.

## When to use

Trigger this skill when the user wants any of:

- A "CSPA" document, detail pack, customer pack, or account dossier for Huawei Cloud.
- Sections **1.1–1.4** filled in for a customer.
- "Do it like we did for UOL" (the reference build).
- A PDF, Word and/or PowerPoint of customer/financial/strategy/IT-AI analysis.

## Outputs to produce

1. `<Customer>_CSPA_Details.md` — the editable source of truth (Markdown).
2. `<Customer>_CSPA_Full_Doc.docx` — the **full CSPA documentation** as editable
   Word (all sections 1.1–1.4 + source map). Fills/mirrors the CSPA template.
3. `<Customer>_CSPA_Details.pdf` — the same full documentation as a formatted PDF.
4. `<Customer>_CSPA_Deck.pptx` — 16:9 presentation deck (exec summary of the same content).
5. `<Customer>_sources.json` — the source map data (header → link list) shared by all three builders.

All live in the user's working directory (or a folder they name). The PDF, DOCX and
deck are generated from the same Markdown + sources JSON, so content stays in sync.

## Non-negotiable rules

- **Never modify the original CSPA template file.** Always generate a *separate*
  detail file that the user can copy from. If a template file exists, ask for it
  and map field names; do not overwrite it.
- **Palette is fixed:** white background (`#FFFFFF`), red details/accents
  (`#C8102E`), black lettering (`#111111`). Neutral greys only for secondary text
  (`#6B7280`) and hairlines (`#DDDDDD`). No navy, orange, teal, etc.
- **Source map is mandatory and goes last:** one final section that lists *every*
  page header with the internet link(s) behind it, in the same palette.
- **Every quantitative claim is dated and sourced.** Keep caveats visible
  (private companies, changing consolidation perimeters, conflicting sources).
- Use the customer's **real CXO public statements** for 1.2 "strategic direction";
  quote + attributor + outlet + date.

## Workflow

### 1. Scope & identity
- Confirm customer name, the CSPA template filename (if any), and desired
  language (default English; offer PT/ES).
- Note today's date for the "Prepared" line and for "accessed" notes.

### 2. Research
- Gather public sources: company site, Wikipedia, news, filings, press releases,
  interviews, market data (IAB, Comscore, TIC, etc.). Record the **URL** for each
  fact as you go — you will need them for the source map.
- Read `references/cspa-structure.md` for exactly which fields each of 1.1–1.4 needs.
- Capture: revenue series (last 5 FY), customer base, employees, industry
  position, special highlights, industry insights; investment directions; real CXO
  quotes; opportunities → Huawei Cloud portfolio mapping; IT strategy; AI strategy;
  decision-maker map.
- Flag data caveats explicitly (see `references/palette-and-qa.md`).

### 3. Write the Markdown master
- Start from `templates/content.example.md`.
- Use: `# H1`, `## 1. ...`, `### 1.1 ...`, paragraphs, `- bullets`, and
  pipe tables `| a | b |`. The PDF **and Word** renderers understand these.
- Include a field-mapping table at the top (CSPA block → where it lives here).
- Draft the **source map** as a list of `{ "header": "...", "links": ["..."] }`
  in `<Customer>_sources.json` (see `templates/sources.example.json`).

### 4. Build the deck spec
- Start from `templates/deck.example.json`.
- Slides are typed blocks: `cover`, `kpi`, `bullets`, `table`, `cards`, `quotes`,
  `callout`, `closing`. Keep the UOL deck's order as the template: cover →
  contents → exec snapshot → 1.1 (×3) → 1.2 (×3) → 1.3 (×3) → 1.4 (×4) →
  caveats → closing → source map (auto-appended).

### 5. Generate the files
Run once from anywhere (installs the Node libs into the skill dir):

```sh
bash ~/.config/opencode/skills/cspa-doc-builder/scripts/setup.sh
```

Then:

```sh
SK=~/.config/opencode/skills/cspa-doc-builder

# 1) FULL CSPA documentation — editable Word (.docx):
node "$SK/scripts/make_docx.js" \
  "<Customer>_CSPA_Details.md" "<Customer>_CSPA_Full_Doc.docx" "<Customer>_sources.json" \
  --company "<Customer>" --date "<DD Mon YYYY>"

# 2) FULL CSPA documentation — PDF (source map read from the sources JSON):
node "$SK/scripts/make_pdf.js" \
  "<Customer>_CSPA_Details.md" "<Customer>_CSPA_Details.pdf" "<Customer>_sources.json" \
  --company "<Customer>" --date "<DD Mon YYYY>"

# 3) PRESENTATION DECK (source-map slides appended automatically from deck.sources):
node "$SK/scripts/make_pptx.js" "<Customer>_deck.json" "<Customer>_CSPA_Deck.pptx"
```

All three scripts accept `--help`. Palette is built in; no config needed.

### 6. QA (do this every time)
- Page count: `python3 "$SK/scripts/check_pdf.py" "<Customer>_CSPA_Details.pdf"`.
- Visual check: `node "$SK/scripts/render.js" "<Customer>_CSPA_Details.pdf" /tmp/cspa-png 1 2 7 LAST`
  then **read the PNGs** to confirm white/red/black, no mid-word table breaks, and
  the source-map page renders. You cannot render PPTX here (no LibreOffice); verify
  it structurally instead: slide count and colour audit with a small python zip check
  (see `references/palette-and-qa.md`).
- Confirm every page header appears in the source map with at least one link.

## Reference & helpers

- `references/cspa-structure.md` — required content for sections 1.1–1.4 + the
  UOL reference data points and caveats.
- `references/palette-and-qa.md` — exact colour values, layout constants, QA
  snippets, and the PPTX structural-audit command.
- `scripts/setup.sh` — one-time `npm install` of pdfkit, pptxgenjs, docx, pdf-to-png-converter.
- `scripts/make_docx.js` — Markdown → **full CSPA documentation as Word .docx** (cover + all sections + source map).
- `scripts/make_pdf.js` — Markdown → PDF (same full documentation, incl. source map).
- `scripts/make_pptx.js` — deck.json → PPTX with cover/closing + source-map slides.
- `scripts/render.js` — PDF pages → PNG for visual QA.
- `scripts/check_pdf.py` — page count + basic PDF sanity.
- `templates/` — `content.example.md`, `deck.example.json`, `sources.example.json`.

## Guardrails

- If the toolchain lacks pandoc/LibreOffice/Chromium (common on these boxes), do
  **not** try to install system packages; use the Node path above — it is the
  proven route.
- Keep financial caveats in the document; never present private-company figures as
  audited. Recommend validating against audited statements before submission.
- If asked later to fill the actual template, do it only after the user supplies it,
  and still keep this detail pack as the source.
