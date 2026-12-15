export type Answers = Record<string, string>;
export type Values = {
  operatorName: string; operatorAddress: string; representative: string; contactEmail: string; cnpj: string;
  domain: string; googleClientId: string; adminEmails: string; databaseId: string;
};
export function validCnpj(value: string): boolean;
export function validate(answers: Answers): { values: Values; errors: string[] };
export function applyWrangler(source: string, values: Values): string;
export function applySite(source: string, values: Values): string;
