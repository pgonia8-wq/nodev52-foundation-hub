/** Offline preparation command; deliberately has no database connection. */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, basename, resolve } from "node:path";
import { createHash } from "node:crypto";
import { parseCanonicalMap, prepareResearch } from "../backend/curriculum/research";

const input = process.argv[2];
if (!input) throw new Error("Uso: bun scripts/import_academic_research.ts <documento.md> [--check]");
const markdown = readFileSync(resolve(input), "utf8");
const baseline = parseCanonicalMap(readFileSync("docs/foundation/08_MAPA_UNIVERSITARIO_PROFESORES_IA.md", "utf8"));
const prepared = prepareResearch(markdown, baseline);
const bundle = {
  provenance: {
    source_file: basename(input),
    source_sha256: createHash("sha256").update(markdown).digest("hex"),
    source_document_version: prepared.document_version,
    canonical_map: "docs/foundation/08_MAPA_UNIVERSITARIO_PROFESORES_IA.md",
    canonical_map_sha256: createHash("sha256")
      .update(readFileSync("docs/foundation/08_MAPA_UNIVERSITARIO_PROFESORES_IA.md")).digest("hex"),
  },
  ...prepared,
};
const contents = `${JSON.stringify(bundle, null, 2)}\n`;
const output = "backend/curriculum/research/nodev52-academic-v1.json";
let result = "checked";
if (!process.argv.includes("--check")) {
  if (existsSync(output)) {
    if (readFileSync(output, "utf8") !== contents) {
      throw new Error("El borrador existente difiere: conservar versión e inspeccionar cambios; no sobrescribir automáticamente.");
    }
    result = "unchanged";
  } else {
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, contents, { flag: "wx" });
    result = "prepared";
  }
}
console.log(JSON.stringify({ result, source_sha256: bundle.provenance.source_sha256, ...prepared.summary }));