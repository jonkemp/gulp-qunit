const gulp = require('gulp');
const qunit = require('./index');

gulp.task('qunit:pass', () => gulp.src('./test/fixtures/passing.html').pipe(qunit()));
gulp.task('qunit:fail', () => gulp.src('./test/fixtures/failing.html').pipe(qunit()));
