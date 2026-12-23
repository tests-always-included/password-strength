Password Strength Tester
========================

Estimates how strong a password is. It looks at:

* **Letter patterns.** How easy each letter is to predict from the two before it, based on [trigraph frequencies](data/README.md).
* **Shannon entropy.** The bits needed to represent the characters, multiplied by the length.
* **NIST entropy.** The formula from NIST Special Publication 800-63 (2004). It is not a good measurement and is only here for comparison.
* **Common passwords.** Whether the password is in a list of about 10,000 well-known passwords.

Try the [demo page](https://tests-always-included.github.io/password-strength/). There is more about [entropy scores](doc/entropy-seems-wrong.md) and [strength levels](doc/strength-levels.md).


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

    if (result.commonPassword || !["STRONG", "VERY_STRONG"].includes(result.strengthCode)) {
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

AMD loaders get a module named `PasswordStrength`. See [example/](example/) for a complete page.


Results
-------

This is what `tester.check("abcd1234")` returns with both data files.

    {
        charsetSize: 36,          // Total size of the character sets in use
        commonPassword: true,     // If true, don't use this password!
        nistEntropyBits: 18,
        passwordLength: 8,        // Same as string.length
        shannonEntropyBits: 24,
        strengthCode: "WEAK",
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

`strengthCode` is one of these. It uses the trigraph bits, or the Shannon bits when the trigraph bits are missing or zero. The values are also available as `PasswordStrengthCode`.

| Code          | Bits         |
|---------------|--------------|
| `VERY_WEAK`   | 32 or fewer  |
| `WEAK`        | up to 48     |
| `REASONABLE`  | up to 64     |
| `STRONG`      | up to 80     |
| `VERY_STRONG` | more than 80 |


Good to Know
------------

* **Check `commonPassword` too.** It does not change `strengthCode`, and some common passwords score `REASONABLE` or better. It is `null` when there is no list.
* **Pass a string.** `strengthCode` is `null` for an empty password and for numbers. Arrays throw a `TypeError`.
* **Symbols at the start and end are not counted** by the trigraph score, so `Kp3#zQ9` and `Kp3#zQ9!!!` score about the same.
* **Repeated letters score too high.** `aaaaaaaaaaaaaaaa` is `STRONG`, because the trigraph score does not notice repetition.
* **Limit the length** of passwords on a server. Checking takes about 0.1 seconds for every million characters.
* Passwords are never stored, logged or sent anywhere.


Development
-----------

    npm install
    npm test

`spec/fixtures/scores-1.1.3.json` holds the scores for more than 400 made-up passwords. A test fails when any of them change.


License
-------

[MIT, plus a non-advertising clause and an acknowledgment clause](LICENSE.md).
