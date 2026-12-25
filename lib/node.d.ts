export const commonPasswords: string[];
export const trigraphs: PasswordStrengthTrigraphMap;

export class PasswordStrength {
    charsets: PasswordStrengthGroups;
    commonPasswords: null | string[];
    moreTrigraphs: PasswordStrengthTrigraphMap[];
    trigraph: null | PasswordStrengthTrigraphMap;

    addCommonPasswords(passwords?: null | string[] | string): this;
    addTrigraphMap(map?: null | PasswordStrengthTrigraphMap): this;
    charsetGroups(password: string): { [key: string]: boolean | string };
    charsetSize(groups: { [key: string]: boolean | string }): number;
    check(password: string): PasswordStrengthStatistics;
    checkCommonPasswords(password: string): null | boolean;
    checkTrigraph(password: string, charsetSize: number): null | number;
    determineStrength(status: Partial<PasswordStrengthStatistics>): PasswordStrengthCode;
    nistScore(password: string): number;
    otherChars(password: string): string;
    shannonScore(password: string): number;
}

export interface PasswordStrengthGroups {
    [key: string]: string;
}

export interface PasswordStrengthTrigraphMap {
    [key: string]: number;
}

export interface PasswordStrengthStatistics {
    charsetSize: number;
    commonPassword: null | boolean;
    entropyBits: number;
    nistEntropyBits: number;
    passwordLength: number;
    shannonEntropyBits: number;
    strengthCode: null | PasswordStrengthCode;
    trigraphEntropyBits: null | number;
    charsets: null | Record<string, string | boolean>;
}

export enum PasswordStrengthCode {
    VERY_WEAK = "VERY_WEAK",
    WEAK = "WEAK",
    REASONABLE = "REASONABLE",
    STRONG = "STRONG",
    VERY_STRONG = "VERY_STRONG",
}
