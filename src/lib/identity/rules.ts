// Reglas de identidad (RMDR-008, Fase 1). El servidor las vuelve a validar; esto solo guía la interfaz.
export const ADULT_AGE = 18;
export const MIN_AGE = 5;
export const MAX_AGE = 99;
export const COUNTRIES = [
  { code: "AR", name: "Argentina", locale: "es" },
  { code: "CL", name: "Chile", locale: "es" },
  { code: "BR", name: "Brasil", locale: "pt-BR" },
  { code: "CO", name: "Colombia", locale: "es" },
  { code: "SV", name: "El Salvador", locale: "es" },
  { code: "MX", name: "México", locale: "es" },
] as const;
export type CountryCode = (typeof COUNTRIES)[number]["code"];

export function ageFromBirthYear(birthYear: number, now = new Date()): number {
  return now.getFullYear() - birthYear;
}
export function ageFromBirthDate(birthDate: string, now = new Date()): number {
  const [y, m, d] = birthDate.split("-").map(Number) as [number, number, number];
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age;
}
export function classifyAge(age: number): "too_young" | "minor" | "adult" | "too_old" {
  if (age < MIN_AGE) return "too_young";
  if (age > MAX_AGE) return "too_old";
  return age < ADULT_AGE ? "minor" : "adult";
}
export function localeForCountry(code: CountryCode): "es" | "pt-BR" {
  return COUNTRIES.find((c) => c.code === code)?.locale ?? "es";
}
