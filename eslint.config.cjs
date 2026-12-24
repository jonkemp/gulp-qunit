const js = require('@eslint/js');
const globals = require('globals');
module.exports = [
    js.configs.recommended,
    { languageOptions: { sourceType: 'commonjs', globals: globals.node } },
    { files: ['test/*.js'], languageOptions: { globals: globals.mocha } },
    { files: ['index.js'], languageOptions: { globals: { document: 'readonly', window: 'readonly' } } }
];
