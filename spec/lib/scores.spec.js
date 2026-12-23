"use strict";

const lib = require("../..");

// Many sites enforce these scores, so they must not change by accident. After
// an intended change, run `util/compare-scores.js --write`. It also compares
// the scores to version 1.1.3, in docs/scores-2.0.md.
describe("scores of made-up passwords", function () {
    const fixture = require("../fixtures/scores-2.0.json");
    const bare = new lib.PasswordStrength();
    const full = new lib.PasswordStrength().addCommonPasswords(lib.commonPasswords).addTrigraphMap(lib.trigraphs);

    // The last digits of Math.log2() may differ between JavaScript engines.
    function round(result) {
        return Object.fromEntries(Object.entries(result).map(([key, value]) => {
            return [key, typeof value === "number" ? Number(value.toFixed(8)) : value];
        }));
    }

    function differences(tester, key) {
        return fixture.filter((entry) => {
            return JSON.stringify(round(tester.check(entry.password))) !== JSON.stringify(round(entry[key]));
        }).map((entry) => entry.password);
    }

    it("has a useful number of passwords", function () {
        expect(fixture.length).toBeGreaterThan(300);
    });
    it("is the same without data files", function () {
        expect(differences(bare, "bare")).toEqual([]);
    });
    it("is the same with data files", function () {
        expect(differences(full, "full")).toEqual([]);
    });
});

describe("unusual input", function () {
    const full = new lib.PasswordStrength().addCommonPasswords(lib.commonPasswords).addTrigraphMap(lib.trigraphs);

    it("gives a finite score to long passwords", function () {
        // Every number is different, so little of this is a repeat.
        const long = Array.from({ length: 4000 }, (_, i) => (i * 7919 % 46656).toString(36)).join("");
        const result = full.check(long);

        expect(result.trigraphEntropyBits).toBeGreaterThan(1000);
        expect(Number.isFinite(result.trigraphEntropyBits)).toBe(true);
        expect(result.strengthCode).toBe("VERY_STRONG");
    });
    it("never subtracts bits for a letter that is easy to predict", function () {
        const tester = new lib.PasswordStrength().addTrigraphMap({ abc: 10000 });

        expect(tester.check("abc").trigraphEntropyBits).toBeCloseTo(2 * Math.log2(26));
    });
    it("has no code when there is no password", function () {
        for (const value of ["", null, undefined, 0, 12345678, true, {}]) {
            const result = full.check(value);

            expect(result.strengthCode).toBe(null);
            expect(result.charsets).toBe(null);
            expect(result.trigraphEntropyBits).toBe(0);
        }
        expect(new lib.PasswordStrength().check("").trigraphEntropyBits).toBe(null);
    });
    it("throws for arrays and similar objects", function () {
        expect(() => full.check(["abc"])).toThrowError(TypeError);
        expect(() => full.check({ length: 3 })).toThrowError(TypeError);
    });
    it("does not confuse passwords with built-in property names", function () {
        for (const password of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
            expect(full.check(password).commonPassword).toBe(false);
        }
    });
    it("does not keep the password", function () {
        const tester = new lib.PasswordStrength().addCommonPasswords(["abc"]);
        const before = Object.keys(tester);

        tester.check("Unique-Mango-77");
        expect(Object.keys(tester)).toEqual(before);
        expect(JSON.stringify(tester)).not.toContain("Mango");
    });
});

describe("PasswordStrengthCode", function () {
    it("exists at run time and matches the results", function () {
        const tester = new lib.PasswordStrength();
        const codes = [10, 40, 60, 70, 90].map((bits) => tester.determineStrength({ shannonEntropyBits: bits }));

        expect(codes).toEqual(Object.values(lib.PasswordStrengthCode));
        expect(Object.keys(lib.PasswordStrengthCode)).toEqual(codes);
    });
    it("can be imported by name from an ES module", async function () {
        const module = await import("../../lib/node.js");

        expect(module.PasswordStrengthCode).toBe(lib.PasswordStrengthCode);
        expect(module.commonPasswords).toBe(lib.commonPasswords);
        expect(module.trigraphs).toBe(lib.trigraphs);
    });
});
