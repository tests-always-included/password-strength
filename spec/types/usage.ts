// Compiled, never run. This fails when the type definitions stop working.
import {
    PasswordStrength,
    PasswordStrengthCode,
    commonPasswords,
    trigraphs
} from "../../lib/node.js";

const tester = new PasswordStrength().addCommonPasswords(commonPasswords).addTrigraphMap(trigraphs);
const result = tester.check("example");

export const isWeak: boolean = result.strengthCode === PasswordStrengthCode.WEAK;
export const bits: number = result.entropyBits;

// These are null without a password, or without a list of common passwords.
export const code: PasswordStrengthCode | null = result.strengthCode;
export const isCommon: boolean | null = result.commonPassword;
export const hasLower: string | boolean | undefined = result.charsets?.lower;

// @ts-expect-error The code can be null.
export const notNull: PasswordStrengthCode = result.strengthCode;

// @ts-expect-error The answer can be null.
export const notNullCommon: boolean = result.commonPassword;

// Several tables and lists
tester.addTrigraphMap({ abc: 1 }).addTrigraphMap().addCommonPasswords(["abc"]).addCommonPasswords("def\nghi");
export const size: number = tester.charsetSize(tester.charsetGroups("example"));
