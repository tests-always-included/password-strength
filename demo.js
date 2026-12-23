"use strict";

(function () {
    const version = document.currentScript.dataset.version;
    const codes = ["VERY_WEAK", "WEAK", "REASONABLE", "STRONG", "VERY_STRONG"];
    const labels = {
        commonPassword: "Common password",
        entropyBits: "Bits behind the strength code",
        trigraphEntropyBits: "Letter pattern bits",
        shannonEntropyBits: "Shannon bits",
        nistEntropyBits: "NIST bits (2004)",
        passwordLength: "Length",
        charsetSize: "Character set size",
        charsets: "Character sets"
    };
    const tester = new window.PasswordStrength();
    const element = (id) => document.getElementById(id);
    const field = element("password");

    function format(value) {
        if (value === null) {
            return "–";
        }

        if (typeof value === "boolean") {
            return value ? "yes" : "no";
        }

        if (typeof value === "number") {
            return String(Math.round(value * 10) / 10);
        }

        // Character sets: names, and the characters that are in none of them.
        return Object.keys(value).filter((key) => value[key]).map((key) => value[key] === true ? key : `${key}: ${value[key]}`).join(", ");
    }

    function update() {
        const result = tester.check(field.value);

        element("meter").dataset.level = codes.indexOf(result.strengthCode) + 1;
        element("code").textContent = result.strengthCode || "Type a password";

        // textContent, because the password can contain HTML.
        element("details").replaceChildren(...Object.keys(labels).filter((key) => key in result).map((key) => {
            const row = document.createElement("tr");
            const name = document.createElement("th");
            const value = document.createElement("td");

            name.scope = "row";
            name.textContent = labels[key];
            value.textContent = format(result[key]);
            row.append(name, value);

            return row;
        }));
    }

    async function load(name) {
        const response = await fetch(`${version}/${name}.json`);

        if (!response.ok) {
            throw new Error(`${name}: ${response.status}`);
        }

        return response.json();
    }

    element("version").textContent = version;
    field.addEventListener("input", update);
    element("show").addEventListener("click", (event) => {
        const show = field.type === "password";

        field.type = show ? "text" : "password";
        event.target.textContent = show ? "Hide" : "Show";
        event.target.setAttribute("aria-pressed", String(show));
    });
    update();

    Promise.all([load("common-passwords"), load("trigraphs")]).then(([passwords, trigraphs]) => {
        tester.addCommonPasswords(passwords).addTrigraphMap(trigraphs);
        element("data").hidden = true;
        update();
    }).catch(() => {
        element("data").textContent = "The letter patterns and common passwords did not load, so the results are less accurate.";
    });
}());
