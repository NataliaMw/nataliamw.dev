# Carta del Estero Salado

Natalia Mawyin's portfolio drawn as a survey chart of the Estero Salado in Guayaquil. Each project is a charted feature (a light, a beacon, a wreck), and every sheet says what failed. Next.js static export, Three.js for one authored relief view, no runtime requests to other origins.

Live: https://nataliamw.github.io/nataliamw.dev/

![The chart at high water: channels of the Estero Salado, nine projects as charted marks, a tide staff on the right](docs/screenshot.png)

## Run it

```
npm install
npm run dev
```

```
npm run verify
```

`verify` runs lint, the production build and the tests. The build fails if an open `[NATALIA` note reaches the export. The browser tests need Playwright's Chromium (`npx playwright install chromium`).

- `npm run fetch`, `npm run bake`, `npm run posters`: rebuild the terrain, the heightmap and the still posters from the sources.
- `npm run shoot`: screenshots every screen and state into `docs/review/`.

For a project page the site is built with `PAGES_BASE_PATH=/nataliamw.dev`, which is what the GitHub Actions workflow does.

## Who drew what

After the first version of this site I said it looked pure AI and not something I would show. Claude Code has redrawn it since, from that sentence and from reviewers looking only at screenshots. It wrote the page, including the words on it, from my repositories and notes. Codex wrote Cold Case, Because, Therefore and Aquí Aprenderás, one session each, and their READMEs say so. What I checked is marked on each sheet. Open questions that only I can answer are in `docs/OPEN-QUESTIONS.md`.

## What I would do next

Put a photograph I took of the estero on the sheet, and rewrite the resume bullets in my own words.

Direction, sources and licences: `docs/ART-DIRECTION.md`.

Terrain: AWS Terrain Tiles; global SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. Tide constituent speeds: NOAA CO-OPS harmonic constituent table. Water and banks: OpenStreetMap contributors. Fonts: IM Fell English and Newsreader (renamed), SIL Open Font License 1.1, texts beside the files in `public/fonts`.
