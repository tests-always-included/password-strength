#!/usr/bin/env node
"use strict";

/**
 * Builds a trigraph table, such as data/trigraphs-es.json, from plain text.
 * See "Making a table" in data/README.md.
 *
 * The number for "abc" is how often "c" follows "ab", multiplied by 10,000.
 * An underscore is the start or the end of a word.
 */
const readline = require("readline");

const usage = `Usage: util/build-trigraphs.js --alphabet=LETTERS [OPTIONS] < corpus > table.json

  --alphabet=LETTERS  The lowercase letters of the language. Anything else in
                      the text ends a word.
  --format=FORMAT     text     Plain text (default)
                      tatoeba  Tatoeba sentences: id, language, text
                      google   Google Books 1-grams, version 2 or 3
  --from=YEAR         Google Books only: the first year to use (default 1990)
  --to=YEAR           Google Books only: the last year to use (default 2010)
  --min-count=N       Skip letter pairs seen fewer than N times (default 100)
  --min-value=N       Leave out values below N, which barely change a score
                      (default 10, meaning 0.1%)
`;

function readOptions(args) {
    const options = { alphabet: "", format: "text", from: 1990, to: 2010, "min-count": 100, "min-value": 10 };

    for (const arg of args) {
        const match = /^--([a-z-]+)=(.*)$/su.exec(arg);

        if (!match || !Object.hasOwn(options, match[1])) {
            throw new Error(`Unknown option: ${arg}`);
        }

        const [, name, value] = match;

        options[name] = typeof options[name] === "number" ? Number(value) : value;

        if (Number.isNaN(options[name])) {
            throw new Error(`Not a number: ${arg}`);
        }
    }

    if (!options.alphabet) {
        throw new Error("--alphabet is required.");
    }

    if (!["text", "tatoeba", "google"].includes(options.format)) {
        throw new Error(`Unknown format: ${options.format}`);
    }

    return options;
}

// Returns the text of one line and how many times to count it.
function parseLine(line, options) {
    if (options.format === "tatoeba") {
        return [line.split("\t")[2] || "", 1];
    }

    if (options.format === "google") {
        // Version 2: word, year, count, books
        // Version 3: word, then one "year,count,books" for each year
        const [word, ...rest] = line.split("\t");
        const years = rest.length === 3 && !rest[0].includes(",") ? [rest] : rest.map((item) => item.split(","));
        let count = 0;

        for (const [year, matches] of years) {
            if (Number(year) >= options.from && Number(year) <= options.to) {
                count += Number(matches);
            }
        }

        return [word.replace(/_[A-Z]+$/u, ""), count];
    }

    return [line, 1];
}

async function countTrigraphs(input, options) {
    const alphabet = new Set(options.alphabet.normalize("NFC").toLowerCase());
    const counts = new Map();

    for await (const line of readline.createInterface({ input, crlfDelay: Infinity })) {
        const [text, times] = parseLine(line, options);

        if (!times) {
            continue;
        }

        let first = "_";
        let second = "_";

        for (const character of `${text.normalize("NFC").toLowerCase()} `) {
            const third = alphabet.has(character) ? character : "_";

            // "__a" is not used for scores, so it is not counted.
            if (second !== "_") {
                const key = first + second + third;

                counts.set(key, (counts.get(key) || 0) + times);
            }

            first = third === "_" ? "_" : second;
            second = third;
        }
    }

    return counts;
}

function buildTable(counts, options) {
    const totals = new Map();
    const table = {};

    function pair(key) {
        return Array.from(key).slice(0, 2).join("");
    }

    for (const [key, count] of counts) {
        totals.set(pair(key), (totals.get(pair(key)) || 0) + count);
    }

    // Sorted by code point, so the same corpus always gives the same file.
    for (const key of Array.from(counts.keys()).sort()) {
        const total = totals.get(pair(key));
        const value = Math.floor(counts.get(key) / total * 10000);

        if (total >= options["min-count"] && value >= options["min-value"]) {
            table[key] = value;
        }
    }

    return table;
}

async function main() {
    let options;

    try {
        options = readOptions(process.argv.slice(2));
    } catch (error) {
        process.stderr.write(`${error.message}\n\n${usage}`);
        process.exitCode = 1;

        return;
    }

    process.stdout.write(JSON.stringify(buildTable(await countTrigraphs(process.stdin, options), options)));
}

main();
