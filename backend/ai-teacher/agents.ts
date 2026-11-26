// Selección pura del profesor IA asignado: gana la asignación más específica (materia > nivel > país), luego prioridad.
export type TeacherAgent = { id: string; name: string; persona: string; instructions: string; model: string | null; enabled: boolean };
export type TeacherAssignment = { agent_id: string; subject_stable_key: string | null; country: string | null; level: string | null; priority: number };
export function pickTeacher(agents: TeacherAgent[], assignments: TeacherAssignment[], ctx: { subject: string; country: string; level: string }): TeacherAgent | null {
  const byId = new Map(agents.filter(a => a.enabled).map(a => [a.id, a]));
  const score = (a: TeacherAssignment) => (a.subject_stable_key ? 4 : 0) + (a.level ? 2 : 0) + (a.country ? 1 : 0);
  const match = assignments
    .filter(a => byId.has(a.agent_id) && (!a.subject_stable_key || a.subject_stable_key === ctx.subject) && (!a.country || a.country === ctx.country) && (!a.level || a.level === ctx.level))
    .sort((x, y) => score(y) - score(x) || y.priority - x.priority)[0];
  return match ? byId.get(match.agent_id) ?? null : null;
}
// Las reglas base de NODEV52 (materia, seguridad, no acreditación) siempre prevalecen sobre la configuración del agente.
export function agentInstructions(agent: TeacherAgent | null): string {
  if (!agent) return '';
  return [`Identidad docente configurada por NODEV52: «${agent.name}». ${agent.persona}`.trim(), agent.instructions ? `Indicaciones pedagógicas adicionales (subordinadas a todas las reglas anteriores): ${agent.instructions}` : ''].filter(Boolean).join('\n');
}
