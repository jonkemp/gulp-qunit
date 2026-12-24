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

    function checkOutput(done, filename, options, expected, forbidden) {
        const stream = qunit(options);
        let output = '';

        process.stdout.write = str => { output += stripAnsi(str); };
        stream.once('error', err => {
            process.stdout.write = out;
            done(err);
        });
        stream.once('end', () => {
            process.stdout.write = out;
            assert(expected.test(output), output);
            if (forbidden) {
                assert(!forbidden.test(output), output);
            }
            done();
        });
        stream.resume();
        stream.end(new Vinyl({ path: filename, contents: Buffer.from('') }));
    }

    const passing = './test/fixtures/passing.html';
    const summary = /10 passed, 0 failed/;

    it('tests should pass', done => {
        checkOutput(done, passing, null, summary);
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

    it('handles console.log in test code', done => {
        checkOutput(done, './test/fixtures/console-log.html', null, summary);
    });

    it('passes a PhantomJS option', done => {
        checkOutput(done, passing, { 'phantomjs-options': ['--ssl-protocol=any'] }, summary);
    });

    it('passes multiple PhantomJS options', done => {
        checkOutput(done, passing, {
            'phantomjs-options': ['--ignore-ssl-errors=true', '--web-security=false']
        }, summary);
    });

    it('sets a custom viewport', done => {
        checkOutput(done, './test/fixtures/custom-viewport.html', {
            page: { viewportSize: { width: 1280, height: 800 } }
        }, /2 passed, 0 failed/);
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

    it('shows PhantomJS help without running tests', done => {
        checkOutput(done, passing, { 'phantomjs-options': ['--help'] }, /--help.*Shows this message and quits/, summary);
    });

    it('accepts absolute source paths', done => {
        checkOutput(done, path.resolve(passing), null, summary);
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
