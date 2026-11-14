# Hoja Guayaquil

Natalia Mawyin's portfolio as a printed survey sheet. Next.js static export, Three.js for one authored relief view, no runtime requests to other origins.

```
npm install
npm run build
npm test
npx serve out
```

- `npm run bake`: downloads the terrain tiles once and writes `public/terrain/heightmap-512.png`.
- `npm run frames`: prerenders the six still frames in `public/terrain/` with the CPU port of the shader.
- `npm run shoot`: screenshots every screen and state into `docs/review/`.
- `npm run verify`: lint, build, tests.

Direction, sources and licences: `docs/ART-DIRECTION.md`. Status and what still needs Natalia: `PORTFOLIO-STATUS.md`.

Terrain: AWS Terrain Tiles; global SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. Tide constituent speeds: NOAA CO-OPS harmonic constituent table. Fonts: Newsreader and IBM Plex Sans Condensed (renamed), SIL Open Font License 1.1, texts beside the files in `public/fonts`.
