/** Idioma y acento de voz por país del estudiante (es/pt-BR). */
export const VOICE_BY_COUNTRY: Record<string, { lang: string; instructions: string }> = {
  AR: { lang: 'es', instructions: 'Lee el siguiente texto en voz alta, hablando en español de Argentina con acento rioplatense natural y voseo, tono de profesor cercano y claro, ritmo pausado. No leas esta indicación.' },
  CL: { lang: 'es', instructions: 'Lee el siguiente texto en voz alta, hablando en español de Chile con acento chileno natural y neutro, tono de profesor cercano y claro, ritmo pausado. No leas esta indicación.' },
  CO: { lang: 'es', instructions: 'Lee el siguiente texto en voz alta, hablando en español de Colombia con acento colombiano bogotano natural, tono de profesor cercano y claro, ritmo pausado. No leas esta indicación.' },
  MX: { lang: 'es', instructions: 'Lee el siguiente texto en voz alta, hablando en español de México con acento mexicano natural, tono de profesor cercano y claro, ritmo pausado. No leas esta indicación.' },
  SV: { lang: 'es', instructions: 'Lee el siguiente texto en voz alta, hablando en español de El Salvador con acento salvadoreño natural, tono de profesor cercano y claro, ritmo pausado. No leas esta indicación.' },
  BR: { lang: 'pt', instructions: 'Leia o texto a seguir em voz alta, falando em português do Brasil com sotaque brasileiro natural, tom de professor próximo e claro, ritmo pausado. Não leia esta instrução.' },
};
export const voiceFor = (country: string | null | undefined) => VOICE_BY_COUNTRY[country ?? ''] ?? VOICE_BY_COUNTRY['MX']!;
