# Quantum from Zero

Quantum mechanics from the first symbol, for Eray. English and Turkish. Android id `com.eray.quantumfromzero`.

- `base/` the app 1.0.0 without its lessons; `src/` what later versions add (`ext*.js` in the order in which they were added, `work.js` problems, misconceptions, projects).
- `data/` lessons: `course.json` the 96 old ones in English, `tr/` their Turkish text, `new/` the 72 lessons of 2.0 in both languages (short form, explained in `tools/lessons.py`), `charts.json` the Turkish texts of the 2D charts, `labs.json` which old lesson gets which 3D scene, `intu/` the intuition of every lesson (three lines English, three Turkish: why it looks like this, the edge, where the picture ends; checked by `tools/intu.py`).
- `lab/` the 3D laboratory: `phys.js` the physics without drawing, `host.js` the stage and the notebook, `law.js` reads values and finds the law behind the points, `a.js b.js c.js d.js e.js` the 51 scenes. `npm ci && npm test && npm run build` writes `base/www/lab.js`.
- `python3 tools/fix1.py && python3 tools/pics.py && python3 tools/build.py --strict` writes the app to `out/app` (`www/` is the page, the rest is the Windows shell). `--strict` stops if a translation or a link is missing.
- `app/` the app of 3.0, built like Options Math Lab: round of the day, decks of cards with a review plan (`src/lab/rep/`), 98 topics with computed questions (`src/lab/q/`), periodic table (`atom.js`, `el.js`), lesson reader (`read.js`), history and use of every topic, lesson, element, particle, sign and constant with its source (`src/lab/past/`), 98 paradoxes with small pictures (`src/lab/px/`), 3D laboratory (`l3.js`), AI coach. `src/data/course.json` is written by `tools/build.py` from the lessons above; `cd app && npm ci` once before it. Version 2.1 lies complete in `www/classic/`; the reader shows its moving pictures from there, Settings opens it.
- `android/build.sh 3.1.0 30100 out.apk` builds the signed APK (needs QZ_KEYSTORE and QZ_PASS; the key is never in git).
- Release: put the signed APK on the branch `apk`, push `quantum/`; `.github/workflows/quantum.yml` checks that the APK holds exactly this source, tests it on an emulated phone and publishes the release `quantum`.

Never change the order or number of old lessons, exercises, options, symbols or chart goals: progress is stored by place.

Tests: `lab/test/physics.mjs` (known results), `lab/test/scenes.py` (every control of every scene), `test/lessons.py`, `test/pages.py`, `test/app3d.py`, `test/notebook.py` (measurements, notes, workshop help), `test/search.py`, `test/turkish.py`, `test/check_translation.py`, `test/check_numbers.py`, `test/upgrade.py` (progress from an older version), `test/android.sh` (phone). Version 3: `app/test/` (every generated question and every card), `test/el3.py` (Windows shell: old progress, second copy, version 2.1).

Icon: `python3 tools/icon.py new.ico` puts one icon everywhere (Windows, window, menu, Android). `python3 tools/thumbs.py` draws the small pictures of new scenes for the lab page.

Windows: `win/pack.mjs` puts `out/app` into the Electron runtime (icon, version, read-me), `win/start.mjs` starts the packed program and uses it.
