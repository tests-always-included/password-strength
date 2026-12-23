Design for 2.0: Unicode and languages
=====================================

**Recommendation:** measure passwords as NFC text, count code points but treat an emoji as one, and give each alphabet its real size. Load one optional trigraph table for each language and let the lowest score count. For Chinese, Japanese and Korean use character sizes instead of tables. All of this is in 2.0, because it changes scores. More tables and password lists can follow in minor releases.

The library only measures. It never changes the password.


Unicode
-------

### Normalization: NFC, checked against NFKC

"é" can be one code point or two, depending on the keyboard and the system. Scores use NFC so that both give the same result.

* NIST SP 800-63B-4 [recommends NFC](https://pages.nist.gov/800-63-4/sp800-63b.html) before hashing. The previous edition [recommended NFKC or NFKD](https://pages.nist.gov/800-63-3/sp800-63b.html).
* [RFC 8265](https://www.rfc-editor.org/rfc/rfc8265#section-4.2) (OpaqueString, for passwords) uses NFC, keeps full-width letters and changes other spaces to a normal space.

Some servers still use NFKC, which turns `ｐａｓｓｗｏｒｄ` into `password`. So the library scores the NFKC form too, when it differs, and uses the lower result. It is also checked against the common passwords.

### What the server hashes

The score is about the characters, while a server hashes bytes. Sites should do these themselves:

* Normalize to NFC before hashing, when setting the password **and** when signing in. Existing hashes of other forms would stop matching, so try the original text as well.
* Remember that bcrypt only reads 72 bytes. That is 72 English letters, but 36 Cyrillic letters, 24 Chinese characters or 18 emoji.
* Half of an emoji (a lone surrogate) becomes U+FFFD in UTF-8. The library does the same.

### Characters: code points, with emoji joined

| Option | For | Against |
| --- | --- | --- |
| UTF-16 units (1.x) | Same as `string.length` | 😀 is 2, and can be cut in half |
| Code points | NIST counts these for the length | A family emoji is 7 |
| `Intl.Segmenter` | What people see as one character | In all major browsers only since April 2024. Results depend on the browser's Unicode version. Hides vowel signs in Hindi and similar scripts |

2.0 uses code points, except that flags, keycaps, skin tones and joined emoji are one character. A regular expression does that without `Intl.Segmenter`. Combining marks that NFC cannot join count as characters.

### Sizes by script

1.x has one "other" bucket that grows by one for each different character. "пароль" had a size of 6. In 2.0 each script has a size, separately for upper and lower case:

| Script | Size | Why |
| --- | --- | --- |
| Cyrillic, Greek, Hebrew, Arabic, Thai | 33, 24, 27, 36, 70 | Letters in the alphabet |
| Accented Latin letters | 32 | About as many as Latin-1 has |
| Hiragana, Katakana | 80 each | Characters in use |
| Chinese characters | 600 | See below |
| Korean syllables | 200 | See below |
| Emoji | 128 | A guess: a few are used far more than the rest |
| Other letters, symbols, marks, digits | 40, 32, 16, 10 | Rough sizes |

There are more than 90,000 Chinese characters, but counting 16 bits for each would be far too generous. Text uses few of them often. In the [Tatoeba](https://tatoeba.org/en/downloads) sentences, a Chinese character has 9.3 bits of entropy (like 622 equally likely ones), a Japanese kanji 9.1 bits (559), and a Korean syllable 7.7 bits (212).

Characters outside of ASCII do not raise the value of the others. Otherwise one Chinese character would make "password" VERY_STRONG.

### Case

`toLowerCase()` handles every script. It is not a full case folding, so three cases are not matched: "ß" and "SS", the Greek final "ς" in upper case, and the Turkish "İ" and "ı". They only make a score slightly too high, and can be improved later.


Languages
---------

### Several tables, lowest score

A trigraph can only lower a score, so the lowest score of all loaded tables is the most careful answer, and nothing has to guess the language. This was tested with tables for English, Spanish, French, German and Russian. The numbers are bits per letter for 2,000 words of 7 to 12 letters in each language:

| Words | No table | English table | Own table | Lowest of 5 |
| --- | --- | --- | --- | --- |
| English | 4.70 | 4.23 | 4.23 | 4.16 |
| Spanish | 4.73 | 4.49 | 4.28 | 4.25 |
| French | 4.75 | 4.44 | 4.25 | 4.21 |
| German | 4.72 | 4.49 | 4.13 | 4.11 |
| Russian | 5.04 | 5.04 | 4.53 | 4.53 |

* The lowest score is within 0.07 bits per letter of the right table.
* Random passwords of 12 characters lose 0.3 to 0.4 bits on average with five tables instead of one. The strength code changed for 15 of 6,000.
* The table is chosen for the whole password. A mix of two languages scores a little too high.

**Tables help less than they seem to.** The formula multiplies by `1 - probability`, so even the right table only removes about half a bit per letter. Using `log2(1 / probability)` would be much closer to how predictable words are, but it would lower nearly every score. That is a question for another major version. Until then, a list of common passwords or words in the local language helps more than a table.

### Text without a table

The size of the script counts, and nothing is subtracted. The score is a little too high, just like English was without its table.

### Chinese, Japanese and Korean

Tables do not suit them. With thousands of characters, most combinations of three never appear in a corpus, and the table would be megabytes. The sizes above already include how often characters are used. Many people type passwords as pinyin or romaji, and tables could be made for those. Korean could also be split into its letters, which would suit a table.


Data
----

### The English table

Its script is not in the repository or its history. `data/README.md` describes the method: Google Books 1-grams from 1990 to 2010. `util/build-trigraphs.js` does the same for any language. An English table made from Tatoeba differs by 0.1 bits per trigraph on average. The old table stays, because replacing it would change scores.

### Corpora

| Source | License | Notes |
| --- | --- | --- |
| [Tatoeba](https://tatoeba.org/en/downloads) | CC BY 2.0 FR | Best start: small, up to 25 MB for each language, with hundreds of thousands of sentences for the large languages |
| [Google Books Ngrams](https://storage.googleapis.com/books/ngrams/books/datasetsv3.html) | CC BY 3.0 | Same as the English table. Gigabytes. English, Spanish, French, German, Italian, Russian, Hebrew, Chinese |
| [Leipzig Corpora](https://wortschatz.uni-leipzig.de/en/usage) | CC BY for the downloads | Hundreds of languages. The rest of the site is CC BY-NC, and some mirrors list that for everything, so check first |
| [wordfreq](https://github.com/rspeer/wordfreq), [FrequencyWords](https://github.com/hermitdave/FrequencyWords) | CC BY-SA 4.0 | Avoid: the table might have to use the same license |

A table takes 56 to 107 KB (24 to 37 KB with gzip), because values below 0.1% are left out. They are worth less than 0.002 bits.

`data/trigraphs-es.json` is the proof: Spanish from 444,524 Tatoeba sentences, 65 KB (28 KB with gzip), made in 6 seconds.

### Common passwords for each language

| Source | License | Notes |
| --- | --- | --- |
| [Pwdb-Public](https://github.com/ignis-sec/Pwdb-Public) | MIT | Also in [SecLists](https://github.com/danielmiessler/SecLists) (MIT): the top 150 for about 30 languages |
| [Chinese-Common-Password-List](https://github.com/NihaoKangkang/Chinese-Common-Password-List) | MIT | Up to a million |
| [Richelieu](https://github.com/tarraschk/richelieu) (French) | CC BY 4.0 | 20,000 |
| [diccionarios](https://github.com/hackingyseguridad/diccionarios) (Spanish) | GPL-3.0 | Avoid. SecLists has a copy |

All of them come from leaked passwords, so remove names and email addresses before adding one here. `addCommonPasswords()` can now be called once for each list.


Size in a browser
-----------------

Only `lib/password-strength.js` is required: 36 KB (10 KB with gzip), up from 19 KB (5 KB). Every table and list stays a separate file that a page loads if it wants to, and `lib/node.js` only loads the same two as before.


Runs in the alphabet and on the keyboard
----------------------------------------

A run such as "abcdefgh" or "qwertyuiop" only tells an attacker where to start and how far to go, like a repeat. The fourth and later letters or digits of a run count as a repeat. For symbols, such as `!@#$`, that starts at the second one.

* **Alphabets:** Latin, Russian with and without "ё", and Greek.
* **Rows:** QWERTY, QWERTZ, AZERTY and Russian ЙЦУКЕН, and the digits.
* **Columns and pairs of rows:** "1qaz2wsx", "zaq1xsw2", "1qazxsw2", "qazwsx" and "1q2w3e4r". The common list has about 50 passwords like these, but only some of the variations: "zaq1xsw2cde3" was REASONABLE and "1q2w3e4r5t6y7u" was STRONG.

All of them work forwards and backwards, and in either case. A change of the case adds one bit. When one run ends and another starts, as in "abcd1234", the first three characters of the second one count in full. So a longer password never loses bits because of a run.

The shortest run is four, because words have many runs of three, such as "wer" in "power". This is how often a run on the keyboard lowers the score of 8,000 words for each language and of 6,000 random passwords with 12 characters:

| Shortest run | English | Spanish | French | German | Russian | Random a–z | Random a–z, A–Z, 0–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 2.0% | 2.0% | 2.4% | 5.5% | 7.2% | 7.1% | 6.5% |
| **4** | 0.03% | 0.04% | 0.09% | 0.24% | 0.13% | 0.48% | 0.35% |
| 5 | 0% | 0% | 0% | 0% | 0.01% | 0% | 0.08% |

Runs in the alphabet are rarer:

| Shortest run | English | Spanish | French | German | Russian | Random a–z | Random a–z, A–Z, 0–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 0.9% | 1.4% | 0.5% | 1.7% | 2.4% | 2.1% | 1.4% |
| **4** | 0% | 0.04% | 0% | 0.03% | 0.03% | 0% | 0% |
| 5 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

With four, the words lose at most 0.01 bits on average. A word like "poverty", "understudy" or Spanish "estuvo" loses about 4. No strength code changed for 7,500 phrases of four words. Five would leave "qwertyuiopasdfgh" at 41 bits instead of 32.

Not included: columns with Shift ("!QAZ") and the unshifted number row of AZERTY. The common list has the usual ones.


Must be in 2.0
--------------

These change scores or results:

* Symbols and letters at both ends count, repeats count less, and common passwords are VERY_WEAK.
* Runs in the alphabet and on the keyboard count for little.
* A common password with only digits and symbols around it gets the bits of the list plus those of the extra characters. Without this, counting the symbols would have made "Dragon1!" stronger than before.
* NFC, emoji, and the size of scripts.
* `addTrigraphMap()` and `addCommonPasswords()` add to what is there. Before, a second call replaced the first.
* `null` in the types, and the new `entropyBits`.
* The library now needs Node.js 10, Chrome 64, Edge 79, Firefox 78 or Safari 11.1, for Unicode in regular expressions.

Can come later
--------------

These do not affect anyone who does not load them:

* Tables for more languages, pinyin and romaji
* Common passwords and words for more languages
* Sizes for more scripts (a small change for those scripts)

Open questions
--------------

1. **The `1 - probability` formula**, see above. Recommendation: leave it for 3.0.
2. **Which languages next?** Recommendation: French, German, Portuguese and Russian, when someone asks.
