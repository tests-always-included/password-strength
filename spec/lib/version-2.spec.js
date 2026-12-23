"use strict";

const { execFileSync } = require("child_process");
const path = require("path");
const lib = require("../..");
const spanish = require("../../data/trigraphs-es.json");
const examples = require("../fixtures/examples-1.2.0.json");

const codes = Object.values(lib.PasswordStrengthCode);
const full = new lib.PasswordStrength().addCommonPasswords(lib.commonPasswords).addTrigraphMap(lib.trigraphs);

// An empty table counts every letter, which makes the numbers easy to predict.
const plain = new lib.PasswordStrength().addTrigraphMap({});

function bits(password) {
    return plain.check(password).trigraphEntropyBits;
}

function rank(password, tester = full) {
    return codes.indexOf(tester.check(password).strengthCode);
}

describe("symbols at the start and end", function () {
    it("count", function () {
        expect(bits("!")).toBeCloseTo(Math.log2(11));
        expect(bits("%a7!")).toBeCloseTo(4 * Math.log2(26 + 10 + 11 + 21));
        expect(full.check("Kp3#zQ9$v!").entropyBits).toBeGreaterThan(full.check("Kp3#zQ9").entropyBits + 10);
    });
    it("count when there is nothing else", function () {
        expect(full.check("$$$$$$").trigraphEntropyBits).toBeCloseTo(Math.log2(21) + Math.log2(6));
        expect(full.check("&<?_(;%[").trigraphEntropyBits).toBeGreaterThan(35);
    });
    it("do not change the score of the word inside", function () {
        // "_que" and "te_" still match at the start and end of the word.
        const tester = new lib.PasswordStrength().addTrigraphMap({ _qu: 9468, te_: 1678 });

        expect(tester.checkTrigraph("!quote?", 37) - tester.checkTrigraph("quote", 37)).toBeCloseTo(2 * Math.log2(37));
    });
    it("count for other alphabets", function () {
        expect(bits("я")).toBeCloseTo(Math.log2(33));
        expect(full.check("éclair").trigraphEntropyBits).toBeGreaterThan(full.check("clair").trigraphEntropyBits + 4);
    });
});

describe("repeats", function () {
    it("gives a long run few bits", function () {
        expect(bits("!".repeat(1000))).toBeCloseTo(Math.log2(11) + Math.log2(1000));

        // Pairs of letters are normal.
        expect(bits("aa")).toBeCloseTo(2 * Math.log2(26));
        expect(bits("a".repeat(16))).toBeCloseTo(2 * Math.log2(26) + Math.log2(15));
        expect(full.check("a".repeat(16)).strengthCode).toBe("VERY_WEAK");
    });
    it("finds repeated blocks", function () {
        // Two more letters are needed to recognize the block.
        expect(bits("xkcd".repeat(50))).toBeCloseTo(6 * Math.log2(26) + Math.log2(195));
        expect(rank("abcabcabcabcabcabc")).toBe(0);
        expect(rank("!?".repeat(50))).toBe(0);
    });
    it("adds a bit when the case is different", function () {
        expect(bits("abcdabcD") - bits("abcdabcd")).toBeGreaterThan(1);
        expect(bits("Aaaa")).toBeLessThan(bits("Abcd") - 5);
    });
    it("finds symbols that are next to each other on the keyboard", function () {
        expect(bits("!@#$%^&*()")).toBeCloseTo(Math.log2(32) + Math.log2(10));
        expect(bits(")(*&^%$#@!")).toBeCloseTo(Math.log2(32) + Math.log2(10));
    });
    it("finds runs in the alphabet and on the keyboard", function () {
        const runs = {
            Latin: "abcdefghijklmnopqrstuvwxyz",
            "part of Latin": "hijklmno",
            Cyrillic: "абвгдеёжзийклмнопрстуфхцчшщъыьэюя",
            "Cyrillic without ё": "абвгдежзийклмнопрстуфхцчшщъыьэюя",
            Greek: "αβγδεζηθικλμνξοπρστυφχψω",
            digits: "1234567890123",
            QWERTY: "qwertyuiop",
            "QWERTY, middle row": "asdfghjkl",
            "QWERTY, bottom row": "zxcvbnm,./",
            QWERTZ: "qwertzuiopü",
            "QWERTZ, middle row": "asdfghjklöä",
            "QWERTZ, bottom row": "yxcvbnm",
            AZERTY: "azertyuiop",
            "AZERTY, middle row": "qsdfghjklm",
            Russian: "йцукенгшщзхъ",
            "Russian, middle row": "фывапролджэ",
            "Russian, bottom row": "ячсмитьбю",
            columns: "1qaz2wsx3edc4rfv",
            "columns from below": "zaq1xsw2cde3",
            "columns down and up": "1qazxsw23edc",
            "columns without digits": "qazwsxedcrfv",
            "two rows": "1q2w3e4r5t6y7u"
        };

        for (const [name, run] of Object.entries(runs)) {
            for (const text of [run, Array.from(run).reverse().join("")]) {
                const characters = Array.from(text);

                // Three characters count as usual, and the rest is a repeat.
                const expected = bits(characters.slice(0, 3).join("")) + Math.log2(characters.length - 2);

                // The first three can have fewer kinds of characters.
                expect(bits(text)).withContext(`${name}: ${text}`).toBeLessThan(expected + 6);
                expect(bits(text)).withContext(`${name}: ${text}`).toBeGreaterThan(expected - 1);
                expect(bits(text.toUpperCase())).withContext(`${name}: ${text}`).toBeLessThan(expected + 14);
            }
        }
    });
    it("finds keyboard runs inside of longer passwords", function () {
        // "r", "t" and "y" are worth two bits together.
        expect(bits("Kp3#qwertyZ9") - bits("Kp3#qwe")).toBeCloseTo(Math.log2(4) + 2 * Math.log2(83));
        expect(bits("giraffe1234567890")).toBeLessThan(bits("giraffe123") + 4);

        expect(bits("Kp3#abcdefZ9") - bits("Kp3#abc")).toBeCloseTo(Math.log2(4) + 2 * Math.log2(83));

        // Another run starts again.
        expect(bits("asdfqwer")).toBeCloseTo(6 * Math.log2(26) + 2);
        expect(bits("abcd1234")).toBeCloseTo(6 * Math.log2(36) + 2);
        expect(bits("abcdqwerty")).toBeCloseTo(6 * Math.log2(26) + 1 + Math.log2(4));
        expect(bits("abcdefgh12345678")).toBeCloseTo(6 * Math.log2(36) + 2 * Math.log2(6));
    });
    it("never gives fewer bits when a run continues or another one starts", function () {
        const parts = ["abcd", "ZYXW", "1234", "4321", "qwerty", "uiop", "1qaz", "абвгдеж", "йцук", "!@#", "aaa", "Kp"];

        for (const text of parts.flatMap((a) => parts.flatMap((b) => parts.map((c) => a + b + c)))) {
            let previous = 0;

            for (const end of Array.from(text).keys()) {
                const next = bits(text.slice(0, end + 1));

                if (next < previous - 1e-9) {
                    fail(`${text.slice(0, end + 1)}: ${previous} to ${next}`);
                }

                previous = next;
            }
        }
    });
    it("adds a bit when the case changes in a run", function () {
        const base = bits("ZXcvbn") - bits("ZXc");

        expect(base).toBeCloseTo(Math.log2(4));
        expect(bits("ZXcVbn") - bits("ZXc")).toBeCloseTo(Math.log2(4) + 2);
    });
    it("needs four letters or digits in the same direction", function () {
        for (const text of ["qwe", "123", "abc", "asdsa", "abcba", "first", "hijack", "nope", "defend", "power", "expert", "reward", "desert", "собака", "Kp3#zQ9", "f8Kq2ZrX7m"]) {
            const size = plain.check(text).charsetSize;

            expect(bits(text)).withContext(text).toBeCloseTo(text.length * Math.log2(size));
        }

        // The few words with a longer run lose one letter at most.
        expect(bits("poverty")).toBeCloseTo(6 * Math.log2(26) + 1);
        expect(bits("understudy")).toBeCloseTo(9 * Math.log2(26) + 1);
        expect(bits("кенгуру")).toBeCloseTo(6 * Math.log2(33) + 1);
    });
    it("does not rate runs higher than version 1.x", function () {
        // The bits in 1.x, with both data files
        const before = { "qwertz!": 29, "йцукенгшщз": 33.2, "йцукенгшщз!": 38, "фывапролд": 28.5, "ячсмитьбю!": 33, "йцукен!": 20, "qwertyuiop[]": 46, abcdefghijkl: 55, "абвгдежзий": 33, "αβγδεζηθ": 24 };

        for (const [password, old] of Object.entries(before)) {
            expect(rank(password)).withContext(password).toBeLessThanOrEqual(codes.indexOf(full.determineStrength({ trigraphEntropyBits: old })));
        }
    });
    it("gives fewer bits to a symbol that was used before", function () {
        expect(bits("$@@$$@$@$$@@$@@$@$$$")).toBeLessThan(40);
        expect(bits("copper-lantern-orbit")).toBeLessThan(bits("copper-lantern_orbit"));
    });
    it("does not make padding strong", function () {
        for (const word of ["hunter2", "giraffe", "mango7", "Kp3#zQ9"]) {
            for (const padding of ["!", ".", "~", "a", "7", "!?", "abc"]) {
                const add = (count) => [word + padding.repeat(count), padding.repeat(count) + word];

                // The first few count, but hundreds more are worth very little.
                expect(bits(add(400)[0])).toBeLessThan(bits(add(4)[0]) + 9);
                expect(bits(add(400)[1])).toBeLessThan(bits(add(4)[1]) + 9);

                if (padding.length === 1 && word !== "Kp3#zQ9") {
                    expect(Math.max(...add(400).map((password) => rank(password)))).withContext(word + padding).toBeLessThan(3);
                }
            }
        }
        expect(full.check(`hunter2${"!".repeat(10)}`).strengthCode).toBe("VERY_WEAK");
        expect(full.check(`${"~".repeat(200)}hunter2${"!".repeat(200)}`).strengthCode).toBe("WEAK");
    });
    it("does not make padding strong without data files either", function () {
        expect(rank("hunter2".padEnd(1000, "!"), new lib.PasswordStrength())).toBeLessThan(3);
    });
    it("never gives fewer bits to a longer password", function () {
        for (const { password } of examples) {
            let previous = 0;

            // A combining mark or joiner can change the character before it.
            if (/^[\p{L}\p{N}\p{P}\p{S} ]+$/u.test(password)) {
                for (const end of Array.from(password).keys()) {
                    const next = bits(Array.from(password).slice(0, end + 1).join(""));

                    expect(next).withContext(password).toBeGreaterThan(previous - 1e-9);
                    previous = next;
                }
            }
        }
    });
    it("hardly changes the score of random letters and digits", function () {
        const password = "f8Kq2ZrX7mWc4TbN9pLs";

        expect(bits(password)).toBeCloseTo(20 * Math.log2(62));
    });
});

describe("common passwords", function () {
    it("are always VERY_WEAK", function () {
        const wrong = lib.commonPasswords.filter((password) => password && full.check(password).strengthCode !== "VERY_WEAK");

        expect(wrong).toEqual([]);
        expect(full.determineStrength({ commonPassword: true, trigraphEntropyBits: 100 })).toBe("VERY_WEAK");
        expect(full.determineStrength({ commonPassword: true, shannonEntropyBits: 100 })).toBe("VERY_WEAK");
    });
    it("lower the score with symbols and digits around them", function () {
        for (const password of ["Dragon!", "!!dragon!!", "DRAGON123!", "123456!!!!!!!", "~~~123456", "dragonя"]) {
            const result = full.check(password);

            expect(result.commonPassword).withContext(password).toBe(false);
            expect(result.strengthCode).withContext(password).toBe("VERY_WEAK");
            expect(result.entropyBits).toBeLessThan(result.trigraphEntropyBits);
        }
    });
    it("do not matter inside other letters", function () {
        const result = full.check("dragonKwzPq");

        expect(result.entropyBits).toBe(result.trigraphEntropyBits);
    });
    it("can come from several lists", function () {
        const tester = new lib.PasswordStrength().addCommonPasswords(["one", "two"]).addCommonPasswords("two\nПароль");

        expect(tester.commonPasswords).toEqual(["one", "two", "Пароль"]);
        expect(tester.check("one").commonPassword).toBe(true);
        expect(tester.check("ПАРОЛЬ").commonPassword).toBe(true);
        expect(tester.check("three").commonPassword).toBe(false);
        expect(tester.addCommonPasswords().check("one").commonPassword).toBe(null);
    });
    it("notices changes to the property", function () {
        const tester = new lib.PasswordStrength().addCommonPasswords(["one"]);

        tester.check("one");
        tester.commonPasswords.push("two");
        expect(tester.check("two").commonPassword).toBe(true);
        tester.commonPasswords = ["three"];
        expect(tester.check("one").commonPassword).toBe(false);
    });
    it("rates no weak password higher than version 1.x", function () {
        const higher = examples.filter((entry) => rank(entry.password) > codes.indexOf(entry.strengthCode)).map((entry) => entry.password);

        // Each of these has characters at an end that did not count before.
        expect(higher).toEqual([
            "$@@$MONEY$@$$@@$$$@@@",
            "mango!!!!!!!!!!",
            "Kp3#zQ9!!!",
            "#Kp3zQ9$v!",
            "пароль123",
            "йцукенgiraffe",
            "密码密码",
            "我喜欢喝绿茶和咖啡"
        ]);
    });
});

describe("Unicode", function () {
    it("counts an emoji as one character", function () {
        for (const emoji of ["😀", "👍🏽", "👨‍👩‍👧‍👦", "🇫🇷", "1️⃣", "❤️", "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "🏳️‍🌈"]) {
            const result = full.check(`${emoji}a${emoji}`);

            expect(result.passwordLength).withContext(emoji).toBe(3);
            expect(result.charsets.other).withContext(emoji).toBe(emoji);
            expect(result.charsetSize).withContext(emoji).toBe(26 + 128);
        }
    });
    it("never returns half of an emoji", function () {
        expect(full.check("😀🚀😁").charsets.other).toBe("😀🚀😁");
        expect(full.otherChars("\uD83D")).toBe("\uFFFD");
        expect(full.check("x\uDE00").charsets.other).toBe("\uFFFD");
    });
    it("gives the same result for each way to type an accent", function () {
        const [composed, decomposed] = ["NFC", "NFD"].map((form) => full.check("Contraseña-é7".normalize(form)));

        expect(composed).toEqual(decomposed);
        expect(composed.passwordLength).toBe(13);
        expect(composed.charsets.other).toBe("ñé");
    });
    it("counts the code points of other text", function () {
        // Devanagari vowel signs are separate characters, as NIST counts them.
        expect(full.check("हिन्दी").passwordLength).toBe(6);
        expect(full.check("한국어".normalize("NFD")).passwordLength).toBe(3);
    });
    it("knows the size of alphabets", function () {
        const size = (password) => full.check(password).charsetSize;

        expect(size("пароль")).toBe(33);
        expect(size("Пароль")).toBe(66);
        expect(size("λόγος")).toBe(24);
        expect(size("密码")).toBe(600);
        expect(size("ひらカタ")).toBe(160);
        expect(size("fiancé")).toBe(26 + 32);
        expect(size("five£")).toBe(26 + 32);
    });
    it("does not give other characters more bits because of one Unicode character", function () {
        expect(bits("password密")).toBeCloseTo(8 * Math.log2(26) + Math.log2(626));
    });
    it("uses the lower score when a server could change the characters", function () {
        const fullWidth = full.check("ｐａｓｓｗｏｒｄ");

        expect(fullWidth.commonPassword).toBe(true);
        expect(fullWidth.charsets.other).toBe("ｐａｓｗｏｒｄ");
        expect(full.check("ｇｉｒａｆｆｅ").entropyBits).toBeLessThan(full.check("giraffe").entropyBits + 1e-9);
    });
    it("supports added charsets", function () {
        const tester = new lib.PasswordStrength();

        tester.charsets.greek = "αβγ";
        expect(tester.check("αβ1").charsets).toEqual(jasmine.objectContaining({ greek: true, number: true, other: "" }));
        expect(tester.check("αβ1").charsetSize).toBe(13);
    });
});

describe("several trigraph tables", function () {
    const one = { _ab: 5000, abc: 5000 };
    const two = { bc_: 9000 };

    it("uses the lowest score", function () {
        const scores = [one, two].map((table) => new lib.PasswordStrength().addTrigraphMap(table).check("abc").trigraphEntropyBits);
        const both = new lib.PasswordStrength().addTrigraphMap(one).addTrigraphMap(two);

        expect(scores[0]).not.toBe(scores[1]);
        expect(both.check("abc").trigraphEntropyBits).toBe(Math.min(...scores));
    });
    it("keeps the first table in its property and removes all of them", function () {
        const tester = new lib.PasswordStrength().addTrigraphMap(one).addTrigraphMap(one).addTrigraphMap(two).addTrigraphMap(two);

        expect(tester.trigraph).toBe(one);
        expect(tester.moreTrigraphs).toEqual([two]);
        tester.addTrigraphMap();
        expect(tester.trigraph).toBe(null);
        expect(tester.moreTrigraphs).toEqual([]);
        expect(tester.check("abc").trigraphEntropyBits).toBe(null);
    });
    it("has a Spanish table", function () {
        const both = new lib.PasswordStrength().addTrigraphMap(lib.trigraphs).addTrigraphMap(spanish);

        expect(both.check("mañanas").trigraphEntropyBits).toBeLessThan(full.check("mañanas").trigraphEntropyBits - 1);
        expect(both.check("strength").trigraphEntropyBits).toBe(full.check("strength").trigraphEntropyBits);
    });
});

describe("the table generator", function () {
    const script = path.join(__dirname, "../../util/build-trigraphs.js");
    const build = (input, ...options) => JSON.parse(execFileSync(process.execPath, [script, "--min-count=1", ...options], { input }));

    it("counts how often a letter follows two others", function () {
        expect(build("Aba! abc\nABA xaba", "--alphabet=abc")).toEqual({
            _ab: 10000,
            aba: 7500,
            abc: 2500,
            ba_: 10000,
            bc_: 10000
        });
    });
    it("reads sentences from Tatoeba", function () {
        expect(build("1\tspa\tñ\u0061 n\u0303a\n", "--alphabet=añ", "--format=tatoeba")).toEqual({ _ña: 10000, ña_: 10000 });
    });
    it("reads both formats of Google Books", function () {
        const expected = { _ab: 7500, _ac: 2500, ab_: 10000, ac_: 10000 };

        expect(build("ab_NOUN\t1999\t3\t2\nac\t2005\t1\t1\nac\t1950\t99\t9\n", "--alphabet=abc", "--format=google")).toEqual(expected);
        expect(build("ab_NOUN\t1950,9,9\t1999,1,1\t2005,2,1\nac\t2005,1,1\n", "--alphabet=abc", "--format=google")).toEqual(expected);
    });
    it("explains bad options", function () {
        expect(() => execFileSync(process.execPath, [script, "--nope=1"], { input: "", stdio: "pipe" })).toThrowError(/Unknown option: --nope=1/);
    });
});

describe("hostile input", function () {
    const size = 200000;

    // Each takes up to about 2 seconds. Quadratic work would take many minutes.
    for (const [name, password] of Object.entries({
        letters: "a".repeat(size),
        symbols: "!".repeat(size),
        digits: "1234567890".repeat(size / 10),
        "keyboard runs": "1qaz2wsxqwertyZAQ!abcdefg".repeat(size / 25),
        mixed: "aB3$ é".repeat(size / 5),
        marks: `e${"\u0301\u0316".repeat(size / 2)}`,
        joiners: "👨\u200D".repeat(size / 2),
        flags: "\u{1F1E6}".repeat(size),
        tags: `🏴${"\u{E0061}".repeat(size)}`,
        surrogates: "\uD83D".repeat(size),
        ligatures: "\uFDFA".repeat(size),
        "short ligatures": "\uFDFA".repeat(1000)
    })) {
        it(`takes time in proportion to the length of ${name}`, function () {
            const start = Date.now();
            const result = full.check(password);

            expect(Number.isFinite(result.entropyBits)).toBe(true);
            expect(Date.now() - start).toBeLessThan(10000);
        });
    }
});
