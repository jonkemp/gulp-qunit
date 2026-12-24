const assert = require('assert');
const { spawnSync } = require('child_process');

describe('Gulp task exit status', function () {
    this.timeout(20000);

    function run(task, summary, status) {
        const result = spawnSync(process.execPath, [require('node:path').resolve(require.resolve('gulp'), '../bin/gulp.js'), task], {
            cwd: __dirname + '/..',
            encoding: 'utf8',
            timeout: 15000
        });
        assert.ifError(result.error);
        const output = result.stdout + result.stderr;
        assert(output.includes(summary), output);
        assert.strictEqual(result.status, status, output);
    }

    it('returns zero for passing assertions', () => {
        run('qunit:pass', '10 passed, 0 failed', 0);
    });

    it('returns a failure for failed assertions', () => {
        run('qunit:fail', '10 passed, 1 failed', 1);
    });
});
