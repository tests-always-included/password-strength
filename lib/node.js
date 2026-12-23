"use strict";

// Assigned one by one so Node.js can find the names for ES module imports.
exports.PasswordStrength = require("./password-strength.js");
exports.PasswordStrengthCode = Object.freeze({
    VERY_WEAK: "VERY_WEAK",
    WEAK: "WEAK",
    REASONABLE: "REASONABLE",
    STRONG: "STRONG",
    VERY_STRONG: "VERY_STRONG"
});
exports.commonPasswords = require("../data/common-passwords.json");
exports.trigraphs = require("../data/trigraphs.json");
