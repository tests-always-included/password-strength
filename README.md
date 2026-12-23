Password Strength Tester
========================

Estimates how strong a password is. It looks at:

* **Letter patterns.** How easy each letter is to predict from the two before it, based on [trigraph frequencies](data/README.md). English is built in, and you can add other languages.
* **Repeats and runs.** `aaaa`, `abcabc`, `!!!!`, `abcdefgh` and `qwertyuiop` count for little. The runs are for the Latin, Russian and Greek alphabets, and for QWERTY, QWERTZ, AZERTY and Russian keyboards.
* **Shannon entropy.** The bits needed to represent the characters, multiplied by the length.
* **NIST entropy.** The formula from NIST Special Publication 800-63 (2004). It is not a good measurement and is only here for comparison.
* **Common passwords.** Whether the password is in a list of about 10,000 well-known passwords, or is one of them with digits and symbols around it.

Try the [demo page](https://tests-always-included.github.io/password-strength/). There is more about [entropy scores](doc/entropy-seems-wrong.md) and [strength levels](doc/strength-levels.md).

Version 2.0 changes the scores. See [Upgrading to 2.0](docs/upgrading-to-2.0.md) and [the design](docs/design-2.0.md).


Node.js
-------

    npm install tai-password-strength

The two data files are optional, but the scores are much better with them. Create one tester and reuse it.

    const {
        PasswordStrength,
        commonPasswords,
        trigraphs
    } = require("tai-password-strength");

    const tester = new PasswordStrength()
        .addCommonPasswords(commonPasswords)
        .addTrigraphMap(trigraphs);

    const result = tester.check("abcd1234");

    if (!["STRONG", "VERY_STRONG"].includes(result.strengthCode)) {
        console.log("Please pick a stronger password.");
    }

`import { PasswordStrength } from "tai-password-strength"` works as well, and TypeScript definitions are included.


Browser
-------

Copy `lib/password-strength.js` and, if you want better scores, the JSON files from `data/` (about 100 KB and 340 KB before compression) to your site.

    <script src="password-strength.js"></script>
    <script>
        const tester = new PasswordStrength();

        async function load(url) {
            return (await fetch(url)).json();
        }

        load("common-passwords.json").then((data) => tester.addCommonPasswords(data));
        load("trigraphs.json").then((data) => tester.addTrigraphMap(data));

        // Works right away and gets more accurate once the data arrives.
        console.log(tester.check("abcd1234").strengthCode);
    </script>

Needs Chrome 64, Edge 79, Firefox 78, Safari 11.1 or later. AMD loaders get a module named `PasswordStrength`. See [example/](example/) for a complete page.


Other Languages
---------------

Passwords can have any characters. For better scores, add a table for each language that people are likely to use. The lowest score counts, so you do not need to know the language of a password. A Spanish table is included, and you can [make others](data/README.md#making-a-table).

    const tester = new PasswordStrength()
        .addTrigraphMap(trigraphs)
        .addTrigraphMap(require("tai-password-strength/data/trigraphs-es.json"))
        .addCommonPasswords(commonPasswords)
        .addCommonPasswords(["contraseña", "tequiero"]);

Common passwords and words of the language help even more than a table. In a browser, load only the files you need.


Results
-------

This is what `tester.check("abcd1234")` returns with both data files.

    {
        charsetSize: 36,          // Total size of the character sets in use
        commonPassword: true,     // null without a list
        entropyBits: 13.315715658022201,    // What strengthCode is based on
        nistEntropyBits: 18,
        passwordLength: 8,        // An emoji is one character
        shannonEntropyBits: 24,
        strengthCode: "VERY_WEAK",
        trigraphEntropyBits: 39.71755017780513,
        charsets: {
            number: true,         // 0-9
            lower: true,          // a-z
            upper: false,         // A-Z
            punctuation: false,   // ! ' . , : ; ? & - " and space
            symbol: false,        // @ # $ % ^ * ( ) { } [ ] > < ~ ` _ + = | /
            other: ""             // Each remaining character, once
        }
    }

`strengthCode` is one of these. It uses `entropyBits`: the trigraph bits, or the Shannon bits without a table, and less for common passwords. The values are also available as `PasswordStrengthCode`.

| Code          | Bits         |
|---------------|--------------|
| `VERY_WEAK`   | 32 or fewer  |
| `WEAK`        | up to 48     |
| `REASONABLE`  | up to 64     |
| `STRONG`      | up to 80     |
| `VERY_STRONG` | more than 80 |


Good to Know
------------

* **Common passwords are always `VERY_WEAK`.** Extra digits and symbols around them, as in `Dragon1!`, add little.
* **Words that are not on the list score too high.** `rhinoceros!@#` is `STRONG`. Add a list of words with `addCommonPasswords()` to change that.
* **Pass a string.** `strengthCode` is `null` for an empty password and for numbers. Arrays throw a `TypeError`.
* **Normalize before hashing** on a server, with `password.normalize("NFC")`. "é" can have different bytes on another device. See [the design](docs/design-2.0.md#what-the-server-hashes).
* **Limit the length** of passwords on a server. Checking takes about 5 seconds for a million characters.
* Passwords are never stored, logged or sent anywhere.


Development
-----------

    npm install
    npm test

`spec/fixtures/scores-2.0.json` holds the scores for more than 400 made-up passwords. A test fails when any of them change. After an intended change, run `util/compare-scores.js --write`, which also [compares them to version 1.x](docs/scores-2.0.md).


License
-------

[MIT, plus a non-advertising clause and an acknowledgment clause](LICENSE.md).
