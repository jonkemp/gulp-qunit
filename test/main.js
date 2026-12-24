/* eslint-disable */
/* global describe, it */

const assert = require('assert');
const stripAnsi = require('strip-ansi');
const Vinyl = require('vinyl');
const path = require('path');
const qunit = require('../index');
const out = process.stdout.write;

describe('gulp-qunit', function() {
    this.timeout(10000);

    afterEach(() => {
        process.stdout.write = out;
    });

    it('tests should pass', done => {
        const stream = qunit();

        stream.once('error', err => {
            process.stdout.write = out;
            done(err);
        });
        process.stdout.write = str => {
            //out(str);
            str = stripAnsi(str);

            if (/10 passed. 0 failed./.test(str)) {
                assert(true);
                process.stdout.write = out;
                done();
            }
        };

        stream.write(new Vinyl({
            path: './test/fixtures/passing.html',
            contents: Buffer.from('')
        }));

        stream.end();
    });

    it('reports failed assertions before erroring without forwarding the file', done => {
        const stream = qunit();
        const events = [];
        stream.on('gulp-qunit.finished', result => events.push(result));
        stream.on('data', () => assert.fail('forwarded failed file'));
        stream.once('error', err => {
            assert.strictEqual(err.plugin, 'gulp-qunit');
            assert(/failing.html/.test(err.message));
            assert.deepStrictEqual(events, [{ passed: false }]);
            done();
        });
        stream.end(new Vinyl({ path: './test/fixtures/failing.html', contents: Buffer.from('') }));
    });

    it('tests should not be affected by console.log in test code', done => {
        const stream = qunit();

        stream.once('error', err => {
            process.stdout.write = out;
            done(err);
        });
        process.stdout.write = str => {
            //out(str);
            str = stripAnsi(str);

            if (/10 passed. 0 failed./.test(str)) {
                assert(true);
                process.stdout.write = out;
                done();
            }
        };

        stream.write(new Vinyl({
            path: './test/fixtures/console-log.html',
            contents: Buffer.from('')
        }));

        stream.end();
    });

    it('tests should pass with options', done => {
        const stream = qunit({'phantomjs-options': ['--ssl-protocol=any']});

        stream.once('error', err => {
            process.stdout.write = out;
            done(err);
        });
        process.stdout.write = str => {
            //out(str);
            str = stripAnsi(str);

            if (/10 passed. 0 failed./.test(str)) {
                assert(true);
                process.stdout.write = out;
                done();
            }
        };

        stream.write(new Vinyl({
            path: './test/fixtures/passing.html',
            contents: Buffer.from('')
        }));

        stream.end();
    });

    it('tests should pass with more than one options', done => {
        const stream = qunit({'phantomjs-options': ['--ignore-ssl-errors=true', '--web-security=false']});

        stream.once('error', err => {
            process.stdout.write = out;
            done(err);
        });
        process.stdout.write = str => {
            str = stripAnsi(str);

            if (/10 passed. 0 failed./.test(str)) {
                assert(true);
                process.stdout.write = out;
                done();
            }
        };

        stream.write(new Vinyl({
            path: './test/fixtures/passing.html',
            contents: Buffer.from('')
        }));

        stream.end();
    });

    it('should set custom viewport', done => {
        const stream = qunit({'page': {
                viewportSize: { width: 1280, height: 800 }
            }});

        stream.once('error', err => {
            process.stdout.write = out;
            done(err);
        });
        process.stdout.write = str => {
            //out(str);
            str = stripAnsi(str);

            if (/2 passed. 0 failed./.test(str)) {
                assert(true);
                process.stdout.write = out;
                done();
            }
        };

        stream.write(new Vinyl({
            path: './test/fixtures/custom-viewport.html',
            contents: Buffer.from('')
        }));

        stream.end();
    });

    it('passes runner timeouts to the stream', done => {
        const stream = qunit({ timeout: 1 });
        let output = '';
        process.stdout.write = str => { output += str; };
        stream.once('error', err => {
            process.stdout.write = out;
            assert.strictEqual(err.plugin, 'gulp-qunit');
            assert(/timeout of 1 seconds has expired/.test(output));
            done();
        });
        stream.end(new Vinyl({ path: './test/fixtures/async.html', contents: Buffer.from('') }));
    });

    it('tests should not run when passing --help to PhantomJS', done => {
        const stream = qunit({'phantomjs-options': ['--help']});

        stream.once('error', err => {
            process.stdout.write = out;
            done(err);
        });
        process.stdout.write = str => {
            //out(str);

            if (/10 passed. 0 failed./.test(str)) {
                assert(false, 'No tests should run when passing --help to PhantomJS');
                process.stdout.write = out;
                done();
                return;
            }

            const lines = str.split('\n');
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                if (/.*--help.*Shows this message and quits/.test(line)) {
                    assert(true);
                    process.stdout.write = out;
                    done();
                }
            }
        };

        stream.write(new Vinyl({
            path: './test/fixtures/passing.html',
            contents: Buffer.from('')
        }));

        stream.end();
    });

    it('tests should pass with absolute source paths', done => {
        const stream = qunit();

        stream.once('error', err => {
            process.stdout.write = out;
            done(err);
        });
        process.stdout.write = str => {
            //out(str);
            str = stripAnsi(str);

            if (/10 passed. 0 failed./.test(str)) {
                assert(true);
                process.stdout.write = out;
                done();
            }
        };

        stream.write(new Vinyl({
            path: path.resolve('./test/fixtures/passing.html'),
            contents: Buffer.from('')
        }));

        stream.end();
    });

    it('reports success before forwarding the original file', done => {
        const stream = qunit();
        const file = new Vinyl({ path: './test/fixtures/passing.html', contents: Buffer.from('') });
        const events = [];
        stream.on('gulp-qunit.finished', result => events.push(result));
        stream.once('error', done);
        stream.once('data', output => {
            assert.strictEqual(output, file);
            assert.deepStrictEqual(events, [{ passed: true }]);
            done();
        });
        stream.end(file);
    });

    it('reports a missing runner executable once', done => {
        const stream = qunit({ binPath: path.resolve('test/missing-executable') });
        stream.on('error', err => {
            assert(/ENOENT/.test(err.message));
            done();
        });
        stream.end(new Vinyl({ path: './test/fixtures/passing.html', contents: Buffer.from('') }));
    });

});
