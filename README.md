# Trader Math Course

An offline course app built from the ten workbooks: 6 courses and 4 trainers, 244 lessons, for Android and Windows.
It lives on its own branch of this repository and shares nothing with Trading Interview on `main`.

- `convert/` turns the LaTeX workbooks into `src/data/course.json` (`build.py`, then `pack.py`).
- `src/w/` holds the live charts and their goals, `src/app/` the pages.
- `node build.mjs` builds the page into `dist/`.
- `android/build.sh <version> <code> <out.apk>` builds the signed APK. It needs `TMC_KEYSTORE` and `TMC_PASS`; the key is not in the repository.
- Checks: `node test/tex.mjs`, `node test/charts.mjs`, `node test/gen.mjs`, `node test/walk.mjs 412x915 light`, `node test/use.mjs`.

No account, no tracking, no internet access. Progress stays on the device; Settings can copy it to another one.
