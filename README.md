# gulp-qunit 4 development preview

Run local QUnit HTML pages in headless Chromium through Playwright. This branch is an unpublished prototype. The npm release of gulp-qunit 3 still uses PhantomJS.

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
npm install --save-dev /path/to/gulp-qunit-4.0.0-dev.0.tgz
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

- Install Chromium explicitly. Remove PhantomJS-specific `binPath`, `runner` and `phantomjs-options` settings. They cause an error in this prototype.
- Use `viewport` for the browser window size. The previous `page.viewportSize` setting is also accepted. Other PhantomJS page settings are unsupported.
- The `timeout` option defaults to five seconds. It applies separately to page navigation and waiting for QUnit results.
- This prototype targets local HTML fixtures. Validate custom runners, dynamic page loading and older QUnit versions before migrating.

## License

MIT © [Jonathan Kemp](http://jonkemp.com)
