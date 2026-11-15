# Carta del Estero Salado: art direction

## Idea

The portfolio is one hydrographic survey sheet: Chart No. 1, Estero Salado, Guayaquil, Edition of November 2026. A tide staff on the right drives the view. At high water the sheet is a flat plan, as a printed chart is. At low water the same sheet tips into a raking Imhof relief, the banks and mud rising out of the water. The nine case studies are charted features on the sheet: one light, beacons, buoys and one wreck. The wreck is the project that failed.

Below the sheet the page continues as the sheet's own back matter, in this order: Index to Soundings, nine Sailing Directions (one per case study), Notes and Cautions, Table of Corrections (the CV), and a plain resume link.

Craft sources: Eduard Imhof, Cartographic Relief Presentation (1965) for the shading rules (lamp from the north-west, cool tinted shadows, never black); U.S. Chart No. 1 (public domain edition of IHO INT 1) for the symbols and abbreviations. The INOCAR 5011 sheet was not read and the page says so.

## Palette

- Paper #f6ecc8, paper shade #e3ddd2.
- Ink #2c3150, deep #464d77, mid #8e96b8, aqua #30c5ff.
- Red #d4574c is used once, as the lantern of the single light. A test fails if it appears anywhere else.
- No violet. Three overprinted wash plates (aqua, mid, deep) with small misregistration give the printed look.

## Type

IM Fell English (Igino Marini, after the types cut by Fell in the 1670s) for display, Newsreader for text and captions. Both SIL OFL 1.1, self-hosted as subsets in `public/fonts` with their licence texts. Numerals are tabular. A test checks that every character in the shipped copy, Spanish included, exists in the subsets.

## Claim status, drawn as line style

- Surveyed: confirmed by a public source that was opened.
- Reported: taken from repos and notes, not re-run.
- Unsurveyed: written as `[NATALIA: ...]` and never invented.

Status maps to chart notation. A doubtful status draws the ED (existence doubtful) dashed outline, an unsurveyed placing draws PD (position doubtful). Symbols: light for the flagship (newest dated record), beacon for features with a public source, buoy for those without, wreck for the failed project. `assertCaseStudies()` and the claims tests enforce the rules.

## How it works

- Data: OpenStreetMap ways (ODbL) give the water, AWS Terrarium (SRTM) gives the land. Depths are modelled from distance to the bank, not surveyed, and the sheet says so. Result is a 256 square, 16-bit heightmap PNG (about 100 KB).
- Render: one Three.js custom shader, no lighting model, no post-processing. Bicubic height sampling, fwidth contours, soundings from a numeral atlas, paper grain. Own camera maths, tested against three.js. The camera yaw is clamped to 18 degrees.
- State: the tide lives in the URL hash (`#high`, `#low`, `#2.4m`). The staff is a slider with keyboard control, plus a two-state High water / Low water button.
- Fallback: headless Chromium renders the same scene module to WebP posters (and projected mark positions). Posters are the first paint, the no-WebGL view, the reduced-motion view, the JS-off view and the phone view. The phone gets the poster, the feature list and the two-state button only.

## Not done

- Painting: none shown, none supplied.
- INOCAR symbol check, a real tide table and the flagship confirmation are `[NATALIA: ...]` notes on the page.
- First load is about 445 KB over the wire (poster 108 KB, fonts about 120 KB), above the 400 KB target. The test budget is 450 KB.
