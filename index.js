const { Transform } = require('node:stream');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const PluginError = require('plugin-error');

async function run(file, options) {
    const timeout = options.timeout ?? 5;
    if (!Number.isFinite(timeout) || timeout <= 0) {
        throw new Error('timeout must be a positive number of seconds');
    }
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({
            viewport: options.viewport || options.page?.viewportSize
        });
        page.on('console', message => console.log(message.text()));
        // Register before QUnit starts running tests on window.load.
        await page.addInitScript(() => {
            document.addEventListener('DOMContentLoaded', () => {
                if (!window.QUnit) return;
                window.QUnit.log(result => {
                    if (!result.result) {
                        console.error(result.name, result.message, result.source);
                    }
                });
                window.QUnit.done(({ total, passed, failed, runtime }) => {
                    window.__gulpQUnitReport = { total, passed, failed, runtime };
                });
            }, { once: true });
        });
        await page.goto(pathToFileURL(file.path).href, { timeout: timeout * 1000 });
        if (!await page.evaluate(() => Boolean(window.QUnit))) {
            throw new Error('QUnit was not loaded');
        }
        const report = await page.waitForFunction(() => window.__gulpQUnitReport, null,
            { timeout: timeout * 1000 });
        const { total, passed, failed, runtime } = await report.jsonValue();
        console.log(`Took ${runtime} ms to run ${total} assertions. ${passed} passed, ${failed} failed.`);
        if (!total || failed) throw new Error(total ? 'QUnit failed' : 'No assertions ran');
    } finally {
        await browser.close();
    }
}

module.exports = (options = {}) => {
    for (const name of ['phantomjs-options', 'binPath', 'runner']) {
        if (name in options) throw new PluginError('gulp-qunit', `Unsupported PhantomJS option: ${name}`);
    }
    return new Transform({
        objectMode: true,
        transform(file, encoding, callback) {
            if (file.isNull()) return callback(null, file);
            if (file.isStream()) return callback(new PluginError('gulp-qunit', 'Streaming not supported'));
            run(file, options).then(() => {
                this.emit('gulp-qunit.finished', { passed: true });
                callback(null, file);
            }, err => {
                this.emit('gulp-qunit.finished', { passed: false });
                callback(new PluginError('gulp-qunit', `${file.relative}: ${err.message}`));
            });
        }
    });
};
