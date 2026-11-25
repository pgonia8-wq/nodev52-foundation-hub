/** Only explicitly single-country references qualify as national sources. */
const COUNTRIES = {
  AR: "Argentina", CL: "Chile", BR: "Brasil", CO: "Colombia", SV: "El Salvador", MX: "México",
} as const;
export type SourceCountry = keyof typeof COUNTRIES;

export function sourceMatchesCountry(scope: string | null | undefined, country: SourceCountry): boolean {
  return scope === country || scope === COUNTRIES[country];
}

export function sourceCountryCode(scope: string | null | undefined): SourceCountry | null {
  return (Object.keys(COUNTRIES) as SourceCountry[]).find((country) => sourceMatchesCountry(scope, country)) ?? null;
}