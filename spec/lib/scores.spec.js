"use strict";

const lib = require("../..");

// Many sites enforce these scores, so they must not change by accident.
// The fixture holds the results of version 1.1.3 for made-up passwords.
describe("scores compared to version 1.1.3", function () {
    const fixture = require("../fixtures/scores-1.1.3.json");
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
        const single = full.check("x7Q".repeat(40)).trigraphEntropyBits;
        const long = full.check("x7Q".repeat(4000));

        expect(long.trigraphEntropyBits / single).toBeCloseTo(100, 0);
        expect(long.strengthCode).toBe("VERY_STRONG");
    });
    it("gives a finite score when every letter is easy to predict", function () {
        const tester = new lib.PasswordStrength().addTrigraphMap({ aaa: 9999 });

        // Each trigraph is worth log2(26 / 10000) bits.
        expect(tester.check("a".repeat(1002)).trigraphEntropyBits).toBeCloseTo(1000 * Math.log2(0.0026) + 2 * Math.log2(26), 3);
    });
    it("takes time in proportion to the length", function () {
        const start = Date.now();

        full.check("aB3$ é".repeat(200000));

        // About 0.1 seconds. Quadratic work would take many minutes.
        expect(Date.now() - start).toBeLessThan(10000);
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
