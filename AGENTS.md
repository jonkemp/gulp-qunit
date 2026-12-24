# gulp-qunit

Single-file Gulp plugin: `index.js` is both `main` and the only file published (`package.json` `files`). It spawns one PhantomJS process per Vinyl file using `qunit-phantomjs-runner` and parses JSON lines from stdout; `gulpfile.js` holds lint/test/demo tasks.

## Tests and environment quirks

- Full suite: `QT_QPA_PLATFORM=phantom OPENSSL_CONF=/dev/null npm test`
  - `QT_QPA_PLATFORM=phantom`: this desktop exports `QT_QPA_PLATFORM=wayland;xcb`, but PhantomJS 2.1.1's Qt build only ships the `phantom` platform plugin. Without overriding it, every browser test crashes with `could not find or load the Qt platform plugin "wayland;xcb"`.
  - `OPENSSL_CONF=/dev/null`: needed for PhantomJS 2.1.1 on OpenSSL 3 hosts; CI sets it in `.github/workflows/main.yml`.
- Focused test: `QT_QPA_PLATFORM=phantom OPENSSL_CONF=/dev/null npx mocha test/main.js --grep "<name>"` (`npm test` is plain `mocha` with no `.mocharc`, loading `test/*.js`).
- `test/main.js` passes `Vinyl` objects straight into `qunit()` and asserts on intercepted `process.stdout.write`; `test/exit-code.js` spawns the gulp CLI to check task exit codes. Fixtures in `test/fixtures/` are real HTML pages run by PhantomJS; tests have 10–20s Mocha timeouts.
- `npx gulp qunit:pass` / `npx gulp qunit:fail` run one fixture each; `qunit:fail` intentionally exits 1.
- Coverage: `QT_QPA_PLATFORM=phantom OPENSSL_CONF=/dev/null npm run coverage` (`nyc npm test && nyc report`); `npm run coveralls` produces lcov.

## Lint

- `npm run lint` = `gulp lint` = `eslint({fix: true})` over `./*.js` excluding `gulpfile.js` (so only `index.js`): **auto-writes fixes to disk**. Warnings (complexity/max-statements in `index.js`) don't fail; errors do.
- `.eslintrc.json`: 4-space indent, single quotes, semicolons, blank line after `const`/`let`/`var` declarations. `test/*.js` and `gulpfile.js` opt out via `/* eslint-disable */`, so lint does not check tests.

## Behavior to preserve

- `through2.obj` transform processes files sequentially: failing files emit `PluginError('gulp-qunit', ...)` and are not forwarded; passing files pass downstream unchanged. `gulp-qunit.finished` emits `{ passed: boolean }` before `error`/`data`.
- Arg order in `index.js`: `[...phantomjs-options] <runner> <file:///abs/path | relative path> [timeout] [JSON(page)]`; `options.page` without `options.timeout` inserts a default `5` before the page JSON. Absolute paths become `file:///` URLs with `/` separators.
- `proc.once('error')` and `proc.once('close')` deliberately guard against double callbacks when a failed spawn emits both events.
- Gulp tasks must return the `qunit()` stream; `test/exit-code.js` asserts CLI exit status 0/1 for `qunit:pass`/`qunit:fail`.

## Project conventions

- CI (`.github/workflows/main.yml`, pushes/PRs to `master`): `npm install`, `npm run lint`, `OPENSSL_CONF=/dev/null npm test`, `OPENSSL_CONF=/dev/null npm run coveralls`, Coveralls action (Node 12/14/16).
- `CONTRIBUTING.md` specifies commit message formats (`Add ...`, `Update ...`, `Fixed #<n> ...`, `[ci-skip]`) and asks for confirmation before significant PRs.
