Demo page
=========

<https://tests-always-included.github.io/password-strength/>

Everything is on this branch, with no build step. The page makes no requests to other sites, and its Content-Security-Policy blocks them. The password is never sent or stored.


Showing another version
-----------------------

The library is in a folder named after its version. For 2.0.0, after it is released:

    v=2.0.0
    mkdir $v
    git show $v:lib/password-strength.js > $v/password-strength.js
    git show $v:data/common-passwords.json > $v/common-passwords.json
    git show $v:data/trigraphs.json > $v/trigraphs.json
    sed -i "s/1\.2\.0/$v/g" index.html
    git rm -r 1.2.0

Try it with `python3 -m http.server`, then commit and push.
