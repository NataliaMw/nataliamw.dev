# nataliamw.dev

Source of Natalia Mawyin's portfolio. Next.js static export.

- `/` is the visual home with the live TypeDNA hero. It is plain HTML in `public/` (index.html, style.css, app.js, typedna.js, img/).
- `/work/` and `/work/<slug>/` are case studies, rendered from `src/content/caseStudies.ts`.
- `/cv/` is the CV, rendered from `src/content/cv.ts`, which follows `docs/NATALIA_MAWYIN_CV_ACT_2025/main.tex`.
- `/mercor/` is the Mercor fellowship proposal page.

```bash
npm install
npm run lint
npm run build
```

`npm run build` writes the whole site to `out/`. Deploy steps are in PORTFOLIO-STATUS.md.
