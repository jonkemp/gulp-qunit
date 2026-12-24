const path = require('path');
const childProcess = require('child_process');
const PluginError = require('plugin-error');
const log = require('fancy-log');
const chalk = require('chalk');
const through = require('through2');
const phantomjs = require('phantomjs-prebuilt');

module.exports = params => {
    const options = params || {};
    const binPath = options.binPath || phantomjs.path;

    return through.obj(function (file, enc, cb) {
        const absolutePath = path.resolve(file.path);
        const isAbsolutePath = absolutePath.indexOf(file.path) >= 0;
        let childArgs = [];
        const runner = options.runner || require.resolve('qunit-phantomjs-runner');
        let proc;
        let runnerError;

        if (options['phantomjs-options'] && options['phantomjs-options'].length) {
            if (Array.isArray(options['phantomjs-options'])) {
                childArgs = childArgs.concat(options['phantomjs-options']);
            } else {
                childArgs.push(options['phantomjs-options']);
            }
        }

        childArgs.push(
            runner,
            (isAbsolutePath ? `file:///${absolutePath.replace(/\\/g, '/')}` : file.path)
        );

        if (options.timeout) {
            childArgs.push(options.timeout);
        }

        if (options.page) {
            // Push default timeout value unless specified otherwise
            if (!options.timeout) {
                childArgs.push(5);
            }

            childArgs.push(JSON.stringify(options.page));
        }

        if (file.isNull()) {
            cb(null, file);
            return;
        }

        if (file.isStream()) {
            cb(new PluginError('gulp-qunit', 'Streaming not supported'));
            return;
        }

        log(`Testing ${chalk.blue(file.relative)}`);

        try {
            proc = childProcess.spawn(binPath, childArgs);
        } catch (e) {
            cb(new PluginError('gulp-qunit', e));
            return;
        }

        proc.stdout.on('data', data => {
            let out;
            let test;
            let message;
            const line = data.toString().trim();

            try {
                out = JSON.parse(line);
            } catch (err) {
                log(line);
                return;
            }

            if (out.exceptions) {
                for (test in out.exceptions) {
                    log(`\n${chalk.red('Test failed')}: ${chalk.red(test)}: \n${out.exceptions[test].join('\n  ')}`);
                }
            }

            if (out.result) {
                message = `Took ${out.result.runtime} ms to run ${out.result.total} tests. ${out.result.passed} passed, ${out.result.failed} failed.`;

                log(out.result.failed > 0 ? chalk.red(message) : chalk.green(message));
            }
        });

        proc.stderr.on('data', data => {
            const stderr = data.toString().trim();

            log(stderr);
            runnerError = runnerError || new PluginError('gulp-qunit', stderr);
        });

        // A failed spawn emits both error and close. Complete the transform only once.
        proc.once('error', err => {
            runnerError = new PluginError('gulp-qunit', err);
        });

        proc.once('close', (code, signal) => {
            if (!runnerError && code !== 0) {
                const reason = code === 1 ? 'QUnit failed' :
                    `PhantomJS exited with ${signal || code}`;

                runnerError = new PluginError('gulp-qunit', `${reason} in ${file.relative}`);
            }

            this.emit('gulp-qunit.finished', { passed: !runnerError });

            if (runnerError) {
                cb(runnerError);
                return;
            }

            log(`gulp-qunit: ${chalk.green('✔ ')}QUnit assertions all passed in ${chalk.blue(file.relative)}`);
            cb(null, file);
        });
    });
};
