#!/usr/bin/env node
"use strict";

/**
 * Compares the current scores to those of version 1.x and writes
 * docs/scores-2.0.md. With --write, it also updates the fixture that the tests
 * use, spec/fixtures/scores-2.0.json. Do that only for intended changes.
 */
const fs = require("fs");
const path = require("path");
const lib = require("..");
const before = require("../spec/fixtures/scores-1.1.3.json");
const examples = require("../spec/fixtures/examples-1.2.0.json");

const root = path.join(__dirname, "..");
const codes = Object.values(lib.PasswordStrengthCode);
const bare = new lib.PasswordStrength();
const full = new lib.PasswordStrength().addCommonPasswords(lib.commonPasswords).addTrigraphMap(lib.trigraphs);

function row(cells) {
    return `| ${cells.join(" | ")} |`;
}

function table(header, rows) {
    return [row(header), row(header.map(() => "---")), ...rows.map(row)].join("\n");
}

// Rows are the old codes, columns the new ones.
function matrix(key, tester) {
    const counts = codes.map(() => codes.map(() => 0));

    for (const entry of before) {
        counts[codes.indexOf(entry[key].strengthCode)][codes.indexOf(tester.check(entry.password).strengthCode)] += 1;
    }

    const count = (test) => counts.flatMap((list, from) => list.filter((_, to) => test(from, to))).reduce((a, b) => a + b);
    const rows = counts.map((list, from) => {
        const total = list.reduce((a, b) => a + b);
        const up = list.slice(from + 1).reduce((a, b) => a + b, 0);

        return [codes[from], total, ...list, up, total - up - list[from]];
    });

    return [
        `Of ${before.length} passwords, ${count((from, to) => to > from)} moved up, ${count((from, to) => to < from)} moved down and ${count((from, to) => to === from)} stayed.`,
        table(["1.x", "Total", ...codes.map((code) => `2.0 ${code}`), "Up", "Down"], rows)
    ].join("\n\n");
}

function show(password) {
    const short = password.replace(/(.)\1{29,}/gu, (run, character) => `${character}…(${run.length}×)`);

    return `\`${short.replace(/\|/g, "\\|")}\``;
}

const exampleRows = examples.map((entry) => {
    const result = full.check(entry.password);
    const change = Math.sign(codes.indexOf(result.strengthCode) - codes.indexOf(entry.strengthCode));

    return [
        show(entry.password),
        entry.strengthCode,
        entry.bits.toFixed(1),
        result.strengthCode,
        result.entropyBits.toFixed(1),
        ["down", "", "up"][change + 1]
    ];
});

fs.writeFileSync(path.join(root, "docs/scores-2.0.md"), `Scores: 1.x and 2.0
===================

Made by \`util/compare-scores.js\`; do not edit. The passwords are made up or from the bundled list. More than half of the fixture is random characters. It has no real user passwords, so the counts do not predict what happens on a real site.


With both data files
--------------------

${matrix("full", full)}


Without data files
------------------

${matrix("bare", bare)}


Examples
--------

With both data files. The bits are what the strength code is based on.

${table(["Password", "1.x", "Bits", "2.0", "Bits", "Change"], exampleRows)}
`);

if (process.argv.includes("--write")) {
    const lines = before.map(({ password }) => JSON.stringify({ password, bare: bare.check(password), full: full.check(password) }));

    fs.writeFileSync(path.join(root, "spec/fixtures/scores-2.0.json"), `[\n    ${lines.join(",\n    ")}\n]\n`);
}
