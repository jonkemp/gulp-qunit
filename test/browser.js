const assert = require('node:assert/strict');
const path = require('node:path');
const Vinyl = require('vinyl');
const qunit = require('../index');

describe('browser integration', function () {
    this.timeout(15000);
    it('runs in a modern browser with the requested viewport', async () => {
        const stream = qunit({ viewport: { width: 912, height: 700 } });
        const file = new Vinyl({ path: path.resolve('test/fixtures/browser.html'), contents: Buffer.alloc(0) });
        const events = [];
        stream.on('gulp-qunit.finished', result => events.push(result));
        stream.end(file);
        const output = [];
        for await (const item of stream) output.push(item);
        assert.deepEqual(events, [{ passed: true }]);
        assert.deepEqual(output, [file]);
    });
});
