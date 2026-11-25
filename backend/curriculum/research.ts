/** Portable preparation only: no database writes, authorization or publication. */
export type RecordData = Record<string, unknown>;
export type CanonicalMap = {
  subjects: { subject_id: string; canonical_name: string }[];
  assignments: RecordData[];
};
export const COUNTRIES = ["AR", "CL", "BR", "CO", "SV", "MX"] as const;
const CAREERS: Record<string, string> = {
  "01": "car-administracion", "02": "car-derecho", "03": "car-psicologia",
  "04": "car-medicina", "05": "car-enfermeria", "06": "car-sistemas",
  "07": "car-contabilidad", "08": "car-industrial", "09": "car-educacion",
  "10": "car-marketing",
};
const SPECIALTIES: Record<string, string> = {
  "IA y Ciencia de Datos": "esp-ia-datos", Ciberseguridad: "esp-ciberseguridad",
  "Finanzas y Fintech": "esp-fintech", "Salud Pública y Gestión Sanitaria": "esp-salud-publica",
  "Proyectos, Operaciones y Logística": "esp-proyectos",
};

function fail(message: string): never { throw new Error(`Investigación curricular: ${message}`); }
function object(value: unknown, label: string): RecordData {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(`${label}: objeto requerido`);
  return value as RecordData;
}
function string(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) fail(`${label}: texto requerido`);
  return value;
}
function records(value: unknown, label: string): RecordData[] {
  if (!Array.isArray(value)) fail(`${label}: lista requerida`);
  return value.map((item: unknown) => object(item, label));
}
function unique(values: string[], label: string) {
  if (new Set(values).size !== values.length) fail(`${label}: identificador duplicado`);
}
function slug(value: string) {
  return `sub-${value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x00-\x7F]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}
function part(markdown: string, start: string, end: string) {
  const begin = markdown.indexOf(start);
  const finish = markdown.indexOf(end, begin + start.length);
  if (begin < 0 || finish < 0) fail(`sección ausente: ${start}`);
  return markdown.slice(begin + start.length, finish);
}

/** Matches the existing approved-map importer, including separate I/II subjects. */
export function parseCanonicalMap(markdown: string): CanonicalMap {
  const careers = part(markdown, "# 4. Mapa de materias por carrera", "# 5.");
  const specialties = part(markdown, "# 5. Cinco especializaciones transversales", "# 6.");
  const names = new Map<string, string>();
  const assignments: RecordData[] = [];
  const append = (program: string, stage: string, body: string, position: number) => {
    let next = position;
    for (const item of body.replace(/\s+/g, " ").split(";")) {
      const name = item.trim().replace(/\.$/, "");
      if (!name) continue;
      const id = slug(name);
      const existing = names.get(id);
      if (existing && existing !== name) fail(`colisión canónica: ${id}`);
      names.set(id, name);
      assignments.push({ program_id: program, subject_id: id, stage, position: ++next });
    }
    return next;
  };
  for (const block of careers.split(/\n## /).slice(1)) {
    const program = CAREERS[block.slice(0, 2)];
    if (!program) fail("carrera desconocida en mapa aprobado");
    let position = 0;
    for (const stage of block.split(/\n### /).slice(1)) {
      const newline = stage.indexOf("\n");
      if (newline < 0) fail("etapa sin contenido");
      position = append(program, stage.slice(0, newline).trim(), stage.slice(newline + 1), position);
    }
  }
  for (const block of specialties.split(/\n## /).slice(1)) {
    const newline = block.indexOf("\n");
    const program = SPECIALTIES[block.slice(0, newline).trim()];
    if (!program) fail("especialización desconocida en mapa aprobado");
    append(program, "Ruta", block.slice(newline + 1), 0);
  }
  return { subjects: [...names].map(([subject_id, canonical_name]) => ({ subject_id, canonical_name })), assignments };
}

function section(markdown: string, matches: (heading: string) => boolean) {
  const headings = [...markdown.matchAll(/^(#{1,6}) ([^\n]+)$/gm)];
  const heading = headings.find((item) => matches(item[2] ?? ""));
  if (!heading || heading.index === undefined) fail("referencia nacional/internacional ausente");
  const start = heading.index;
  const depth = (heading[1] ?? "").length;
  const next = headings.find((item) => item.index !== undefined && item.index > start
    && (item[1] ?? "").length <= depth);
  return markdown.slice(start, next?.index ?? markdown.length).trim();
}
function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
function parseValue(body: string): unknown {
  const trimmed = body.trim();
  if (!trimmed.startsWith("```json")) return trimmed;
  const match = /^```json\s*\n([\s\S]*?)\n```\s*$/.exec(trimmed);
  if (!match?.[1]) fail("campo con JSON mal delimitado");
  return JSON.parse(match[1]) as unknown;
}
function assignmentKey(row: RecordData) {
  return JSON.stringify([row["program_id"], row["subject_id"], row["stage"], row["position"]]);
}

export function prepareResearch(markdown: string, baseline: CanonicalMap) {
  const blocks = [...markdown.matchAll(/```json\s*\n([\s\S]*?)\n```/g)].map((m) => {
    if (!m[1]) fail("bloque JSON vacío");
    return JSON.parse(m[1]) as unknown;
  });
  const candidates = blocks.filter((v) => v && !Array.isArray(v) && typeof v === "object"
    && "assignments" in v && "subjects" in v);
  if (candidates.length !== 1) fail("se requiere un solo catálogo estructurado");
  const catalog = object(candidates[0], "catálogo");
  const catalogSubjects = records(catalog["subjects"], "materias");
  const programs = records(catalog["programs"], "programas");
  const assignments = records(catalog["assignments"], "asignaciones");
  unique(catalogSubjects.map((s) => string(s["subject_id"], "subject_id")), "materias");
  unique(programs.map((p) => string(p["program_id"], "program_id")), "programas");
  unique(assignments.map(assignmentKey), "asignaciones");
  const names = new Map(baseline.subjects.map((s) => [s.subject_id, s.canonical_name]));
  if (names.size !== catalogSubjects.length) fail("cantidad de materias altera el mapa aprobado");
  for (const subject of catalogSubjects) {
    const id = string(subject["subject_id"], "materia");
    if (names.get(id) !== subject["canonical_name"]) fail(`identidad canónica alterada: ${id}`);
    if (subject["publication_authorized"] !== false) fail(`publicación no autorizada: ${id}`);
  }
  const expected = baseline.assignments.map(assignmentKey).sort();
  if (JSON.stringify(expected) !== JSON.stringify(assignments.map(assignmentKey).sort())) {
    fail("las asignaciones no coinciden con el mapa aprobado");
  }
  const actualPrograms = new Set(programs.map((p) => string(p["program_id"], "programa")));
  const expectedPrograms = new Set(baseline.assignments.map((a) => string(a["program_id"], "programa canónico")));
  if (actualPrograms.size !== expectedPrograms.size || [...actualPrograms].some((id) => !expectedPrograms.has(id))) {
    fail("programas no coinciden con mapa aprobado");
  }
  const equivalents = catalog["official_equivalences"];
  if (!Array.isArray(equivalents) || equivalents.length) fail("equivalencias oficiales no respaldadas");
  const fieldNames = catalog["academic_sheet_fields"];
  if (!Array.isArray(fieldNames) || fieldNames.length !== 28 || fieldNames.some((x: unknown) => typeof x !== "string")) {
    fail("se requieren las 28 claves de ficha");
  }
  const keys = fieldNames as string[];
  unique(keys, "campos de ficha");
  const sheetBlocks = [...markdown.matchAll(/^### FICHA ([^\s]+) — ([^\n]+)\n([\s\S]*?)(?=^### FICHA |^## Registro integral de materias)/gm)];
  if (!sheetBlocks.length) fail("no se encontraron fichas individuales");
  const sheets = sheetBlocks.map((block) => {
    const id = string(block[1], "ficha");
    if (names.get(id) !== block[2]) fail(`nombre de ficha alterado: ${id}`);
    // The body boundary is the next numbered field, not each line ending.
    const headings = [...(block[3] ?? "").matchAll(/^\*\*(\d+)\. [^\n]+:\*\*/gm)];
    if (headings.length !== 28) fail(`ficha incompleta: ${id}`);
    const fields: RecordData = {};
    headings.forEach((heading, index) => {
      if (Number(heading[1]) !== index + 1 || heading.index === undefined) fail(`numeración inválida: ${id}`);
      const key = keys[index];
      if (!key) fail("clave de ficha ausente");
      const start = heading.index + heading[0].length;
      const end = headings[index + 1]?.index ?? (block[3] ?? "").length;
      fields[key] = parseValue((block[3] ?? "").slice(start, end));
    });
    if (fields["codigo_referencia"] !== id || fields["nombre_internacional"] !== names.get(id)) fail(`identidad de ficha inconsistente: ${id}`);
    const sheetAssignments = records(fields["programas_y_etapas"], "asignaciones de ficha");
    if (JSON.stringify(sheetAssignments.map(assignmentKey).sort()) !== JSON.stringify(
      assignments.filter((a) => a["subject_id"] === id).map(assignmentKey).sort())) {
      fail(`asignaciones de ficha alteradas: ${id}`);
    }
    if (object(fields["estado_verificacion"], "verificación")["ready_for_publication"] !== false) fail(`ficha no permanece en borrador: ${id}`);
    return { subject_id: id, status: "draft" as const, fields };
  });
  unique(sheets.map((s) => s.subject_id), "fichas");
  const sheetMap = new Map(sheets.map((s) => [s.subject_id, s]));
  for (const subject of catalogSubjects) {
    const id = string(subject["subject_id"], "materia");
    if ((subject["academic_sheet"] ?? null) !== (sheetMap.has(id) ? id : null)) fail(`referencia de ficha inconsistente: ${id}`);
  }
  const contractBlock = blocks.find((b) => Array.isArray(b) && b.length && b[0] && typeof b[0] === "object" && "contract_id" in b[0]);
  const sourceBlock = blocks.find((b) => Array.isArray(b) && b.length && b[0] && typeof b[0] === "object" && "consultation" in b[0]);
  const contracts = records(contractBlock, "contratos");
  const sources = records(sourceBlock, "fuentes");
  unique(contracts.map((c) => string(c["contract_id"], "contrato")), "contratos");
  unique(sources.map((s) => string(s["id"], "fuente")), "fuentes");
  const sourceMap = new Map(sources.map((s) => [string(s["id"], "fuente"), s["url"]]));
  const contractedSheets = new Set<string>();
  for (const contract of contracts) {
    const id = string(contract["academic_sheet_ref"], "referencia de contrato");
    const sheet = sheetMap.get(id);
    if (!sheet) fail(`contrato sin ficha: ${id}`);
    contractedSheets.add(id);
    if (contract["status"] !== "BORRADOR_INCOMPLETO_PARA_PUBLICACION") fail(`estado contractual inesperado: ${id}`);
    const fields = object(contract["fields"], "campos contractuales");
    if (Object.keys(fields).length !== 25 || fields["SUBJECT_ID"] !== id || fields["NOMBRE_CANÓNICO"] !== names.get(id)) fail(`contrato inconsistente: ${id}`);
    for (const value of Object.values(fields)) {
      if (value && typeof value === "object" && !Array.isArray(value) && "sheet_ref" in value) {
        const ref = object(value, "referencia");
        const target = sheetMap.get(string(ref["sheet_ref"], "ficha destino"));
        const field = string(ref["field_ref"], "campo destino");
        if (!target || target.subject_id !== id || !(field in target.fields)) fail(`referencia contractual rota: ${id}`);
      }
    }
  }
  if (contractedSheets.size !== sheets.length || contracts.length !== sheets.length) fail("contratos y fichas no coinciden");
  let units = 0;
  let results = 0;
  for (const sheet of sheets) {
    const list = records(sheet.fields["unidades_tematicas"], "unidades");
    const content = records(sheet.fields["contenido_unidades"], "contenidos");
    const resultList = records(sheet.fields["resultados_medibles"], "resultados");
    const unitIds = list.map((u) => string(u["unit_id"], "unidad"));
    const resultIds = resultList.map((r) => string(r["id"], "resultado"));
    unique(unitIds, "unidades"); unique(resultIds, "resultados");
    if (JSON.stringify([...unitIds].sort()) !== JSON.stringify(content.map((u) => string(u["unit_id"], "contenido")).sort())) fail(`contenido sin unidad: ${sheet.subject_id}`);
    for (const id of [...unitIds, ...resultIds]) if (!id.startsWith(`${sheet.subject_id}:`)) fail("referencia cruza materias");
    for (const source of records(sheet.fields["fuentes_curriculares"], "fuentes de ficha")) {
      const id = string(source["source_id"], "fuente");
      if (!sourceMap.has(id) || sourceMap.get(id) !== source["url"]) fail(`fuente no registrada: ${sheet.subject_id}`);
    }
    units += list.length; results += resultList.length;
  }
  const primary = part(markdown, "# PARTE II — Primaria", "# PARTE III — Secundaria");
  const secondary = part(markdown, "# PARTE III — Secundaria", "# PARTE IV — Universidad");
  const countryNames = ["Argentina", "Chile", "Brasil", "Colombia", "El Salvador", "México"];
  const nationalReferences = COUNTRIES.map((country, index) => {
    const name = countryNames[index];
    if (!name) fail("país sin denominación");
    const target = normalize(name);
    return {
      country, locale: country === "BR" ? "pt-BR" : "es", status: "draft" as const,
      coverage: "partial" as const, is_official_complete_package: false,
      primary_markdown: section(primary, (h) => /^\d+\. pa(quete|cote) nacional:/.test(normalize(h)) && normalize(h).endsWith(target)),
      secondary_markdown: section(secondary, (h) => /^\d+\. /.test(h) && normalize(h).endsWith(target)),
    };
  });
  const outlines = catalogSubjects.flatMap((s) => records(s["specialization_outlines"], "esquemas")
    .map((outline) => ({ subject_id: s["subject_id"], ...outline })));
  return {
    schema_version: "research-staging/v1", status: "draft" as const,
    live_catalog_modified: false, publication_authorized: false,
    document_version: string(catalog["document_version"], "versión"),
    consultation_date: string(catalog["consultation_date"], "fecha de consulta"),
    catalog_reference: { programs, subjects: catalogSubjects, assignments },
    academic_sheets: sheets, contract_drafts: contracts, source_references: sources,
    national_references: nationalReferences,
    international_reference: {
      status: "draft", coverage: "partial", creates_school_subjects: false,
      primary_markdown: section(primary, (h) => normalize(h).includes("curriculo internacional de referencia")),
      secondary_markdown: section(secondary, (h) => normalize(h).includes("nucleo internacional nodev52")),
    },
    specialty_outlines: outlines,
    institutional_dependencies_markdown: section(markdown, (h) => h.includes("Relaciones reales de prerrequisito extraídas")),
    master_contract_markdown: section(markdown, (h) => h.includes("Contrato maestro operativo — CM-ACA-1")),
    pending_markdown: section(markdown, (h) => h.includes("Vacíos documentales que permanecen abiertos")),
    blocked_mappings: ["publication", "official_aliases", "mandatory_prerequisites", "numeric_grading", "scope_warning_changes", "school_subject_creation"],
    summary: {
      programs: programs.length, subjects: catalogSubjects.length, assignments: assignments.length,
      developed_sheets: sheets.length, pending_sheets: catalogSubjects.length - sheets.length,
      units, measurable_results: results, contract_drafts: contracts.length,
      source_references: sources.length, national_references: nationalReferences.length,
      specialty_assignments: outlines.length, published: 0,
    },
  };
}