CHANGELOG
=========


2.0.0 - 2026-12-24
------------------

The scores change. See [Upgrading to 2.0](https://github.com/tests-always-included/password-strength/blob/master/docs/upgrading-to-2.0.md).

* Symbols and letters outside of English count at both ends of a password (#31).
* Repeated characters and blocks count for little (#17).
* Runs in the alphabet and on the keyboard, such as `abcdefgh`, `qwertyuiop`, `йцукенгшщз` and `1qaz2wsx`, count for little.
* Common passwords are always `VERY_WEAK`. Digits and symbols around them add little.
* New `entropyBits`: the number behind `strengthCode`.
* An emoji is one character. `charsets.other` never has half of one.
* Alphabets have their real size, and accents count the same however they were typed.
* `addTrigraphMap()` and `addCommonPasswords()` can be called several times, for several languages.
* New Spanish table, and `util/build-trigraphs.js` to make others.
* TypeScript: `strengthCode`, `commonPassword` and `charsets` can be `null`.
* Needs Node.js 10, Chrome 64, Edge 79, Firefox 78 or Safari 11.1.


1.2.0 - 2026-12-23
------------------

The strength codes are the same as in 1.1.3 for every password.

* `PasswordStrengthCode` now exists at run time, matching the TypeScript definitions (#26).
* Passwords longer than about 160 characters get a real `trigraphEntropyBits` number instead of `Infinity`.
* AMD loaders, such as RequireJS, receive the module. The global variable is still set for them.
* ES modules can import `commonPasswords`, `trigraphs` and `PasswordStrengthCode` by name.
* TypeScript: the values in `charsets` are booleans and a string, and `charsetSize()` accepts the result of `charsetGroups()`.
* The npm package no longer has the `doc`, `example` and `spec` folders.


1.1.3 - 2022-06-27
------------------

* Updated development dependencies. No functional changes.


1.1.2 - 2021-03-02
------------------

* Added TypeScript, per request.


1.1.1 - 2017-08-24
------------------

* Fixed example in `README.md`.
* Switched from grunt, jasmine, and jslint to running jasmine with eslint.
* No functional changes.


1.1.0 - 2017-06-27
------------------

* Added NIST algorithm.
* Fixed NPM package name in `README.md`.
* Added more common passwords.
* Updated badge links in `README.md`.
* Additional documentation about entropy measurements.


1.0.4 - 2016-05-16
------------------

* Fixes broken links in `package.json`.
* Added links to live site in `README.md`.


1.0.3 - 2016-04-05
------------------

* Added extra tests.


1.0.2 - 2016-04-05
------------------

* Fixing the XKCD magic password.


1.0.1 - 2016-03-25
------------------

* Added comma to the list of punctuation characters.


1.0.0 - 2016-03-23
------------------

* Initial release.
