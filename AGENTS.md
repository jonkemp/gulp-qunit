# gulp-qunit (v4 development line)

Single-file Gulp plugin: `index.js` is both `main` and the only published file. It runs local QUnit HTML pages in headless Chromium via Playwright, launching a fresh browser per Vinyl file and processing files sequentially. Check `package.json` for the checkout version and run `npm view gulp-qunit dist-tags --json` to verify which releases npm currently serves under `rc` and `latest`.

## Setup and commands

- Requires Node.js `>=22.18.0`. Install with `npm ci --ignore-scripts`, then `npx playwright install chromium --only-shell` (add `--with-deps` on bare Linux CI runners). Missing Chromium causes every browser test to fail.
- Unlike v3/PhantomJS, no `QT_QPA_PLATFORM` or `OPENSSL_CONF` overrides are needed.
- `npm test` = `mocha` (loads `test/*.js`). Focused test: `npx mocha test/main.js --grep "<name>"`.
- `test/main.js` feeds `Vinyl` objects into `qunit()` and asserts on intercepted `process.stdout.write`; `test/browser.js` checks the `viewport` option; `test/exit-code.js` spawns the gulp CLI for exit codes. Fixtures are real HTML pages in `test/fixtures/`; `missing.html` is intentionally absent.
- `npm run lint` = `eslint index.js gulpfile.js test/*.js` using flat `eslint.config.cjs` (4-space indent, 2-space JSON/YAML). No `--fix`; lint covers tests too.
- Run `npm run coverage:gate` for the browser suite and both line checks. Use `npm run coverage` for reporting alone and `npm run test:coverage-gate` for the policy fixtures. See [Coverage](README.md#coverage).
- `npx gulp qunit:pass` / `npx gulp qunit:fail` are the only gulp tasks; `qunit:fail` intentionally exits 1. There is no `gulp lint` or `gulp test` task.

## Behavior to preserve

- `qunit(options)` throws `PluginError('gulp-qunit', 'Unsupported PhantomJS option: <name>')` immediately for `phantomjs-options`, `binPath`, and `runner`; tests assert this.
- `timeout` defaults to `5`, must be a positive finite number (strings rejected), and applies separately to `page.goto` and `waitForFunction` (worst case ~2x).
- `viewport` is the new window-size option; legacy `page.viewportSize` is accepted as an alias. Other `page` properties are ignored.
- `addInitScript` hooks `QUnit.log`/`QUnit.done` on `DOMContentLoaded` into `window.__gulpQUnitReport`, so pages must load QUnit 2 or QUnit 3 by `DOMContentLoaded` (2.24 and 3.0.0 both pass the suite; QUnit 3 enforces its own 3s default `testTimeout` unless the page sets `QUnit.config.testTimeout`). Files are opened from disk with `pathToFileURL`, so generated HTML must be written before starting the Gulp task.
- Failures include navigation errors, missing `window.QUnit`, `"No assertions ran"` (`total === 0`), and failed assertions. Summary logs `"assertions"` (v3 logged `"tests"`); browser `console` events are forwarded to stdout.
- Object-mode `Transform`: `file.isNull()` passes through, `file.isStream()` errors, `gulp-qunit.finished` emits `{ passed: boolean }` before `error`/`data`, failed files are not forwarded, and passing files pass downstream unchanged. Gulp tasks must return the stream so `test/exit-code.js` sees exit status 0/1.

## Project conventions

- CI (`.github/workflows/main.yml`, pushes/PRs to `master`): Node `22.18.0`, `22.x`, `24.x`, `26.x`; pinned action SHAs; `npm ci --ignore-scripts`, browser install, lint, test, with c8 collecting the suite once on `24.x`.
- `CONTRIBUTING.md` specifies commit message formats (`Add ...`, `Update ...`, `Fixed #<n> ...`, `[ci-skip]`) and asks for confirmation before significant PRs.
