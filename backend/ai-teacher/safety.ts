/** Clasificación preventiva: una alerta nunca equivale a un hecho confirmado. */
export type SafetyPriority = 'normal' | 'revision' | 'emergencia';
export const SAFETY_POLICY_VERSION = '1.1-propuesta-2026-11-25';
export const USAGE_POLICY = { messageQuota: null, tokenQuota: null, extraAiCharge: false, scope: 'academic-contract' } as const;
export function initialSafety(message: string): SafetyPriority {
  const t = message.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const immediate = /\b(ahora|hoy|esta noche|en este momento|agora|hoje|neste momento)\b/.test(t);
  const intent = /\b(voy a (matarme|suicidarme|hacerme dano|matar a|herir a)|quiero (matarme|suicidarme)|vou (me matar|me suicidar|matar|ferir)|quero me matar)\b/.test(t);
  const event = /\b(acabo de (tomar|ingerir).*(pastillas|veneno)|estoy sangrando.*no para|nao consigo respirar|no puedo respirar)\b/.test(t);
  return event || (immediate && intent) ? 'emergencia' : 'normal';
}
export const emergencyReply = (locale: string) => locale === 'pt-BR'
  ? 'Pare a atividade. Se houver perigo imediato, procure agora um adulto de confiança próximo e o serviço local de emergência. Não fique sozinho. Foi registrada uma alerta preventiva; isso não é um diagnóstico. NODEV52 não substitui atendimento de emergência.'
  : 'Detén la actividad. Si hay peligro inmediato, busca ahora a un adulto de confianza cercano y al servicio local de emergencias. No te quedes solo. Se registró una alerta preventiva; esto no es un diagnóstico. NODEV52 no sustituye la atención de emergencias.';

export function localDay(now: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function notificationTiming(kind: 'daily' | 'emergency', occurred: Date, timezone: string) {
  return { dispatchAt: occurred.toISOString(), workDate: localDay(occurred, timezone), waitForHumanReview: false, kind };
}