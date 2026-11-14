# Hoja Guayaquil: art direction

## Idea

The opening is one printed survey sheet of the Guayaquil region (Estero Salado, Cerro Santa Ana, the Guayas estuary, the Chongon-Colonche hills to the west), drawn the way a Swiss topographic institute would: warm paper, neatline, edge ticks, legend, scale bar. Her name is the sheet title in the cartouche, small and low, as a map title is. The nine projects are survey stations (pillar markers with a number, each linking to its case study). Station placement is editorial and the legend says so. Below the sheet the page continues as the sheet's marginalia: case studies are numbered stations, the CV is the sheet index.

Craft source: Eduard Imhof, "Cartographic Relief Presentation" (1965), and the printed topographic sheet as a layout system. Imhof was a painter-cartographer, which is the honest bridge to an engineer who paints. His rules are shader constants (src/terrain/shading.mjs): lamp from the upper left, higher is brighter, shadows tinted by reflected light and never black, sunlit slopes warm and shadowed slopes cool, bluish haze with distance, highest contrast at peaks and lowest in valleys.

Grafted from La Maquina de Mareas: the tide predictor's sum of harmonic constituents, used only to set the waterline in the estuary. Dropped: the brass machine, the woven cloth, and every second use of the red.

## Claim status, drawn as line style

The source-reliability diagram of a map becomes the claim-status system.

- Surveyed: solid line. Confirmed by a linked source I opened (public repo, PyPI page).
- Reported: dashed line. Taken from her repos and notes, not re-run.
- Unsurveyed: hatched gap, written `[NATALIA: ...]`.

Failures count as survey data. A station whose outcome is unconfirmed carries a hatched ring. "What failed" is "Errata", a marginal note keyed to the station number. src/content/caseStudies.ts types every claim with a status; `assertCaseStudies()` runs at build and throws if a claim has no status, an unsurveyed claim lacks a marker, a surveyed claim lacks a linked source, or a marker sits on a claim that is not unsurveyed.

## The 3D piece

- Real data: AWS Terrain Tiles (Terrarium encoding), zoom 10, bounding box 80.40 W to 79.59 W and 2.50 S to 1.96 S (about 90 by 60 km). `npm run bake` downloads nine tiles, stitches, resamples to 512 by 512 and writes a 16-bit PNG (about 431 KB). Negative elevations are clamped to zero, so no bathymetry is invented. Deterministic, tested with synthetic tiles.
- Exaggeration 3x for geometry, labelled in the legend. Normals are shaded with a stronger factor (7, damped on flats) because SRTM is noisy on the plain.
- Three.js 0.170.0, named imports only, no OrbitControls, no postprocessing, no GLTF. One displaced plane (256 by 256, 160 by 160 on phones), nine custom lathe pillars. One custom ShaderMaterial implements the rules per pixel: Sobel slopes baked once from the heightmap, lamp diffuse, shadow colour deep blue mixed with teal, ochre mixed toward paper at 55 percent, height lift, haze, contours from fwidth(height) every 20 m and index lines every 100 m, shared paper grain.
- Water is aqua hachure with a noise-wobbled shoreline. The waterline is a threshold on height against the tide function at the visitor's clock. The legend says the level is an illustrative harmonic model, not a tide table, and prints no metre value. The same function feeds the marginal percentage.
- The shading is ported to pure JS with the same constants (shading.mjs, generated into GLSL by glsl.mjs). A CPU rasteriser (raster.mjs) prerenders the still frames. tests/parity.test.mjs runs the real GLSL in headless Chromium and compares sampled pixels with the CPU port. Thin contour and shoreline pixels are excluded because GPU and CPU derivatives differ there.
- Cameras are fixed (wide 47 degrees, tall 58 degrees). HTML station labels are placed by the same projection.

## Signature interaction

Move the lamp. Pointer (mouse hover, one finger drag) sets the azimuth around the sheet. Releasing leaves it where it is. The station nearest the light catches a highlight and its label rises 4 px. Arrow keys step the lamp 8 degrees. Reduced motion keeps the lamp and removes the easing. No idle orbit, no snap back, no scroll-jacking.

## Fallbacks

No WebGL, context loss, save-data, `?plain=1` or JS off: the prerendered frame shows as an image with the same station links. With JS on and no WebGL the three frames (lamp NW, N, W) crossfade on pointer move. Stations are an ordered list of links in the DOM. The canvas is aria-hidden.

## Typography

Newsreader (Production Type, variable weight and optical size, subset to Latin plus Spanish accents) for the cartouche, station names, prose and italic errata. IBM Plex Sans Condensed, subset and renamed "Hoja Furniture" (the OFL reserves the name Plex), for map furniture only: tracked caps, tabular figures, 11 to 13 px. Both are in public/fonts with their OFL texts. No CDN. Metric-matched fallbacks, font-display swap. Body 17 px, scale 1.25, measure 62 ch.

## Palette

Paper #F4EDED, ink #2C3150, deep blue #464D77, aqua #30C5FF (water hachure and the active-station ring only), teal #36827F, ochre #F9DB6D (shader), soil #877666, muted red #D4574C used exactly once, for the Guayaquil triangulation marker. tests/rules.test.mjs fails the build if the red appears anywhere else in CSS, JS, SVG or shader code. No purple, no UI gradients, no card shadows, no pills, no dark mode.

## Sources

- Terrain: AWS Terrain Tiles. Attribution as required by the Joerd data-sources page: global SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. Printed on the sheet and in the footer. Licence page read: https://github.com/tilezen/joerd/blob/master/docs/attribution.md
- Tide constituent speeds in degrees per hour, read from the NOAA CO-OPS harmonic constituent API on 2026-11-14: M2 28.984104, S2 30.0, N2 28.43973, K1 15.041069, O1 13.943035. The amplitudes (1, 0.34, 0.2, 0.18, 0.1, relative to M2) and zero phases are illustrative, not fitted to Guayaquil. [NATALIA: check against INOCAR before printing any metre value.]
- Shading: Imhof 1965; Jenny and Hurni, Swiss-style shading; Cartographic Perspectives article on Imhof relief.
