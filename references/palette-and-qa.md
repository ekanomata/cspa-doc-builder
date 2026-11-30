# Palette, layout constants & QA

## Colour values (fixed identity — white / red / black)

| Role            | Hex       | Notes                                    |
|-----------------|-----------|------------------------------------------|
| Background      | `#FFFFFF` | White everywhere (PDF + PPTX)            |
| Primary accent  | `#C8102E` | Red — headings, bars, links, markers     |
| Lettering       | `#111111` | Black — body and titles                  |
| Secondary text  | `#6B7280` | Grey — captions/footnotes                |
| Hairline        | `#DDDDDD` | Table grid, rules                        |
| Soft fill       | `#F4F4F4` | Table zebra / boxes                      |

Map any inherited colours: navy→`#111111`, accent/orange→`#C8102E`,
teal→`#C8102E` (or `#333333`), light→`#F4F4F4`, line→`#DDDDDD`.

## PDF layout constants (`make_pdf.js`)
- A4; margins `{ top:64, bottom:40, left:54, right:54 }`; `bufferPages:true`,
  `autoFirstPage:true`.
- `BOTTOM = page.height - M.bottom - 20` (content must stop above footers).
- Footer y = `page.height - M.bottom - 12`. Keep it above `maxY` or every footer
  call spawns an extra page (classic bug: 14 pages → 40 pages).
- Fonts: DejaVu only. `I`→`DejaVuSans.ttf`, `BI`→`DejaVuSans-Bold.ttf`
  (no Oblique files on these boxes).
- Table column widths: reserve each column its longest *word* plus proportional
  share of remaining space — prevents mid-word breaks.

## PPTX layout constants (`make_pptx.js`)
- `LAYOUT_WIDE` 13.333 × 7.5 in; margin 0.55; Arial.
- Header: red top rule 0.09in; kicker red 10.5pt; title 25pt black; hairline.
- Footer: hairline + caption + slide number.
- Cover/closing: white bg with red top+bottom bands (0.28in).

## QA snippets

PDF page count:

```sh
python3 "$SK/scripts/check_pdf.py" out.pdf
```

Render pages to PNG, then read the images:

```sh
node "$SK/scripts/render.js" out.pdf /tmp/cspa-png 1 2 7 15 16
```

PPTX structural audit (no LibreOffice needed) — slide count + colour audit:

```python
import zipfile, re
z = zipfile.ZipFile('Deck.pptx')
slides = sorted(n for n in z.namelist()
                if re.match(r'ppt/slides/slide\d+\.xml$', n))
print('slides:', len(slides))
xml = ''.join(z.read(s).decode('utf8','ignore') for s in slides).upper()
for c, label in [('C8102E','red'),('111111','black'),('1F2A44','OLD navy'),
                 ('E8541E','OLD orange'),('0E7C86','OLD teal')]:
    print(f'{label:10} {c}: {xml.count(c)}')
# Expect red+black > 0 and all OLD colours == 0.
```

## Checks that caught real bugs in the reference build
- Footer overshoot → phantom pages (assert page count == content pages).
- Table columns splitting words → fix width algorithm by longest token.
- Duplicate subtitle heading leaking from the markdown H1 subtitle.
- PPTX keeping old colours after a palette change → run the colour audit above.
