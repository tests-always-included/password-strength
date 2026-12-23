"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const filename = path.join(__dirname, "../../lib/password-strength.js");
const source = fs.readFileSync(filename, "utf8");

function load(globals) {
    const context = vm.createContext(globals);

    vm.runInContext(source, context, { filename });

    return context;
}

describe("module wrapper", function () {
    function expectWorks(PasswordStrength) {
        expect(new PasswordStrength().check("abcd1234").shannonEntropyBits).toBe(24);
    }

    it("sets a global in a browser", function () {
        expectWorks(load({}).PasswordStrength);
    });
    it("uses module.exports", function () {
        const context = load({ module: { exports: {} } });

        expectWorks(context.module.exports);
        expect(context.PasswordStrength).toBeUndefined();
    });
    it("uses exports", function () {
        expectWorks(load({ exports: {} }).exports.PasswordStrength);
    });
    it("registers with an AMD loader and keeps the global", function () {
        const define = jasmine.createSpy("define");

        define.amd = {};
        const context = load({ define });

        expect(define).toHaveBeenCalledWith("PasswordStrength", [], jasmine.any(Function));
        expectWorks(define.calls.mostRecent().args[2]());
        expectWorks(context.PasswordStrength);
    });
    it("ignores a define function that is not for AMD", function () {
        const define = jasmine.createSpy("define");

        expectWorks(load({ define }).PasswordStrength);
        expect(define).not.toHaveBeenCalled();
    });
    it("registers with modulejs", function () {
        const modulejs = { define: jasmine.createSpy("define") };

        load({ modulejs });
        expectWorks(modulejs.define.calls.mostRecent().args[1]());
    });
    it("works without new", function () {
        const PasswordStrength = load({}).PasswordStrength;

        expectWorks(PasswordStrength);
        expect(PasswordStrength()).toBeInstanceOf(PasswordStrength);
    });
    it("works without Math.log2", function () {
        const context = vm.createContext({});

        vm.runInContext("delete Math.log2", context);
        vm.runInContext(source, context, { filename });
        expectWorks(context.PasswordStrength);
    });
});
