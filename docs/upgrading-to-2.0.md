Upgrading to 2.0
================

The scores change, and so do the strength codes of many passwords. Existing calls keep working. See [the comparison](scores-2.0.md).


What changes
------------

| Password | Result |
| --- | --- |
| On the common list | Always `VERY_WEAK` |
| Common password with digits or symbols around it, such as `Dragon1!` | Lower |
| Repeats, such as `aaaaaaaaaaaaaaaa` and `abcabcabcabc` | Lower |
| Runs in the alphabet or on the keyboard, such as `abcdefghijkl`, `poiuytrewq!`, `йцукенгшщз` and `1q2w3e4r5t6y7u` | Lower |
| Symbols or letters like "é" at the start or end | Higher |
| Other alphabets and emoji | Different, mostly higher |
| Random letters and digits | The same, except for fewer than 1 in 100 |
| Without the data files | The same or lower |


If you enforce a minimum
------------------------

    if (!["STRONG", "VERY_STRONG"].includes(result.strengthCode)) {
        // Ask for another password.
    }

1. Check only **new** passwords. Someone whose password passed with 1.x might not pass now, so do not block them when they sign in.
2. Use the same version in the browser and on the server. Otherwise the browser accepts passwords that the server refuses. Update the server last if you accept lower scores for a while.
3. You can remove your own check of `commonPassword`. It still works.
4. Words with symbols at the end score higher than before: `rhinoceros!@#` goes from REASONABLE to STRONG. If that matters, add a list of words with `addCommonPasswords(words)`. A listed word with symbols around it then scores low.


If you store `strengthCode`
---------------------------

Codes from 1.x and 2.0 are not comparable. Store the version with the code, or remove the old codes. You cannot calculate them again without the password, and should not keep it. New codes can be saved the next time someone signs in.


If you use the numbers
----------------------

* The new `entropyBits` is the number behind `strengthCode`. Use it instead of `trigraphEntropyBits`, which does not include the check for common passwords.
* `trigraphEntropyBits` changes as described above.
* `passwordLength` counts an emoji as one character, and "é" as one no matter how it was typed. It can differ from `string.length`. For the limit of bcrypt, count bytes instead: `Buffer.byteLength(password)`.
* `charsetSize` uses the size of the alphabet for letters outside of English, such as 33 for Cyrillic.
* `charsets.other` has whole emoji only.


If you call `addTrigraphMap()` or `addCommonPasswords()` again
--------------------------------------------------------------

A second call now adds to the first, so that you can load several languages. Call it without an argument first to replace the data:

    tester.addTrigraphMap().addTrigraphMap(table);


TypeScript
----------

`strengthCode` and `charsets` can be `null` (without a password), and so can `commonPassword` (without a list). They always could; now the types say so. Subclasses may need the same change for `checkCommonPasswords()` and `checkTrigraph()`.


Browsers and Node.js
--------------------

2.0 needs Node.js 10, Chrome 64, Edge 79, Firefox 78 or Safari 11.1, or later versions. For older browsers, stay with 1.2 or compile the file with Babel, including its plugin for Unicode property escapes.


Long passwords
--------------

Checking takes about 5 seconds for a million characters, up from 0.5. Limit the length on a server. 1,000 characters take a few milliseconds, or up to 0.1 seconds in the worst case.
