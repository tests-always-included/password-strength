Scores: 1.x and 2.0
===================

Made by `util/compare-scores.js`; do not edit. The passwords are made up or from the bundled list. More than half of the fixture is random characters. It has no real user passwords, so the counts do not predict what happens on a real site.


With both data files
--------------------

Of 414 passwords, 40 moved up, 22 moved down and 352 stayed.

| 1.x | Total | 2.0 VERY_WEAK | 2.0 WEAK | 2.0 REASONABLE | 2.0 STRONG | 2.0 VERY_STRONG | Up | Down |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| VERY_WEAK | 115 | 99 | 14 | 2 | 0 | 0 | 16 | 0 |
| WEAK | 58 | 9 | 40 | 6 | 3 | 0 | 9 | 9 |
| REASONABLE | 44 | 2 | 3 | 27 | 10 | 2 | 12 | 5 |
| STRONG | 43 | 0 | 1 | 4 | 35 | 3 | 3 | 5 |
| VERY_STRONG | 154 | 2 | 0 | 0 | 1 | 151 | 0 | 3 |


Without data files
------------------

Of 414 passwords, 0 moved up, 7 moved down and 407 stayed.

| 1.x | Total | 2.0 VERY_WEAK | 2.0 WEAK | 2.0 REASONABLE | 2.0 STRONG | 2.0 VERY_STRONG | Up | Down |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| VERY_WEAK | 164 | 164 | 0 | 0 | 0 | 0 | 0 | 0 |
| WEAK | 61 | 1 | 60 | 0 | 0 | 0 | 0 | 1 |
| REASONABLE | 59 | 0 | 3 | 56 | 0 | 0 | 0 | 3 |
| STRONG | 44 | 0 | 0 | 2 | 42 | 0 | 0 | 2 |
| VERY_STRONG | 86 | 0 | 0 | 1 | 0 | 85 | 0 | 1 |


Examples
--------

With both data files. The bits are what the strength code is based on.

| Password | 1.x | Bits | 2.0 | Bits | Change |
| --- | --- | --- | --- | --- | --- |
| `$$$$$$` | VERY_WEAK | 0.0 | VERY_WEAK | 7.0 |  |
| `$$$$$MONEY$$$$$` | VERY_WEAK | 24.3 | VERY_WEAK | 25.5 |  |
| `$@@$MONEY$@$$@@$$$@@@` | VERY_WEAK | 24.3 | WEAK | 44.2 | up |
| `~…(200×)hunter2!…(200×)` | WEAK | 39.0 | WEAK | 44.5 |  |
| `hunter2` | WEAK | 32.6 | VERY_WEAK | 16.1 | down |
| `hunter2!!!!!!!!!!` | WEAK | 35.3 | VERY_WEAK | 25.4 | down |
| `aaaaaaaaaaaaaaaa` | STRONG | 74.1 | VERY_WEAK | 13.2 | down |
| `abcabcabcabcabcabc` | VERY_STRONG | 83.3 | VERY_WEAK | 27.2 | down |
| `password` | WEAK | 35.1 | VERY_WEAK | 13.3 | down |
| `Password1!` | REASONABLE | 53.2 | VERY_WEAK | 21.5 | down |
| `password!@#$%^&*()` | WEAK | 44.4 | VERY_WEAK | 22.5 | down |
| `monkey123456789!` | VERY_STRONG | 80.2 | WEAK | 32.6 | down |
| `1q2w3e4r5t6y` | REASONABLE | 61.3 | VERY_WEAK | 13.3 | down |
| `qwertyuiop` | WEAK | 45.9 | VERY_WEAK | 13.3 | down |
| `giraffe1!` | WEAK | 41.4 | WEAK | 47.0 |  |
| `giraffe!!!!!!!!!!` | WEAK | 34.6 | WEAK | 43.2 |  |
| `mango!!!!!!!!!!` | VERY_WEAK | 24.7 | WEAK | 33.3 | up |
| `Kp3#zQ9` | WEAK | 43.6 | WEAK | 43.6 |  |
| `Kp3#zQ9!!!` | WEAK | 44.8 | REASONABLE | 52.9 | up |
| `#Kp3zQ9$v!` | REASONABLE | 52.4 | STRONG | 65.5 | up |
| `x7Q!m2@Lp9#Z` | STRONG | 78.7 | STRONG | 78.7 |  |
| `correct horse battery staple` | VERY_STRONG | 139.9 | VERY_WEAK | 13.3 | down |
| `copper-lantern-orbit` | VERY_STRONG | 100.0 | VERY_STRONG | 95.7 |  |
| `quote.basket_quote.rocket` | VERY_STRONG | 138.9 | VERY_STRONG | 114.1 |  |
| `!#%&(+=?` | VERY_WEAK | 24.0 | VERY_WEAK | 32.0 |  |
| `пароль` | VERY_WEAK | 15.5 | VERY_WEAK | 30.3 |  |
| `пароль123` | VERY_WEAK | 10.8 | WEAK | 41.4 | up |
| `йцукенгшщз` | WEAK | 33.2 | VERY_WEAK | 18.1 | down |
| `qwertz!` | VERY_WEAK | 29.3 | VERY_WEAK | 22.0 |  |
| `poiuytrewq!` | REASONABLE | 51.0 | VERY_WEAK | 18.5 | down |
| `1q2w3e4r5t6y7u` | STRONG | 71.5 | VERY_WEAK | 19.0 | down |
| `giraffe1234567890` | VERY_STRONG | 84.3 | REASONABLE | 52.8 | down |
| `abcdefgh` | WEAK | 35.9 | VERY_WEAK | 13.3 | down |
| `abcdefghijkl` | REASONABLE | 55.1 | VERY_WEAK | 17.4 | down |
| `zyxwvutsrqpo` | REASONABLE | 56.3 | VERY_WEAK | 17.4 | down |
| `абвгдежзий` | WEAK | 33.2 | VERY_WEAK | 18.1 | down |
| `abcdqwerty` | WEAK | 42.9 | VERY_WEAK | 30.3 | down |
| `йцукенgiraffe` | WEAK | 33.2 | REASONABLE | 50.9 | up |
| `密码密码` | VERY_WEAK | 4.0 | WEAK | 36.9 | up |
| `我喜欢喝绿茶和咖啡` | VERY_WEAK | 28.5 | VERY_STRONG | 83.1 | up |
| `éclair` | VERY_WEAK | 22.5 | VERY_WEAK | 28.2 |  |
| `contraseña` | WEAK | 45.1 | WEAK | 45.7 |  |
| `😀😀😀😀` | VERY_WEAK | 8.0 | VERY_WEAK | 9.0 |  |
| `👨‍👩‍👧‍👦🚀🎸🐙🍕` | REASONABLE | 58.4 | WEAK | 35.0 | down |
| `ｐａｓｓｗｏｒｄ` | VERY_WEAK | 22.0 | VERY_WEAK | 13.3 |  |
