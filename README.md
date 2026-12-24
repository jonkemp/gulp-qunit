# gulp-qunit 4 release candidate

Run local QUnit HTML pages in headless Chromium through Playwright. Version 4 is published on npm under the `rc` dist-tag (`4.0.0-rc.1`); `latest` still points to 3.0.2, which uses PhantomJS.

Try the published release candidate with `npm install --save-dev gulp-qunit@rc` and `npx playwright install chromium --only-shell`.

## Try the local package

Use Node.js 22.18.0 or later. Run these commands in the checkout.

```sh
npm ci --ignore-scripts
npx playwright install chromium --only-shell
npm run lint
npm test
npm pack
```

In a separate Gulp project, install the generated package and the matching Chromium binary.

```sh
npm install --save-dev /path/to/gulp-qunit-4.0.0-rc.1.tgz
npx playwright install chromium --only-shell
```

On Linux CI, add `--with-deps` to the browser installation command if the runner lacks system libraries.

## Usage

```js
const gulp = require('gulp');
const qunit = require('gulp-qunit');

exports.test = () => gulp.src('test/pages/*.html')
    .pipe(qunit({ timeout: 10, viewport: { width: 1280, height: 800 } }));
```

Use trusted local test pages that load QUnit 2 by DOMContentLoaded. The plugin opens each file from disk, so write generated HTML before starting the task. It launches a fresh browser per file and processes files in order. Only successful files pass downstream.

Return the stream to Gulp. Failed assertions, empty suites, timeouts and browser errors fail the task. The plugin emits `gulp-qunit.finished` with a boolean `passed` field for each attempted page. Let Gulp handle stream errors so CI sees failures.

## Migrating from version 3

- Install Chromium explicitly. Remove PhantomJS-specific `binPath`, `runner` and `phantomjs-options` settings; they now throw an error.
- Use `viewport` for the browser window size. The previous `page.viewportSize` setting is also accepted; other `page` settings are ignored.
- The `timeout` option defaults to five seconds and must be a positive number (string values accepted in v3 now throw). It applies separately to page navigation and waiting for QUnit results, so worst case is about twice the configured value.
- Pages must load QUnit 2 by `DOMContentLoaded`. Missing `window.QUnit` and empty suites (zero assertions) now fail the task, as do failed assertions and browser errors.
- Summary output now says `assertions` instead of `tests`, and browser `console` messages are forwarded to stdout.
- This release targets local HTML fixtures. Validate custom runners, dynamic page loading and older QUnit versions before migrating.

## License

MIT © [Jonathan Kemp](http://jonkemp.com)
