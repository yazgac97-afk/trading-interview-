# Trader Math Course

A course app built from the ten workbooks: 6 courses and 4 trainers, 244 lessons, for Android and Windows.
It lives on its own branch of this repository and shares nothing with Trading Interview on `main`.

- `convert/` turns the LaTeX workbooks into `src/data/course.json` (`build.py`, then `pack.py`).
- `src/w/` holds the live charts and their goals, `src/app/` the pages.
- `src/marginalia/` is the AI of Marginalia Trader 8.15.0, taken over by `vendor.mjs` (change that script, not the folder). `src/ai/` connects it to the lessons: what it reads, where notes, flashcards and the key are kept. `area.js` marks an area of the page (S), `shots.js` holds pasted screenshots.
- `node build.mjs` builds the page into `dist/`.
- `android/build.sh <version> <code> <out.apk>` builds the signed APK. It needs `TMC_KEYSTORE` and `TMC_PASS`; the key is not in the repository.
- Checks: `node test/tex.mjs`, `node test/charts.mjs`, `node test/gen.mjs`, `node test/walk.mjs 412x915 light`, `node test/use.mjs`, `node test/cards.mjs`, `node test/ai.mjs` and `node test/shots.mjs` (the AI, area selection and screenshots with a made-up service, no key).

No account and no tracking. The lessons work without internet; only the AI uses it, with your own key, which is stored encrypted on the device. Progress, notes and flashcards stay on the device; Settings can copy them to another one.

The phone and Windows checks on GitHub run only when a file `test/run-checks` is added or changed: every run uses the account's GitHub minutes.
