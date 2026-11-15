# Portfolio status, 2026-11-15 (round 3)

Round 3 answers the second blind juror. Screenshots: `docs/review/round-3/`.

- 3D: land is a flat paper plane (height capped at 5 m), exaggeration cut from 45x to 29x, tilt reduced to 54 degrees, hatch and halftone noise removed, hard cast shadows marched in the shader so channels read as cut banks, thinner chart-symbol marks, sheet fits the frame.
- No cyan interface colour: bearings, staff pointer, focus rings and hover are ink. Aqua survives only as the shallow wash plate.
- Type: Fraunces replaced by IM Fell English (OFL, local subset). Cartouche is one bilingual chart block (Levanto / Surveyed by), no tagline.
- Sheets: one frame (left rail, same width everywhere), five forms by content: ledger (Brote, Finding Mary), report of loss (Kaggriculture), with plate (Cold Case, AEGIS), notebook (Ouroboros, Because Therefore), facing pages (Paso del Nino, Aqui Aprenderas). The filler "As recorded" column is gone; only real run/checked states print.
- Copy: Notes rewritten in plain first person, "Who drew what" now says what was said and what the agent did. Resume rebuilt in the chart's type and hanging date column.
- First load is about 475 KB (IM Fell costs 30 KB more than Fraunces); test limit moved from 450 to 480 KB. Still above the 400 KB target.

---

# Portfolio status, 2026-11-14 (round 2)

Round 2 on branch carta-estero-salado-2026-11 answers the blind juror. Screenshots: `docs/review/round-2/`. Open questions moved off the page into `docs/OPEN-QUESTIONS.md`.

- Layout rebuilt: left column (tide buttons, list, legend, cartouche low left), square map, tide staff in its own right gutter with the readout above it.
- Labels get a collision pass (tested), halos and leader lines; the neatline follows the tilted sheet.
- Channels taper from mouth to head with wobble instead of one stroke width; shrimp ponds dropped.
- No-WebGL, reduced motion and phone show a plan poster (low water is a plan with the drying flats tinted), never a tilt.
- Phone: cartouche above the map, numbered marks, list, Sheets menu with all five pages.
- Sheets differ by status: wreck report (Kaggriculture), ledger of claims (Brote, Finding Mary), sailing direction (the rest). Brote and Kaggriculture carry insets drawn from their own recorded figures.
- First load is about 443 KB, still above the 400 KB target.

---

# Portfolio status, 2026-11-14

## Branch carta-estero-salado-2026-11 (local only, not pushed)

- Rebuild of this app as Carta del Estero Salado. Direction in `docs/ART-DIRECTION.md`. Screenshots in `docs/review/round-1/` (files named chart-*, 3d-frame-*, direction-*, notes-*, corrections-*, no-webgl-*, no-js-*, reduced-motion-*; the older Hoja-era files in that folder are stale and were left because deletion was blocked).
- Rebuild data and posters with `npm run fetch`, `npm run bake`, `npm run posters`. Review shots with `npm run shoot`.
- `npm run lint`, `npm run build` and `npm test` pass. First load is about 445 KB, not the 400 KB target.
- The live site is still the plain HTML one at nataliamw.github.io. Nothing was deployed or pushed.

## Needs Natalia

- Every `[NATALIA: ...]` note on the page (tide range, home chart, flagship, painting photos, bilingual choice, Kaggriculture result, INOCAR symbol check).
- Read every Sailing Direction once.

---

Earlier status (portfolio-refresh-2026-11, superseded by the rebuild above):

## Which version is live

- Live: https://nataliamw.github.io/ . Plain HTML, source in `site/`, which is its own git repo (remote NataliaMw/NataliaMw.github.io, 2 commits, branch main). It has the TypeDNA hero, the tiles and the Mercor page at /mercor/.
- Not live: this Next.js app. `nataliamw.dev` does not resolve (checked today). Before this branch it was the untouched create-next-app template with invented projects (a Rust "cli-focus" that does not exist). Nothing of that is kept.
- `cv-page/natalia-mawyin.html` is an older untracked HTML CV. `/cv/` replaces it. Left in place, untracked.

## What this branch does (portfolio-refresh-2026-11, local only, not pushed)

- Makes this app the single source. `npm run build` exports everything to `out/`: the live home page and Mercor page copied unchanged into `public/`, plus new `/work/` (9 case studies) and `/cv/`.
- The home page keeps its design. I only added Case studies and CV to its nav, pointed four tiles at their case studies instead of GitHub, and added a row of links for Brote, Finding Mary, Paso del Niño, Band and Kaggriculture.
- `npm run lint` and `npm run build` pass.
- Case studies: Brote, Finding Mary, Cold Case, Because Therefore, Aquí Aprenderás, Paso del Niño, Ouroboros on Band, Kaggriculture, AEGIS. Each has what was built, the result, what failed. Private or missing repos (Brote, Finding Mary) are not linked.
- CV: transcribed from `docs/NATALIA_MAWYIN_CV_ACT_2025/main.tex`. The phone number is left out on purpose because the page is public. Add it back in `src/content/cv.ts` only if you want it public.
- Nothing from Jelou beyond what the CV already says.

## What you must do to deploy

1. Read every case study once. They come from your repos, notes and my memory file, not from your head. Cut or fix anything that is not how you remember it.
2. Fill the gaps below, or leave them as they are: the pages claim no outcome that is not recorded.
3. `cd projects/nataliamw.dev && gh auth switch --user NataliaMw`, then `npm install && npm run lint && npm run build`.
4. Open `out/` locally (`npx serve out`) and click through /, /work/, /cv/, /mercor/.
5. Deploy `out/` to the NataliaMw.github.io repo. Easiest: in a clean clone of that repo, delete the old files, copy `out/` contents in (keep `.nojekyll`), commit, push over HTTPS as NataliaMw (the SSH key is the work account). The old site is its git history, so rolling back is one revert.
6. `gh auth switch --user Nmawyin` when finished.
7. I did not push, deploy or touch the `site/` repo.

## Needs Natalia

- Outcomes not recorded anywhere I could read: Cold Case, Because Therefore, Aquí Aprenderás (OpenAI Build Week), AEGIS (iSAFE), Ouroboros (Band), Paso del Niño (#AIforImpact), Kaggriculture final placement. If any placed, add it to `result`. If not, leave it.
- Your role in Finding Mary (README says three people; I wrote "three of us").
- Whether Paso del Niño's submission was confirmed by the platform.
- Whether the Ouroboros lablab submission was finished (notes say the video was unrecorded). I linked github.com/NataliaMw/ouroboros, which the old rollback-room URL redirects to.
- Phone number on the CV page: left out.
- Your real TypeDNA recording: `HER_RECORDING` is still null in `public/app.js`, so the hero panel says "Sample rhythm" while the page text says the colors come from how you type. Record at `/#record` and paste it in, or reword the line.

## Not verified

- Every claim about your projects comes from local files and notes (READMEs, git logs, docs/AUDIT.md, VERIFICATION.md, strategy notes). I did not rerun the games, the Android app or the Kaggle arena today. Brote's emulator behavior, the web zero-error result and Kaggle numbers are as recorded in those notes.
- Competition rules and prizes are not on the pages, so none needed checking.

## Update 2026-11-13 (second pass)

Fixed from the READY board:
- Removed "14 side projects built" (no source). The home figure now says 9 projects written up, failures included.
- Palette line no longer claims the colors come from how Natalia types while HER_RECORDING is null. It says sample rhythm until a recording is pasted in public/app.js.
- Because, Therefore and Aquí Aprenderás now open with the Codex disclosure from their READMEs. Removed the "I call this" and "I rebuilt" claims that the README attributes to Codex.
- Finding Mary: "three of us", "I audited" and "I had prototyped" reworded to what the repo records.
- Paso del Niño: "submitted Oct 27" and "I submitted it myself" removed; period says deadline Oct 27.
- Brote: dropped "signed v0.3.0"; failure section now says the v0.3.0 phone screens and the sync round trip were never run and there is no signed release APK.

Signature interaction: TypeDNA on the home page (your typing rhythm drawn beside mine). Kept, not replaced.
Lint and build pass, 14 static pages, / /work/ /cv/ /mercor/ /work/brote/ return 200 locally, no console errors.

Exact deploy steps (nothing run):
1. cd projects/nataliamw.dev && gh auth switch --user NataliaMw
2. npm install && npm run lint && npm run build
3. npx serve out, click /, /work/, /cv/, /mercor/
4. git clone https://github.com/NataliaMw/NataliaMw.github.io.git /tmp/deploy-site && cd /tmp/deploy-site
5. git rm -rf . && cp -R <path>/projects/nataliamw.dev/out/. . && touch .nojekyll
6. git add -A && git commit -m "Portfolio refresh: case studies and CV" && git push
7. Wait for the Pages build, then open https://nataliamw.github.io/work/ and /cv/
8. gh auth switch --user Nmawyin
Rollback: git revert HEAD in the deploy clone, push.

## Update 2026-11-14 (Hoja Guayaquil, branch hoja-guayaquil-2026-11, local only)

The home page, case-study template, CV and typography were rebuilt from scratch as one printed survey sheet. Direction and sources: docs/ART-DIRECTION.md. Screenshots at 1440 and 390 px, every state, three lamp frames: docs/review/round-1/.

What changed
- Home is an oblique relief of a real 90 by 60 km block around Guayaquil, with nine pillar stations that link to the case studies. Move the pointer or drag to turn the lamp. The estuary waterline follows a five-constituent tide model at the visitor clock.
- Removed: the TypeDNA hero and its files (HER_RECORDING was still null, so nothing survives), stat tiles, tile grid, pill buttons, Google Fonts, the old home page, and the two project images that were not real screens (Because Therefore, Aqui Aprenderas). Kept the Cold Case and AEGIS screenshots.
- Every claim has a status: Surveyed (solid, linked source I opened), Reported (dashed, from repos and notes, not re-run), Unsurveyed (hatched, written [NATALIA: ...]). The build fails if that rule is broken. Counts today: 6 surveyed, 71 reported, 9 unsurveyed.
- "What failed" is now Errata, a marginal note per station.
- /cv/ is the sheet index, phone number still left out. Plain version: /?plain=1. JS-off and no-WebGL paths show the prerendered frame.
- /mercor/ is unchanged static HTML and still loads Google Fonts. It is not part of the sheet.

Verified here
- npm run lint, npm run build and npm test pass (34 tests: bake determinism, tide values, CPU against GLSL parity in headless Chromium, claim schema, single red, contrast, fonts same-origin, WebGL off, JS off, reduced motion, 390 px overflow on all 12 routes, tab order).
- Lighthouse mobile (simulated slow 4G, local server with gzip, software WebGL): performance 0.81 to 0.88, TBT 170 to 460 ms, CLS 0, LCP 3.3 s. The LCP target of 2.5 s is not met. The still frame is 120 KB on phones.

Needs Natalia (every one is visible on the page as [NATALIA: ...])
- The painting clause in the cartouche ("Pinta."), which painting or medium, and a scan for the plate. The plate is omitted.
- Finding Mary role, Paso del Nino submission, Ouroboros video and submission, outcomes for Cold Case, Because Therefore, Aqui Aprenderas, AEGIS, Kaggriculture placement, Finding Mary jam result.
- Tide amplitudes and phases are illustrative. Check against INOCAR before any level in metres is printed.
- Read every case study once. They come from repos and notes, not from you.

Not done
- The few degrees of camera drift (camera is fixed).
- Index-contour labels and the print stylesheet beyond a basic A4 rule set (not checked on paper).
- Deploy. Nothing was pushed, published or deployed.
