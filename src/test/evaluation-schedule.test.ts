import { describe, it, expect } from 'vitest';
import { requiredAssessment, diagnosticScope } from '../../backend/evaluation/schedule';
const d = (s: string) => new Date(s + 'T12:00:00Z');
describe('evaluaciones obligatorias', () => {
  it('sin diagnóstico puntuado exige diagnóstico', () => expect(requiredAssessment(true, [], d('2026-11-26'))).toBe('diagnostic'));
  it('sin suscripción vigente no exige nada', () => expect(requiredAssessment(false, [], d('2026-11-26'))).toBeNull());
  it('a los 7 días exige la semanal', () => {
    const h = [{ kind: 'diagnostic' as const, status: 'scored', scoredAt: '2026-11-01T00:00:00Z' }];
    expect(requiredAssessment(true, h, d('2026-11-05'))).toBeNull();
    expect(requiredAssessment(true, h, d('2026-11-08'))).toBe('weekly');
  });
  it('a los 30 días exige la mensual antes que la semanal', () => {
    const h = [{ kind: 'diagnostic' as const, status: 'scored', scoredAt: '2026-10-01T00:00:00Z' }, { kind: 'weekly' as const, status: 'scored', scoredAt: '2026-10-29T00:00:00Z' }];
    expect(requiredAssessment(true, h, d('2026-11-01'))).toBe('monthly');
  });
  it('más de 60 días de ciclo: repaso del propio año', () => expect(diagnosticScope('AR', 4, d('2026-06-01'))).toEqual({ grades: [4], mode: 'repaso_propio_anio' }));
  it('60 días o menos: año anterior y actual', () => expect(diagnosticScope('AR', 4, d('2026-04-15'))).toEqual({ grades: [3, 4], mode: 'anterior_y_actual' }));
});
