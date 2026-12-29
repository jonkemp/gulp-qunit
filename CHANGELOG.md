# Changelog

## Unreleased

- Update test devDependency `qunit` to `3.0.0` (#49). Both QUnit 2 (2.24) and QUnit 3 (3.0.0) pages loaded by `DOMContentLoaded` pass the full test suite; update README and AGENTS to document QUnit 2 and 3 support and note QUnit 3's 3-second default `testTimeout`. No plugin code changes.

## 4.0.0-rc.2

Adds regression coverage for browser console output containing `{` characters alongside QUnit results, and updates documentation to reference the `4.0.0-rc.2` release candidate. No plugin behavior changes from 4.0.0-rc.1.

## 4.0.0-rc.1

First release candidate of the Playwright/Chromium-based gulp-qunit. `4.0.0-dev.0` was an unpublished prototype; 3.x remains the current npm release.

### Breaking changes

- **Node.js `>=22.18.0`** required (was `>=6`).
- **PhantomJS replaced by Playwright headless Chromium.** Install Chromium separately with `npx playwright install chromium --only-shell` (`--with-deps` on bare Linux CI runners). `binPath`, `runner`, and `phantomjs-options` now throw `Unsupported PhantomJS option` at `qunit(options)` call time.
- **`viewport` replaces `page.viewportSize`** (the old setting is accepted as an alias). Other `page` properties are ignored.
- **`timeout` defaults to 5 seconds and must be a positive number** (string values now throw). It applies separately to page navigation and waiting for QUnit results, so worst case is about twice the configured value.
- **Local QUnit 2 pages only.** Pages must load QUnit 2 by `DOMContentLoaded`; custom runners, dynamic page loading, and older QUnit versions are not supported. Generated HTML must be written before starting the Gulp task.
- **New failure conditions:** missing `window.QUnit` and empty suites (zero assertions) fail the task in addition to failed assertions, timeouts, and browser errors.
- **Output changes:** summary logs `"assertions"` instead of `"tests"`, and browser `console` messages are forwarded to stdout.

### Preserved behavior

- Object-mode `Transform`: sequential per-file browser launches, `gulp-qunit.finished` with `{ passed: boolean }`, failing files emit `PluginError` and are not forwarded, passing files pass downstream unchanged. Return the stream from Gulp tasks so CI sees failures.

See `README.md` for migration details.
