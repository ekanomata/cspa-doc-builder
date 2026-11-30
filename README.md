# CSPA Documentation Builder — OpenCode skill

A reusable [OpenCode](https://opencode.ai) skill that builds a **Huawei Cloud CSPA
customer documentation pack** for template sections **1.1–1.4**, in a fixed
**white / red / black** visual identity, ending with a **source map** that lists
every page header beside the internet link(s) it came from.

It builds the **whole documentation** — not just a deck:

| Builder | Output | Role |
|---|---|---|
| `scripts/make_docx.js` | `<Customer>_CSPA_Full_Doc.docx` | Full CSPA documentation, **editable Word** |
| `scripts/make_pdf.js`  | `<Customer>_CSPA_Details.pdf` | Full CSPA documentation, **formatted PDF** |
| `scripts/make_pptx.js` | `<Customer>_CSPA_Deck.pptx`  | **Presentation deck** (exec summary) |

All three are generated from the **same Markdown master + `sources.json`**, so the
Word doc, PDF and deck stay in sync.

## What it covers

- **1.1 Customer Business Overview** — revenue, customer base, employees, industry
  position, special highlights, industry insights.
- **1.2 Financial Analysis** — last 5 years revenue, main investment directions, main
  strategic direction from real CXO public speeches.
- **1.3 Strategy Analysis** — strategic intents mapped to Huawei Cloud
  opportunities/portfolio, prioritised roadmap, competitive posture.
- **1.4 Individual Analysis** — IT strategy, AI strategy, decision-maker map, next
  steps.
- **Source map** — every page header with its internet source link(s).

## Palette (fixed)

White background `#FFFFFF` · red details `#C8102E` · black lettering `#111111`
(greys only for secondary text/hairlines). No navy/orange/teal.

## Install

Install the skill (place the folder under a skills source) and once run:

```sh
bash scripts/setup.sh    # installs pdfkit, pptxgenjs, docx, pdf-to-png-converter
```

Skill locations OpenCode discovers:

- Global: `~/.config/opencode/skills/cspa-doc-builder/`
- Project: `.opencode/skills/cspa-doc-builder/`

## Usage

```sh
SK=~/.config/opencode/skills/cspa-doc-builder

# 1) Full documentation — editable Word
node "$SK/scripts/make_docx.js" \
  "<Customer>_CSPA_Details.md" "<Customer>_CSPA_Full_Doc.docx" "<Customer>_sources.json" \
  --company "<Customer>" --date "<DD Mon YYYY>"

# 2) Full documentation — PDF
node "$SK/scripts/make_pdf.js" \
  "<Customer>_CSPA_Details.md" "<Customer>_CSPA_Details.pdf" "<Customer>_sources.json" \
  --company "<Customer>" --date "<DD Mon YYYY>"

# 3) Presentation deck
node "$SK/scripts/make_pptx.js" "<Customer>_deck.json" "<Customer>_CSPA_Deck.pptx"
```

QA helpers: `scripts/render.js` (PDF → PNG) and `scripts/check_pdf.py` (page count).

## Repository layout

```
SKILL.md                     # skill definition + workflow (loaded by OpenCode)
references/
  cspa-structure.md          # what to research/write per CSPA section
  palette-and-qa.md          # colours, layout constants, QA/audit snippets
scripts/
  setup.sh                   # one-time npm install
  make_docx.js               # Markdown -> Word (.docx)
  make_pdf.js                # Markdown -> PDF
  make_pptx.js               # deck.json -> PPTX
  render.js                  # PDF -> PNG for visual QA
  check_pdf.py               # PDF page-count sanity
templates/
  content.example.md         # Markdown master example
  deck.example.json          # deck spec example
  sources.example.json       # source-map example
```

## Notes

- **Never modifies the original CSPA template file** — it always produces a separate
  detail pack.
- Node dependencies are installed by `scripts/setup.sh` and are **not** committed
  (see `.gitignore`).
- Financial caveats for private companies are carried in every generated document;
  validate against audited statements before submission.

## License

Add a license of your choice (e.g. MIT) before making the repository public.
