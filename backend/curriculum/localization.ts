import labels from "./localization/catalog-labels-v1.json";

export type CatalogCountry = "AR" | "CL" | "BR" | "CO" | "SV" | "MX";
export interface SubjectAlias { subject_stable_key: string; country: string; locale: string; alias: string }
const translations = new Map(labels.map((row) => [row.key, row]));

/** Editorial display names, not national equivalences or source attribution. */
export function catalogName(key: string, original: string, country: string, aliases: readonly SubjectAlias[] = []): string {
  const locale = country === "BR" ? "pt-BR" : "es";
  const override = aliases.find((a) => a.subject_stable_key === key && a.country === country && a.locale === locale);
  if (override) return override.alias;
  if (country === "BR") return translations.get(key)?.pt ?? original;
  if (key.startsWith("PRI-MAT") || key.startsWith("SEC-MAT")) {
    return original.replace(/^Matemática/, country === "MX" || country === "CO" || country === "SV" ? "Matemáticas" : "Matemática");
  }
  return original;
}

export function catalogLocale(country: string) { return country === "BR" ? "pt-BR" : "es"; }

export const catalogCopy = {
  es: { title: "Mis materias", primary: "Primaria", secondary: "Secundaria", university: "Universidad", year: "Tu año", other: "Otros años de tu nivel", search: "Buscar materias", find: "Buscar", clear: "Limpiar búsqueda", selected: "Mis seleccionadas", all: "Todas", select: "Seleccionar materia", remove: "Quitar materia", saved: "Materia seleccionada", removed: "Selección retirada", loading: "Cargando…", noMatch: "No se encontraron materias en tu nivel.", sources: "Fuentes de", declared: "declarado", count: "seleccionadas", error: "No se pudo guardar la selección." },
  "pt-BR": { title: "Minhas matérias", primary: "Educação primária", secondary: "Educação secundária", university: "Universidade", year: "Seu ano", other: "Outros anos do seu nível", search: "Buscar matérias", find: "Buscar", clear: "Limpar busca", selected: "Minhas selecionadas", all: "Todas", select: "Selecionar matéria", remove: "Remover matéria", saved: "Matéria selecionada", removed: "Seleção removida", loading: "Carregando…", noMatch: "Nenhuma matéria encontrada no seu nível.", sources: "Fontes de", declared: "declarado", count: "selecionadas", error: "Não foi possível salvar a seleção." },
} as const;