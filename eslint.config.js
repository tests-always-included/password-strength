"use strict";

const globals = require("globals");
const js = require("@eslint/js");

module.exports = [
    js.configs.recommended,
    {
        files: ["lib/**/*.js", "example/**/*.js"],
        languageOptions: {
            // This code runs in browsers without a build step.
            ecmaVersion: 5,
            sourceType: "script",
            globals: { ...globals.browser, ...globals.commonjs }
        }
    },
    {
        files: ["eslint.config.js", "spec/**/*.js"],
        languageOptions: {
            sourceType: "commonjs",
            globals: { ...globals.node, ...globals.jasmine }
        }
    }
];
