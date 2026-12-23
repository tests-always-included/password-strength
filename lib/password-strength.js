/**
 * This is an object oriented approach of rumkin.com/passchk.js
 * Originally written to be self contained, this makes it as an object
 * that can be instantiated.
 */
"use strict";

// Module wrapper. This started as fid-umd output, but it is now edited by hand:
// `define` is a function, which the generated AMD check did not expect.
(function (name, root, factory) {
    /**
     * Determines if something is an object. Use for minification.
     *
     * @param {*} x
     * @return {boolean}
     */
    function isObject(x) {
        return typeof x === "object";
    }

    if ((typeof module)[0] === "o" && isObject(module.exports)) {
        module.exports = factory();
    } else if ((typeof exports)[0] === "o") {
        exports[name] = factory();
    } else if (typeof root.define === "function" && root.define.amd) {
        // Also set the global. Pages with an AMD loader have always received
        // the global instead of a module and may depend on that.
        root[name] = factory();
        root.define(name, [], function () {
            return root[name];
        });
    } else if (isObject(root.modulejs)) {
        root.modulejs.define(name, factory);
    } else if (isObject(root.YUI)) {
        root.YUI.add(name, function (Y) {
            Y[name] = factory();
        });
    } else {
        root[name] = factory();
    }
}("PasswordStrength", this, function () {
    const isAscii = /^[\0-\x7F]*$/;

    // An emoji is one character, even when it is made of several code points:
    // flags, keycaps, skin tones and joined emoji such as families. The
    // repetition limits keep hostile input fast.
    const emojiPart = "(?![#*0-9])\\p{Emoji}(?:\\p{Emoji_Modifier}|\\uFE0F|[\\u{E0020}-\\u{E007E}]{1,9}\\u{E007F})?";
    const characterPattern = new RegExp("\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F?\\u20E3|" + emojiPart + "(?:\\u200D" + emojiPart + "){0,9}|[^]", "gu");

    // Everything that is not in PasswordStrength.charsets belongs to the first
    // group here that matches. The size is the number of letters for
    // alphabets. Chinese and Korean use the number of equally likely
    // characters that would be as hard to guess as real text. See
    // docs/design-2.0.md.
    const otherGroups = [
        [/^\p{M}/u, 16],
        [/\p{Emoji_Presentation}|\uFE0F|\u20E3|.\u200D/u, 128],
        [/^\p{Nd}/u, 10],
        [/^[^\p{L}]/u, 32],
        [/^\p{Script=Latin}/u, 32],
        [/^\p{Script=Cyrillic}/u, 33],
        [/^\p{Script=Greek}/u, 24],
        [/^\p{Script=Hebrew}/u, 27],
        [/^\p{Script=Arabic}/u, 36],
        [/^\p{Script=Thai}/u, 70],
        [/^\p{Script=Han}/u, 600],
        [/^\p{Script=Hangul}/u, 200],
        [/^\p{Script=Hiragana}/u, 80],
        [/^\p{Script=Katakana}/u, 80],
        [/^/u, 40]
    ];

    // Neighbors on the keyboard are easy to guess. The number row is for US, UK
    // and German keyboards.
    const symbolRows = [
        "~!@#$%^&*()_+", "!\"£$%^&*()_+", "!\"§$%&/()=?",
        "{}|", "[]\\", ":\"", ";'", "<>?", ",./"
    ];

    // Letters and digits in an order that everyone knows: the alphabet, and
    // sliding over the keyboard. The digits go around, because "1234567890123"
    // is just as easy.
    const easyRuns = [
        // Russian is often written without "ё".
        "abcdefghijklmnopqrstuvwxyz",
        "абвгдеёжзийклмнопрстуфхцчшщъыьэюя",
        "абвгдежзийклмнопрстуфхцчшщъыьэюя",
        "αβγδεζηθικλμνξοπρστυφχψω",

        "`1234567890-=", "01234567890",

        // QWERTY, QWERTZ, AZERTY and Russian
        "qwertyuiop[]\\", "asdfghjkl;'", "zxcvbnm,./",
        "qwertzuiopü", "asdfghjklöä", "yxcvbnm,.-",
        "azertyuiop", "qsdfghjklm", "wxcvbn,;:!",
        "йцукенгшщзхъ", "фывапролджэ", "ячсмитьбю",

        // Columns, and two rows at the same time: "1qaz2wsx", "zaq1xsw2",
        // "1qazxsw2", "qazwsx" and "1q2w3e"
        "1qaz2wsx3edc4rfv5tgb6yhn7ujm8ik,9ol.0p;/",
        "zaq1xsw2cde3vfr4bgt5nhy6mju7,ki8.lo9/;p0",
        "1qazxsw23edcvfr45tgbnhy67ujm",
        "qazwsxedcrfvtgbyhnujmikolp",
        "1q2w3e4r5t6y7u8i9o0p", "q1w2e3r4t5y6u7i8o9p0"
    ];

    // Words have short runs: "were", "poverty", "werte". Characters from this
    // one on are easy to guess.
    const shortestRun = 4;

    // The runs for each pair of neighbors. Backwards runs are negative.
    const runSteps = new Map();

    easyRuns.forEach(function (run, index) {
        const characters = Array.from(run);

        for (let i = 1; i < characters.length; i += 1) {
            [
                [characters[i - 1] + characters[i], index + 1],
                [characters[i] + characters[i - 1], -index - 1]
            ].forEach(function (step) {
                runSteps.set(step[0], (runSteps.get(step[0]) || []).concat(step[1]));
            });
        }
    });

    // Full-width letters and the like are only compared up to this length.
    // Some characters turn into 18 others.
    const compatibilityLimit = 1000;


    /**
     * Iterates over an object
     *
     * @param {Object} obj
     * @param {Function} callback(key,value)
     */
    function objectForEach(obj, callback) {
        Object.keys(obj).forEach(function (key) {
            callback(key, obj[key]);
        });
    }


    /**
     * Uses one spelling for text that looks the same, so "é" is one character
     * no matter how it was typed. Half of an emoji becomes U+FFFD, which is
     * also what a server receives.
     *
     * Long runs of combining marks take very long to normalize and never
     * appear in real text, so text with them is left alone.
     *
     * @param {string} text
     * @return {string}
     */
    function normalize(text) {
        if (isAscii.test(text) || /\p{M}{31}/u.test(text)) {
            return text;
        }

        return text.replace(/\p{Surrogate}/gu, "\uFFFD").normalize("NFC");
    }


    /**
     * Splits normalized text into characters.
     *
     * @param {string} text
     * @return {string[]}
     */
    function split(text) {
        return isAscii.test(text) ? text.split("") : text.match(characterPattern) || [];
    }


    /**
     * Finds the group and case of a character that is not in the charsets.
     *
     * @param {string} character
     * @return {Object} id and size
     */
    function otherGroup(character) {
        const index = otherGroups.findIndex((group) => group[0].test(character));

        return {
            id: index + (/^\p{Lu}/u.test(character) ? "upper" : ""),
            size: otherGroups[index][1]
        };
    }


    /**
     * Adds up the sizes of the groups that these characters are in.
     *
     * @param {Iterable<string>} characters not in the charsets
     * @return {number}
     */
    function otherSize(characters) {
        const sizes = new Map();

        for (const character of characters) {
            const group = otherGroup(character);

            sizes.set(group.id, group.size);
        }

        return Array.from(sizes.values()).reduce((sum, size) => sum + size, 0);
    }


    /**
     * Tells if two symbols are next to each other on a keyboard.
     *
     * @param {string} a
     * @param {string} b
     * @return {boolean}
     */
    function areNeighbors(a, b) {
        return symbolRows.some((row) => row.includes(a) && row.includes(b) && Math.abs(row.indexOf(a) - row.indexOf(b)) === 1);
    }


    /**
     * Finds how long the run in the alphabet or on the keyboard is at each
     * character. A run goes on while it stays in the same alphabet, row or
     * column, in the same direction.
     *
     * @param {string[]} folded lowercase characters
     * @return {number[]}
     */
    function runLengths(folded) {
        let length = 1;
        let runs = [];

        return folded.map(function (character, i) {
            const steps = i && runSteps.get(folded[i - 1] + character) || [];
            const same = steps.filter((step) => runs.includes(step));

            if (same.length) {
                length += 1;
                runs = same;
            } else {
                length = steps.length ? 2 : 1;
                runs = steps;
            }

            return length;
        });
    }


    /**
     * Finds the characters that repeat what came before them. A repeat of any
     * length only tells an attacker where to start and how far to go, so a
     * whole repeat is worth log2(length + 1) bits.
     *
     * A letter or digit needs two matching characters before it, because pairs
     * are normal: "book", "banner", "1100". A symbol needs one. Any symbol that
     * was used before is easier to guess than a new one, such as the hyphens
     * between words.
     *
     * Runs in the alphabet or on the keyboard count the same way: from the second symbol, or from
     * the fourth letter or digit.
     *
     * This only looks back, so a longer password never loses bits here.
     *
     * @param {string[]} characters
     * @param {string[]} folded lowercase characters
     * @param {boolean[]} isWord letters and digits
     * @return {number[]} bits for each character, Infinity if it is no repeat
     */
    function repeatBits(characters, folded, isWord) {
        const lastSeen = new Map();
        const symbols = new Set();
        const runs = runLengths(folded);
        const result = [];
        let length = 0;
        let source = -1;

        function isUpper(i) {
            return characters[i] !== folded[i];
        }

        for (let i = 0; i < characters.length; i += 1) {
            const wordy = isWord[i] || isWord[i - 1];
            const context = wordy ? folded[i - 2] + "\n" + folded[i - 1] : folded[i - 1];
            let isNeighbor = false;

            // Continue the current repeat if possible.
            if (source < 0 || folded[source] !== folded[i]) {
                source = -1;

                if (i > 0 && folded[i] === folded[i - 1] && (!isWord[i] || folded[i] === folded[i - 2])) {
                    source = i - 1;
                } else if (i > 1 && folded[i] === folded[i - 2] && !wordy) {
                    source = i - 2;
                } else if (lastSeen.has(context) && folded[lastSeen.get(context)] === folded[i]) {
                    source = lastSeen.get(context);
                } else if (i > 0) {
                    isNeighbor = runs[i] >= shortestRun || !wordy && areNeighbors(characters[i - 1], characters[i]);
                }
            }

            if (source >= 0 || isNeighbor) {
                length += 1;

                // A change of the case is one more thing to guess.
                const isOtherCase = source >= 0 ?
                    characters[source] !== characters[i] :
                    isWord[i] && isWord[i - 1] && isUpper(i) !== isUpper(i - 1);

                result.push(Math.log2((length + 1) / length) + (isOtherCase ? 1 : 0));
                source = source >= 0 ? source + 1 : -1;
            } else {
                length = 0;
                result.push(symbols.has(folded[i]) ? 1 + Math.log2(symbols.size) : Infinity);
            }

            if (!isWord[i]) {
                symbols.add(folded[i]);
            }

            // Remember what followed the previous one and two characters.
            if (i > 0) {
                lastSeen.set(folded[i - 1], i);
            }

            if (i > 1) {
                lastSeen.set(folded[i - 2] + "\n" + folded[i - 1], i);
            }
        }

        return result;
    }


    /**
     * Gathers everything about the characters that the scores need.
     *
     * @param {string} text normalized
     * @param {string} charsetCharacters all characters in the charsets
     * @return {Object}
     */
    function describe(text, charsetCharacters) {
        const characters = split(text);
        const folded = characters.map((character) => character.toLowerCase());
        const isWord = characters.map((character) => /^[\p{L}\p{M}\p{N}]/u.test(character) && !/\u20E3$/u.test(character));
        const known = new Set(charsetCharacters);
        const sizes = new Map();
        const others = new Set(characters.filter((character) => !known.has(character)));

        others.forEach((character) => sizes.set(character, otherGroup(character).size));

        return {
            characters: characters,
            folded: folded,
            isWord: isWord,
            repeats: repeatBits(characters, folded, isWord),

            // Characters outside of the charsets have a size here. They are
            // harder to guess, but do not make the other characters harder.
            sizes: sizes,
            otherSize: otherSize(others)
        };
    }


    /**
     * Calculates how many bits each character is worth.
     *
     * @param {Object} description from describe()
     * @param {number} charsetSize
     * @param {(null|PasswordStrength~trigraphMap)} table
     * @return {number[]}
     */
    function characterBits(description, charsetSize, table) {
        const baseSize = Math.max(charsetSize - description.otherSize, 0);
        const folded = description.folded;
        const isWord = description.isWord;
        const first = isWord.indexOf(true);
        const last = isWord.lastIndexOf(true);

        // Symbols never match a trigraph, and the first and last letter or
        // digit are the start and end of a word.
        function letter(i) {
            if (i < first || i > last) {
                return "_";
            }

            return isWord[i] ? folded[i] : " ";
        }

        return description.characters.map(function (character, i) {
            let size = baseSize + (description.sizes.get(character) || 0);

            if (table && i >= first && i <= last) {
                size *= 1 - (table[letter(i - 1) + letter(i) + letter(i + 1)] || 0) / 10000;
            }

            // Below 1, a character would remove bits.
            return Math.min(description.repeats[i], Math.log2(Math.max(size, 1)));
        });
    }


    /**
     * @param {number[]} numbers
     * @return {number}
     */
    function sum(numbers) {
        return numbers.reduce((total, number) => total + number, 0);
    }


    /**
     * Some servers treat full-width letters, ligatures and the like as
     * plain letters. The password has to be good either way, so the
     * scores look at both.
     *
     * @param {string} password
     * @return {string[]} one or two spellings
     */
    function spellings(password) {
        const text = normalize(password);

        if (text.length <= compatibilityLimit) {
            const compatible = text.normalize("NFKC");

            if (compatible !== text) {
                return [text, compatible];
            }
        }

        return [text];
    }


    /**
     * Calculates the bits for a common password with extra characters
     * around it, such as "monkey123!". Attackers try those early: they
     * pick a word from the list, then the case, then what is around it.
     *
     * @param {(null|Object)} lookup the common passwords
     * @param {Object} description
     * @param {number[]} bits for each character
     * @return {number} bits, Infinity if there is no common password
     */
    function commonPasswordBits(lookup, description, bits) {
        const folded = description.folded;
        const length = folded.length;
        let result = Infinity;

        if (!lookup) {
            return result;
        }

        // Everything outside of start and end has to be an extra character.
        function look(start, end) {
            if (end <= start || end - start > lookup.longest || !lookup.passwords.has(folded.slice(start, end).join(""))) {
                return;
            }

            let upper = 0;

            for (let i = start; i < end; i += 1) {
                upper += folded[i] === description.characters[i] ? 0 : 1;
            }

            const caseBits = upper ? 1 + Math.min(upper, end - start - upper) : 0;

            result = Math.min(result, Math.log2(lookup.length) + caseBits + sum(bits.slice(0, start)) + sum(bits.slice(end)));
        }

        function findFirst(pattern) {
            const index = folded.findIndex((character) => pattern.test(character));

            return index < 0 ? length : index;
        }

        function findEnd(pattern) {
            let end = length;

            while (end > 0 && !pattern.test(folded[end - 1])) {
                end -= 1;
            }

            return end;
        }

        const firstLetter = findFirst(/^[\p{L}\p{M}]/u);
        const lettersEnd = findEnd(/^[\p{L}\p{M}]/u);

        if (lettersEnd) {
            // The extra characters are digits and symbols.
            for (let start = Math.max(0, lettersEnd - lookup.longest); start <= firstLetter; start += 1) {
                for (let end = lettersEnd; end <= Math.min(length, start + lookup.longest); end += 1) {
                    look(start, end);
                }
            }

            // They can also be letters from another alphabet.
            look(findFirst(/^[a-z0-9]$/), findEnd(/^[a-z0-9]$/));
        } else {
            // Without letters, look at both ends with and without symbols.
            const firstDigit = findFirst(/^\p{N}/u);
            const digitsEnd = findEnd(/^\p{N}/u);

            for (let size = 1; size <= Math.min(length, lookup.longest); size += 1) {
                look(0, size);
                look(length - size, length);

                if (digitsEnd) {
                    look(firstDigit, Math.min(length, firstDigit + size));
                    look(Math.max(0, digitsEnd - size), digitsEnd);
                }
            }
        }

        return result;
    }


    /**
     * Determine the strength of a password.
     *
     * Usage:
     *
     *     ps = new PasswordStrength();
     *
     *     // Improve checks by adding additional data files - optional
     *     ps.addCommonPasswords(pass);  // data/common-passwords.json
     *     ps.addTrigraphMap(tri);  // data/trigraphs.json
     *     ps.addTrigraphMap(more);  // data/trigraphs-es.json, for example
     *
     *     // Calculate password strength
     *     stats = ps.check("my password");
     *
     * @return {PasswordStrength} instance
     */
    function PasswordStrength() {
        if (!(this instanceof PasswordStrength)) {
            return new PasswordStrength();
        }

        // A set of the common passwords and the array that it came from.
        let commonLookup = {};

        this.commonPasswords = null;
        this.trigraph = null;

        // Tables after the first one.
        this.moreTrigraphs = [];
        this.charsets = {
            number: "0123456789",
            lower: "abcdefghijklmnopqrstuvwxyz",
            upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",

            // Things found in sentences
            punctuation: "!'.,:;?&-\" ",

            // Typically math-related
            symbol: "@#$%^*(){}[]><~`_+=|/"
        };


        /**
         * Adds common passwords from an array, or from a string with one
         * password on each line. Call it again to add another list, or
         * without a list to remove all of them.
         *
         * Returns the PasswordCheck object so it can be chained
         *
         * @param {(Array|string)} passwords
         * @return {PasswordStrength} PasswordStrength
         */
        this.addCommonPasswords = function (passwords) {
            if (!passwords) {
                this.commonPasswords = [];

                return this;
            }

            if (typeof passwords === "string") {
                passwords = passwords.split(/\r\n|\r|\n/);
            } else if (!Array.isArray(passwords)) {
                throw new Error("Format does not match any expected format.");
            }

            if (this.commonPasswords && this.commonPasswords.length) {
                const known = new Set(this.commonPasswords);

                this.commonPasswords = this.commonPasswords.concat(passwords.filter((password) => !known.has(password)));
            } else {
                this.commonPasswords = passwords;
            }

            return this;
        };


        /**
         * Finds the set for the current list, which may have been replaced.
         *
         * @param {(null|string[])} list
         * @return {(null|Object)} null without any passwords
         */
        function getCommonLookup(list) {
            if (!list || !list.length) {
                return null;
            }

            if (commonLookup.list !== list || commonLookup.length !== list.length) {
                const passwords = new Set(list.map((password) => normalize(password).toLowerCase()));

                commonLookup = {
                    list: list,
                    length: list.length,
                    longest: Array.from(passwords).reduce((longest, password) => Math.max(longest, password.length), 0),
                    passwords: passwords
                };
            }

            return commonLookup;
        }


        /**
         * TrigraphMap is an ojbect representing entries of 3 letter
         * combinations and how often they appear.
         *
         * {
         *     "_ty": 123,
         *     "tyl": 22,
         *     "yle": 19,
         *     "ler": 5,
         *     "er_": 543
         * }
         *
         * For further explanation on the numbers, check out the documentation
         * in the data folder.
         *
         * @typedef {Object} PasswordStrength~trigraphMap
         * @property {number} * Frequencies of that letter combo.
         */

        /**
         * Adds a table. Call it again to add a table for another language, or
         * without a table to remove all of them. With several tables, the
         * lowest score counts.
         *
         * Returns the PasswordStrength object so it can be chained
         *
         * @param {PasswordStrength~trigraphMap} trigraphMap
         * @return {PasswordStrength} PasswordStrength
         */
        this.addTrigraphMap = function (trigraphMap) {
            if (!trigraphMap) {
                this.trigraph = null;
                this.moreTrigraphs = [];
            } else if (typeof trigraphMap !== "object" || Array.isArray(trigraphMap)) {
                throw new Error("Format does not match any expected format.");
            } else if (!this.trigraph) {
                this.trigraph = trigraphMap;
            } else if (this.trigraph !== trigraphMap && !this.moreTrigraphs.includes(trigraphMap)) {
                this.moreTrigraphs.push(trigraphMap);
            }

            return this;
        };


        /**
         * Calculates the bits with all tables and spellings and finds the
         * lowest.
         *
         * @param {PasswordStrength} tester
         * @param {string} password
         * @param {number} charsetSize
         * @return {Object} trigraph is null without a table. entropy is lower
         *   when the password has a common password inside.
         */
        function score(tester, password, charsetSize) {
            const charsetCharacters = Object.keys(tester.charsets).map((key) => tester.charsets[key]).join("");
            const tables = tester.trigraph ? [tester.trigraph].concat(tester.moreTrigraphs) : [null];
            const lookup = getCommonLookup(tester.commonPasswords);
            const result = { entropy: Infinity, trigraph: tester.trigraph ? Infinity : null };

            spellings(password).forEach((text, index) => {
                const description = describe(text, charsetCharacters);
                const size = index ? tester.charsetSize(tester.charsetGroups(text)) : charsetSize;

                tables.forEach((table) => {
                    const bits = characterBits(description, size, table);
                    const total = sum(bits);

                    if (table) {
                        result.trigraph = Math.min(result.trigraph, total);
                    }

                    result.entropy = Math.min(result.entropy, total, commonPasswordBits(lookup, description, bits));
                });
            });

            return result;
        }


        /**
         * charsetGroups is an object of different group of defined characters
         * used in figuring out how many characters per group as well as
         * what characters fall into each group.  It is based on a
         * PasswordStrength instance's `this.charsets` object.  When a password
         * has a character that matches one of the character sets in the
         * PasswordStrength instance's sets, this sets that key to `true`.
         *
         * The "other" key is all letters that did not match another set.
         *
         * Example for the password "abcd£1234":
         *
         * {
         *     lower: true,
         *     upper: false,
         *     number: true,
         *     punctuation: false,
         *     symbol: false,
         *     other: "£"
         * }
         *
         * @typedef {Object} PasswordStrength~charsetGroups
         * @property {string} other Characters that did not match another set
         * @property {boolean} * All of the rest of the sets just set flags
         */

        /**
         * Gets the character set size of the current password.
         * This breaks up the each character set and tests the password
         * to see which set they belong in.
         *
         * @param {string} passToCheck
         * @return {PasswordStrength~charsetGroups} groups
         */
        this.charsetGroups = function (passToCheck) {
            const characters = new Set(split(normalize(passToCheck)));
            const groups = {};

            objectForEach(this.charsets, function (key, value) {
                groups[key] = Array.from(value).some((character) => characters.has(character));
            });
            groups.other = this.otherChars(passToCheck);

            return groups;
        };


        /**
         * Adds up the sizes of the character sets in a password. Characters
         * outside of the known sets count as the size of their alphabet, such
         * as 33 for Cyrillic.
         *
         * @param {PasswordStrength~charsetGroups} groups
         * @return {number} result
         */
        this.charsetSize = function (groups) {
            let size = 0;

            objectForEach(this.charsets, function (key, value) {
                if (groups[key]) {
                    size += value.length;
                }
            });

            if (typeof groups.other === "string") {
                size += otherSize(split(groups.other));
            }

            return size;
        };

        /**
         * Statistics is an object with information about the current state of
         * the password.
         *
         * @typedef {Object} PasswordStrength~statistics
         * @property {number} charsetSize size of the characters from each group the characters fall into.
         * @property {(null|boolean)} commonPassword null without a list of common passwords
         * @property {number} entropyBits the number behind strengthCode
         * @property {number} nistEntropyBits
         * @property {number} passwordLength characters in the password; an emoji is one
         * @property {number} shannonEntropyBits
         * @property {(null|string)} strengthCode estimates strength for the password
         * @property {(null|number)} trigraphEntropyBits
        */

        /**
         * Calculates a bunch of statistics about a given password.
         *
         * When there is no password, or when it is a number or another value
         * without a length, strengthCode and charsets are null.
         *
         * @param {string} currentPassword
         * @return {PasswordStrength~statistics}
         */
        this.check = function (currentPassword) {
            const result = {
                charsetSize: 0,
                commonPassword: false,
                entropyBits: 0,
                nistEntropyBits: 0,
                passwordLength: 0,
                shannonEntropyBits: 0,
                strengthCode: null,
                trigraphEntropyBits: null,
                charsets: null
            };

            // For undefined and if we get an empty value
            if (!currentPassword || !currentPassword.length) {
                if (this.trigraph) {
                    result.trigraphEntropyBits = 0;
                }

                return result;
            }

            result.commonPassword = this.checkCommonPasswords(currentPassword);
            result.charsets = this.charsetGroups(currentPassword);
            result.charsetSize = this.charsetSize(result.charsets);
            result.nistEntropyBits = this.nistScore(currentPassword);
            result.shannonEntropyBits = this.shannonScore(currentPassword);
            result.passwordLength = split(normalize(currentPassword)).length;

            const scores = score(this, currentPassword, result.charsetSize);

            result.trigraphEntropyBits = scores.trigraph;
            result.entropyBits = scores.trigraph === null ? Math.min(scores.entropy, result.shannonEntropyBits) : scores.entropy;
            result.strengthCode = this.determineStrength(result);

            return result;
        };

        /**
         * Tells if the password is in the list of common passwords. The case
         * does not matter.
         *
         * @param {string} passToCheck
         * @return {(null|boolean)} null without a list
         */
        this.checkCommonPasswords = function (passToCheck) {
            const lookup = getCommonLookup(this.commonPasswords);

            return lookup && spellings(passToCheck).some((text) => lookup.passwords.has(text.toLowerCase()));
        };


        /**
         * Compares the password to the trigraph to get the rating of how
         * guessable the password is. The lowest score counts when there are
         * several tables.
         *
         * @param {string} passToCheck
         * @param {number} charsetSize
         * @return {(null|number)} entropy in bits, null without a table
         */
        this.checkTrigraph = function (passToCheck, charsetSize) {
            return score(this, passToCheck, charsetSize).trigraph;
        };


        /**
         * Takes parameters and calculates the strength of a given password
         * from a list of codes set. A common password is always VERY_WEAK.
         * This uses entropyBits, or the trigraph entropy bits, or the shannon
         * entropy bits: the first one that is available.
         *
         * @param {Object} status
         * @return {string} strengthCode
         */
        this.determineStrength = function (status) {
            let entropyBits, strengthCode;

            if (status.commonPassword) {
                return "VERY_WEAK";
            }

            if (typeof status.entropyBits === "number") {
                entropyBits = status.entropyBits;
            } else if (status.trigraphEntropyBits) {
                entropyBits = status.trigraphEntropyBits;
            } else {
                entropyBits = status.shannonEntropyBits;
            }

            if (entropyBits <= 32) {
                // Keep out a typical attacker for minutes
                strengthCode = "VERY_WEAK";
            } else if (entropyBits <= 48) {
                // Crackable by a typical home computer in a week.
                strengthCode = "WEAK";
            } else if (entropyBits <= 64) {
                // A specialized computer could get this in one year.
                strengthCode = "REASONABLE";
            } else if (entropyBits <= 80) {
                // Resistant to a large, coordinated attack (botnet) for over a year.
                strengthCode = "STRONG";
            } else {
                // Nearly impossible to brute force, given more than all of the
                // computing power in the world, optimized algorithms,
                // specialized hardware and a thousand years.
                strengthCode = "VERY_STRONG";
            }

            return strengthCode;
        };


        /**
         * Calculates the NIST score based on the following rules from NIST
         * Special Publication 800-63 as of June 2004.
         *
         * * The entropy of the first character is four bits;
         * * The entropy of the next seven characters are two bits per
         *   character;
         * * The ninth through the twentieth character has 1.5 bits of
         *   entropy per character;
         * * Characters 21 and above have one bit of entropy per character.
         * * A "bonus" of six bits is added if both upper case letters and
         *   non-alphabetic characters are used.
         * * A "bonus" of six bits is added for passwords of length 1 through
         *   19 characters following an extensive dictionary check to ensure
         *   the password is not contained within a large dictionary.
         *   Passwords of 20 characters or more do not receive this bonus
         *   because it is assumed they are pass-phrases consisting of
         *   multiple dictionary words.
         *
         * According to Wikipedia, this score might not be overly useful.
         *
         * > Later research into human-selected password entropy using newly
         * > available real world data has demonstrated that the NIST scheme
         * > does not provide a valid metric for entropy estimation of
         * > human-selected passwords.
         *
         * @param {string} password
         * @return {number}
         */
        this.nistScore = function (password) {
            let len = split(normalize(password)).length;
            let score = 0;

            if (len > 20) {
                score += len - 20;
                len = 20;
            }

            if (len > 8) {
                score += 1.5 * (len - 8);
                len = 8;
            }

            if (len > 1) {
                score += 2 * (len - 1);
                len = 1;
            }

            if (len) {
                score += 4;
            }

            if (password.match(/[A-Z]/) && password.match(/[^A-Za-z]/)) {
                score += 6;
            }

            // Don't have a large dictionary, thus nobody gets the 6 bit
            // bonus.
            return score;
        };


        /**
         * Calls function to see if there are other characters used
         * which we don't explicitly check for.
         *
         * @param {string} passToCheck
         * @return {string} result
         */
        this.otherChars = function (passToCheck) {
            const known = new Set(Object.keys(this.charsets).map((key) => this.charsets[key]).join(""));
            const others = split(normalize(passToCheck)).filter((character) => !known.has(character));

            return Array.from(new Set(others)).join("");
        };


        /**
         * Calculate the Shannon Entropy value of a password.  This is really
         * the number of bits necessary to represent the possible characters
         * times the length of the password.
         *
         * Reworked from code under a MIT license.
         * entropy.js MIT License © 2014 James Abney http://github.com/jabney
         *
         * @param {string} pass Password to evaluate
         * @return {number} Bits of entropy
         */
        this.shannonScore = function (pass) {
            const characters = split(normalize(pass));
            const counts = new Map();
            let bits = 0;

            characters.forEach((character) => counts.set(character, (counts.get(character) || 0) + 1));
            counts.forEach(function (count) {
                bits -= count * Math.log2(count / characters.length);
            });

            return bits;
        };
    }

    return PasswordStrength;
}));
