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
export const hasLower: string | boolean = result.charsets.lower;
export const size: number = tester.charsetSize(tester.charsetGroups("example"));
