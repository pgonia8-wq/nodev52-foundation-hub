import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { auditReferenceLinks, getPedagogicalReference, referenceLibrarySchema } from '../../backend/curriculum/reference-library';

execFileSync('python3', ['scripts/prepare_reference_library.py']);
const library = referenceLibrarySchema.parse(JSON.parse(readFileSync(join(tmpdir(), 'nodev52-reference-library/reference-library-v1.json'), 'utf8')));
const reference = (country: 'AR' | 'CL' | 'BR' | 'CO' | 'SV' | 'MX' = 'MX') =>
  getPedagogicalReference(library, 'PRI-MAT-02', { declaredCountry: country, declaredGrade: '2', age: 5 });

describe('Biblioteca documental: conservación y pedagogía responsable', () => {
  it('conserva los seis originales y los documentos académicos previos con huellas verificables', () => {
    expect(library.documents).toHaveLength(10);
    expect(library.documents.filter(d => d.source_path.startsWith('docs/academic-library/sources/'))).toHaveLength(6);
    for (const document of library.documents)
      expect(createHash('sha256').update(readFileSync(document.source_path)).digest('hex')).toBe(document.sha256);
  });
  it('conserva las 163 referencias base sin modificar registros en vivo', () => {
    expect(auditReferenceLinks(library).subjects).toBe(163);
    expect(reference().canonicalSubjectId).toBeNull();
    expect(library.live_catalog_modified).toBe(false);
  });
  it('usa terminología de los seis países como contexto, no como equivalencia oficial', () => {
    expect(library.countries).toEqual(['AR', 'CL', 'BR', 'CO', 'SV', 'MX']);
    expect(reference('BR').countryContext.locale).toBe('pt-BR');
    expect(reference('BR').countryContext.observedTerminology).toContain('Ano do Ensino Fundamental');
    expect(reference('MX').countryContext.observedTerminology).toContain('Saberes y Pensamiento Científico');
    expect(reference('MX').countryContext.isOfficialEquivalence).toBe(false);
  });
  it('muestra solo la fuente documentada del país, sin reemplazo argentino', () => {
    expect(reference('MX').sourceReferences.map(source => source.id)).toEqual(['SRC-MEX-001']);
    expect(reference('CL').sourceReferences.map(source => source.id)).toEqual(['SRC-CHL-001']);
    expect(reference('AR').sourceReferences.map(source => source.id)).toEqual(['SRC-ARG-001']);
  });
  it('no usa referencias universitarias multipaís como fuente mexicana específica', () => {
    expect(getPedagogicalReference(library, 'UNI-ADM-101', { declaredCountry: 'MX' }).sourceReferences).toEqual([]);
  });
  it('país y grado no producen diagnóstico ni excluyen a quien tiene cinco años', () => {
    const context = reference();
    expect(context.individualContext.age).toBe(5);
    expect(context.individualContext.requiresDiagnosis).toBe(true);
    expect(context.individualContext.diagnosis).toBeNull();
    expect(context.policy.country_determines_level).toBe(false);
  });
  it('permite distintos contextos individuales para alumnos del mismo país y grado', () => {
    const first = getPedagogicalReference(library, 'PRI-MAT-02', { declaredCountry: 'MX', declaredGrade: '2',
      diagnosis: { evidenceIds: ['e-1'], demonstratedUnderstanding: 'Domina suma' },
      cognitiveDevelopment: 'Requiere apoyo concreto', previousKnowledge: ['Conteo'],
      goal: 'Comprender resta', language: 'es', terminology: 'Resta', learningPace: 'Pausado', reinforcementNeeds: ['Resta'] });
    const second = getPedagogicalReference(library, 'PRI-MAT-02', { declaredCountry: 'MX', declaredGrade: '2',
      diagnosis: { evidenceIds: ['e-2'], demonstratedUnderstanding: 'Domina suma y resta' }, learningPace: 'Ágil' });
    expect(first.individualContext).not.toEqual(second.individualContext);
    expect(first.individualContext.requiresDiagnosis).toBe(false);
    expect(first.individualContext.reinforcementNeeds).toEqual(['Resta']);
    expect(first.individualContext.goal).toBe('Comprender resta');
    expect(first.individualContext.cognitiveDevelopment).toBe('Requiere apoyo concreto');
    expect(first.individualContext.previousKnowledge).toEqual(['Conteo']);
    expect(first.individualContext.terminology).toBe('Resta');
  });
  it('no trata una afirmación sin evidencias como diagnóstico', () => {
    const context = getPedagogicalReference(library, 'PRI-MAT-02', { declaredCountry: 'AR',
      diagnosis: { evidenceIds: [], demonstratedUnderstanding: 'Domina todo' } });
    expect(context.individualContext.requiresDiagnosis).toBe(true);
    expect(context.individualContext.diagnosis).toBeNull();
  });
  it('retiene dependencias como sugerencias, sin umbral de nota ni requisito institucional', () => {
    const context = reference();
    expect(context.dependenciesForReference.length).toBeGreaterThan(0);
    expect(context.dependenciesForReference.every(d => d.enforced === false && d.role === 'advisory')).toBe(true);
    expect(JSON.stringify(context)).not.toContain('6.0/10');
    expect(context.pedagogicalSuggestions['Prerrequisitos_Obligatorios']).toBeUndefined();
    expect(context.policy.institutional_prerequisites_enforced).toBe(false);
    expect(context.policy.documentary_grading_applied).toBe(false);
  });
  it('no activa los contratos documentales ni adopta sus afirmaciones de oficialidad o licencia', () => {
    expect(reference().originalContractsActivated).toBe(false);
    expect(reference().policy.official_endorsement_claimed).toBe(false);
    expect(reference().sourceReferences.length).toBeGreaterThan(0);
    expect(reference().sourceReferences.every(s => s.verification === 'not_independently_verified' && !s.commercialReuseAuthorized)).toBe(true);
  });
  it('permite mejorar métodos y contenido relevante sin profundidad innecesaria', () => {
    const { policy } = reference();
    expect(policy.improve_methods_when_rigorous_and_suitable).toBe(true);
    expect(policy.allow_relevant_additional_content).toBe(true);
    expect(policy.avoid_unnecessary_complexity).toBe(true);
    expect(policy.multimodal).toBe(true);
    expect(policy.multilingual).toBe(true);
  });
  it('requiere rigor, verificación de información cambiante y reconocimiento de incertidumbre', () => {
    const { policy } = reference();
    expect(policy.distinguish_facts_from_interpretations).toBe(true);
    expect(policy.verify_changing_information).toBe(true);
    expect(policy.acknowledge_uncertainty).toBe(true);
  });
  it('exige comprensión antes de aumentar dificultad y evita sobrecarga y calendario forzado', () => {
    const { policy } = reference();
    expect(policy.comprehension_before_difficulty_increase).toBe(true);
    expect(policy.avoid_repeating_mastered_content).toBe(true);
    expect(policy.require_purposeful_exercises).toBe(true);
    expect(policy.avoid_premature_advanced_terms).toBe(true);
    expect(policy.avoid_unnecessary_length_and_task_load).toBe(true);
    expect(policy.split_complex_concepts_into_steps).toBe(true);
    expect(policy.institutional_calendar_enforced).toBe(false);
  });
  it('audita referencias cruzadas y no inventa una correspondencia por similitud', () => {
    expect(auditReferenceLinks(library).unresolved).toEqual([]);
    expect(() => getPedagogicalReference(library, 'sub-matematica', { declaredCountry: 'MX' })).toThrow(/no inferir equivalencias/);
  });
});