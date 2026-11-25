import { z } from 'zod';

/**
 * Catálogo académico abierto de NODEV52.
 * Base: las 163 materias de la biblioteca aprobada por el propietario.
 * No existe límite superior: se pueden añadir materias nuevas en cualquier momento,
 * siempre con código único y nivel válido. Nunca se fija un total cerrado.
 */
export const LEVELS = ['PRI', 'SEC', 'UNI', 'ESP'] as const;
export type Level = (typeof LEVELS)[number];

export const subjectSchema = z.object({
  code: z.string().regex(/^(PRI|SEC|UNI|ESP)-[A-Z0-9]+-[A-Z0-9]+$/),
  name: z.string().min(1),
  level: z.enum(LEVELS),
  origin: z.enum(['base', 'added']),
});
export type CatalogSubject = z.infer<typeof subjectSchema>;

export interface Catalog { readonly subjects: readonly CatalogSubject[] }

type Row = { fields: Record<string, string | null | undefined> };

export function buildBaseCatalog(rows: readonly Row[]): Catalog {
  return addSubjects({ subjects: [] }, rows.map(r => ({
    code: String(r.fields['Codigo_Materia'] ?? ''),
    name: String(r.fields['Nombre_Internacional'] ?? ''),
    level: String(r.fields['Nivel_Educativo'] ?? '') as Level,
  })), 'base');
}

/** Añade materias sin modificar las existentes. Rechaza códigos duplicados o nivel inconsistente. */
export function addSubjects(catalog: Catalog,
  additions: readonly { code: string; name: string; level: Level }[],
  origin: 'base' | 'added' = 'added'): Catalog {
  const seen = new Set(catalog.subjects.map(s => s.code));
  const next = [...catalog.subjects];
  for (const a of additions) {
    const subject = subjectSchema.parse({ ...a, origin });
    if (!subject.code.startsWith(subject.level + '-')) throw new Error(`Nivel inconsistente: ${subject.code}`);
    if (seen.has(subject.code)) throw new Error(`Código duplicado: ${subject.code}`);
    seen.add(subject.code);
    next.push(subject);
  }
  return { subjects: next };
}

export function countByLevel(catalog: Catalog): Record<Level, number> {
  const out = { PRI: 0, SEC: 0, UNI: 0, ESP: 0 };
  for (const s of catalog.subjects) out[s.level]++;
  return out;
}
