import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { addSubjects, buildBaseCatalog, countByLevel } from '../../backend/curriculum/catalog';

execFileSync('python3', ['scripts/prepare_reference_library.py']);
const lib = JSON.parse(readFileSync(join(tmpdir(), 'nodev52-reference-library/reference-library-v1.json'), 'utf8'));
const rows = lib.documents.flatMap((d: any) => (d.content.sheets ?? [])
  .filter((s: any) => s.name === 'Catalogo_Maestro_Materias').flatMap((s: any) => s.records));
const base = buildBaseCatalog(rows);

describe('Catálogo académico abierto', () => {
  it('parte de 163 materias: 30 primaria, 36 secundaria, 77 universidad, 20 especialización', () => {
    expect(base.subjects).toHaveLength(163);
    expect(countByLevel(base)).toEqual({ PRI: 30, SEC: 36, UNI: 77, ESP: 20 });
  });
  it('permite añadir materias nuevas sin límite y sin tocar las existentes', () => {
    const next = addSubjects(base, [{ code: 'UNI-ROB-101', name: 'Robótica', level: 'UNI' }]);
    expect(next.subjects).toHaveLength(164);
    expect(next.subjects.slice(0, 163)).toEqual(base.subjects);
    expect(base.subjects).toHaveLength(163);
  });
  it('rechaza un código ya existente', () => {
    expect(() => addSubjects(base, [{ code: 'PRI-MAT-01', name: 'Otra', level: 'PRI' }])).toThrow();
  });
  it('rechaza un código cuyo prefijo no coincide con su nivel', () => {
    expect(() => addSubjects(base, [{ code: 'SEC-ROB-01', name: 'X', level: 'UNI' }])).toThrow();
  });
});
