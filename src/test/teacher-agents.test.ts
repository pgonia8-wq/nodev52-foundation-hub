import { describe, expect, it } from 'vitest';
import { pickTeacher, type TeacherAgent } from '../../backend/ai-teacher/agents';
const a = (id: string, enabled = true): TeacherAgent => ({ id, name: id, persona: '', instructions: '', model: null, enabled });
const ctx = { subject: 'mat', country: 'MX', level: 'secundaria' };
describe('asignación de profesores IA', () => {
  it('la asignación por materia gana a la de país', () => {
    expect(pickTeacher([a('pais'), a('materia')], [{ agent_id: 'pais', subject_stable_key: null, country: 'MX', level: null, priority: 9 }, { agent_id: 'materia', subject_stable_key: 'mat', country: null, level: null, priority: 0 }], ctx)?.id).toBe('materia');
  });
  it('no aplica una asignación de otro nivel o país', () => {
    expect(pickTeacher([a('x')], [{ agent_id: 'x', subject_stable_key: null, country: 'AR', level: null, priority: 0 }], ctx)).toBeNull();
    expect(pickTeacher([a('x')], [{ agent_id: 'x', subject_stable_key: null, country: null, level: 'primaria', priority: 0 }], ctx)).toBeNull();
  });
  it('un profesor desactivado nunca se asigna', () => {
    expect(pickTeacher([a('x', false)], [{ agent_id: 'x', subject_stable_key: 'mat', country: null, level: null, priority: 0 }], ctx)).toBeNull();
  });
});
