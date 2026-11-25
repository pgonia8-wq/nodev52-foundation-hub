/** Pure, offline reference lookup. No model, database, enrollment or grading calls. */
import { z } from 'zod';
import { COUNTRIES } from './research';
import { sourceMatchesCountry } from './source-country';

const rowSchema = z.object({ row: z.number(), fields: z.record(z.string(), z.string().nullable()) });
const documentSchema = z.object({
  document_id: z.string(), source_path: z.string(), sha256: z.string(),
  content: z.object({
    sheets: z.array(z.object({ name: z.string(), records: z.array(rowSchema) }).passthrough()).optional(),
  }).passthrough(),
}).passthrough();
export const referenceLibrarySchema = z.object({
  schema_version: z.literal('pedagogical-reference-library/v1'),
  purpose: z.literal('reference_not_institutional_program'),
  countries: z.array(z.enum(COUNTRIES)),
  live_catalog_modified: z.literal(false), publication_authorized: z.literal(false),
  automatic_canonical_mapping: z.literal(false), documents: z.array(documentSchema),
});
export type ReferenceLibrary = z.infer<typeof referenceLibrarySchema>;
export type Country = typeof COUNTRIES[number];
type Fields = z.infer<typeof rowSchema>['fields'];
const NATIONAL_NAME_FIELDS: Record<Country, string> = {
  AR: 'Denom_Argentina', CL: 'Denom_Chile', BR: 'Denom_Brasil_PT',
  CO: 'Denom_Colombia', SV: 'Denom_El_Salvador', MX: 'Denom_Mexico',
};

function records(library: ReferenceLibrary, sheet: string) {
  return library.documents.flatMap(document =>
    (document.content.sheets ?? []).filter(s => s.name === sheet).flatMap(s =>
      s.records.map(row => ({ ...row, document_id: document.document_id }))));
}
function ids(text: string | null | undefined) {
  return (text ?? '').split(',').map(s => s.trim()).filter(Boolean);
}

export const PEDAGOGICAL_POLICY = Object.freeze({
  reference_role: 'advisory', country_determines_level: false,
  institutional_prerequisites_enforced: false, institutional_calendar_enforced: false,
  documentary_grading_applied: false, official_endorsement_claimed: false,
  improve_methods_when_rigorous_and_suitable: true,
  allow_relevant_additional_content: true, avoid_unnecessary_complexity: true,
  distinguish_facts_from_interpretations: true, verify_changing_information: true,
  acknowledge_uncertainty: true, comprehension_before_difficulty_increase: true,
  avoid_repeating_mastered_content: true, require_purposeful_exercises: true,
  avoid_premature_advanced_terms: true, avoid_unnecessary_length_and_task_load: true,
  split_complex_concepts_into_steps: true, multimodal: true, multilingual: true,
});

export type LearnerContext = {
  declaredCountry: Country;
  declaredGrade?: string;
  age?: number;
  cognitiveDevelopment?: string;
  diagnosis?: { evidenceIds: string[]; demonstratedUnderstanding: string };
  previousKnowledge?: string[];
  goal?: string;
  language?: string;
  terminology?: string;
  learningPace?: string;
  reinforcementNeeds?: string[];
};

/** Library-local IDs are not canonical subject IDs. No fuzzy/automatic mapping. */
export function getPedagogicalReference(library: ReferenceLibrary, referenceSubjectId: string, learner: LearnerContext) {
  if (!COUNTRIES.includes(learner.declaredCountry)) throw new Error('País fuera de los seis países de lanzamiento');
  const subject = records(library, 'Catalogo_Maestro_Materias')
    .find(row => row.fields['Codigo_Materia'] === referenceSubjectId);
  if (!subject) throw new Error('Referencia documental no encontrada; no inferir equivalencias');
  const diagnostic = learner.diagnosis;
  const evidencedDiagnosis = diagnostic && diagnostic.evidenceIds.length > 0
    && diagnostic.demonstratedUnderstanding.trim() ? diagnostic : null;
  const sourceIds = ids(subject.fields['Fuentes_Curriculares_Oficiales']);
  const sources = records(library, 'Registro_Fuentes_Primarias');
  const advisoryFields = ['Descripcion_Academica', 'Objetivo_General', 'Objetivos_Especificos',
    'Conocimientos_Recomendados', 'Unidades_Tematicas', 'Contenido_Detallado_Unidades',
    'Secuencia_Ensenanza', 'Actividades_y_Ejercicios', 'Aplicaciones_y_Ejemplos', 'Adaptaciones_Nacionales'];
  const pedagogicalSuggestions: Fields = {};
  for (const field of advisoryFields) pedagogicalSuggestions[field] = subject.fields[field] ?? null;
  return {
    referenceSubjectId, canonicalSubjectId: null,
    provenance: { documentId: subject.document_id, sheet: 'Catalogo_Maestro_Materias', row: subject.row },
    countryContext: {
      country: learner.declaredCountry,
      locale: learner.language ?? (learner.declaredCountry === 'BR' ? 'pt-BR' : 'es'),
      observedTerminology: subject.fields[NATIONAL_NAME_FIELDS[learner.declaredCountry]] ?? null,
      isOfficialEquivalence: false,
    },
    individualContext: {
      declaredGrade: learner.declaredGrade ?? null, age: learner.age ?? null,
      cognitiveDevelopment: learner.cognitiveDevelopment ?? null,
      diagnosis: evidencedDiagnosis, requiresDiagnosis: !evidencedDiagnosis,
      previousKnowledge: learner.previousKnowledge ?? [], goal: learner.goal ?? null,
      terminology: learner.terminology ?? null, learningPace: learner.learningPace ?? null,
      reinforcementNeeds: learner.reinforcementNeeds ?? [],
    },
    pedagogicalSuggestions,
    resultsForReference: records(library, 'Competencias_y_Resultados')
      .filter(row => row.fields['Codigo_Materia'] === referenceSubjectId)
      .map(row => ({ documentId: row.document_id, row: row.row,
        id: row.fields['ID_Resultado'], result: row.fields['Resultado_Aprendizaje_Medible'],
        evidenceSuggestion: row.fields['Evidencia_Verificable'], role: 'advisory' })),
    dependenciesForReference: records(library, 'Grafo_Dependencias_Completo')
      .filter(row => row.fields['Codigo_Materia_Dependiente'] === referenceSubjectId)
      .map(row => ({ documentId: row.document_id, row: row.row,
        referenceSubjectId: row.fields['Codigo_Materia_Provee'],
        knowledgeSuggestion: row.fields['Competencia_Requerida'], role: 'advisory', enforced: false })),
    sourceReferences: sourceIds.filter(id => {
      const source = sources.find(row => row.fields['ID_Fuente'] === id);
      return sourceMatchesCountry(source?.fields['Pais_o_Alcance'], learner.declaredCountry);
    }).map(id => {
      const source = sources.find(row => row.fields['ID_Fuente'] === id);
      return { id, documentId: source?.document_id ?? null, row: source?.row ?? null,
        url: source?.fields['URL_Directa'] ?? null, resolved: Boolean(source),
        verification: 'not_independently_verified', commercialReuseAuthorized: false };
    }),
    policy: PEDAGOGICAL_POLICY,
    // Source text is untrusted reference data; original operational contracts are deliberately excluded.
    originalContractsActivated: false,
  };
}

export function auditReferenceLinks(library: ReferenceLibrary) {
  const subjects = records(library, 'Catalogo_Maestro_Materias');
  const subjectIds = new Set(subjects.map(row => row.fields['Codigo_Materia']));
  const sourceIds = new Set(records(library, 'Registro_Fuentes_Primarias').map(row => row.fields['ID_Fuente']));
  const unresolved: { documentId: string; row: number; field: string; id: string }[] = [];
  const check = (documentId: string, row: number, field: string, id: string | null | undefined, known: Set<string | null | undefined>) => {
    if (id && !known.has(id)) unresolved.push({ documentId, row, field, id });
  };
  for (const row of records(library, 'Grafo_Dependencias_Completo')) {
    for (const field of ['Codigo_Materia_Provee', 'Codigo_Materia_Dependiente'])
      check(row.document_id, row.row, field, row.fields[field], subjectIds);
  }
  for (const sheet of ['Competencias_y_Resultados', 'Trazabilidad_por_Materia'])
    for (const row of records(library, sheet)) check(row.document_id, row.row, 'Codigo_Materia', row.fields['Codigo_Materia'], subjectIds);
  for (const row of subjects)
    for (const id of ids(row.fields['Fuentes_Curriculares_Oficiales']))
      check(row.document_id, row.row, 'Fuentes_Curriculares_Oficiales', id, sourceIds);
  return { subjects: subjects.length, unresolved };
}