import type { StudyProgramChoice } from '../../contracts/v1/study-program';
import type { ProgramCode, QuoteLine, CommercialQuote } from '../../contracts/v1/commercial';
export const currencies: Record<string, string> = { AR: 'ARS', CL: 'CLP', BR: 'BRL', CO: 'COP', MX: 'MXN', SV: 'USD' };
export const programCodes: ProgramCode[] = ['basic', 'intermediate_1', 'intermediate_2', 'intensive_1', 'intensive_2', 'intensive_3'];
export const programLabels: Record<ProgramCode, string> = { basic: 'Básico / Refuerzo · 2 h semanales', intermediate_1: 'Intermedio · 3 × 1 h semanales', intermediate_2: 'Intermedio · 3 × 2 h semanales', intensive_1: 'Intensivo · 1 h diaria', intensive_2: 'Intensivo · 2 h diarias', intensive_3: 'Intensivo · 3 h diarias' };
export const programLabelsPt: Record<ProgramCode, string> = { basic: 'Básico / Reforço · 2 h semanais', intermediate_1: 'Intermediário · 3 × 1 h semanais', intermediate_2: 'Intermediário · 3 × 2 h semanais', intensive_1: 'Intensivo · 1 h diária', intensive_2: 'Intensivo · 2 h diárias', intensive_3: 'Intensivo · 3 h diárias' };
export function currencyDigits(currency: string) { return currency === 'CLP' ? 0 : 2; }
export function formatAmount(minor: number, currency: string, locale = 'es-MX') { return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(minor / 10 ** currencyDigits(currency)); }
export function codeForChoice(choice: StudyProgramChoice): ProgramCode {
  if (choice.program === 'basico') return 'basic';
  if (choice.program === 'intermedio') return choice.sessionHours === 1 ? 'intermediate_1' : 'intermediate_2';
  return choice.dailyHours === 1 ? 'intensive_1' : choice.dailyHours === 2 ? 'intensive_2' : 'intensive_3';
}
export function choiceForCode(code: string, optional = false): StudyProgramChoice {
  switch (code) {
    case 'basic': return { program: 'basico', daysPerWeek: optional ? 2 : 1 };
    case 'intermediate_1': return { program: 'intermedio', sessionHours: 1 };
    case 'intermediate_2': return { program: 'intermedio', sessionHours: 2 };
    case 'intensive_1': return { program: 'intensivo', dailyHours: 1, saturday: optional };
    case 'intensive_2': return { program: 'intensivo', dailyHours: 2, saturday: optional };
    case 'intensive_3': return { program: 'intensivo', dailyHours: 3, saturday: optional };
    default: throw new Error('Programa no válido');
  }
}
export function quoteSubjects(lines: QuoteLine[], country: string): CommercialQuote {
  const currency = currencies[country]; if (!currency) throw new Error('País no admitido');
  const seen = new Set<string>(); let totalMinor = 0;
  for (const line of lines) {
    const key = `${line.studentId}:${line.subjectKey}`;
    if (seen.has(key)) throw new Error('Materia duplicada'); seen.add(key);
    if (!line.tariff.available || line.tariff.country !== country || line.tariff.currency !== currency || !Number.isSafeInteger(line.tariff.amount_minor) || line.tariff.amount_minor <= 0) throw new Error('Tarifa no disponible');
    totalMinor += line.tariff.amount_minor; if (!Number.isSafeInteger(totalMinor)) throw new Error('Importe fuera de rango');
  }
  return { currency, totalMinor, lines };
}
