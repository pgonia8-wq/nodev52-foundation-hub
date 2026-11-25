import { supabase } from "@/integrations/supabase/client";
import { readAll } from "./read-all";
import type { Database } from "@/integrations/supabase/types";

export type AcademicSubject = Database["public"]["Tables"]["subjects"]["Row"];
export type AcademicSource = Database["public"]["Tables"]["content_sources"]["Row"];

export async function readEditorialCatalog() {
  const { data: roles, error } = await supabase.from("user_roles").select("role");
  if (error) throw error;
  if (!roles?.some((r) => r.role === "owner" || r.role === "employee")) throw new Error("Acceso reservado al personal autorizado.");
  const [subjects, sources] = await Promise.all([
    readAll((a, b) => supabase.from("subjects").select("*").order("stable_key").order("version", { ascending: false }).range(a, b)),
    readAll((a, b) => supabase.from("content_sources").select("*").order("title").range(a, b)),
  ]);
  return { subjects, sources };
}

export async function readEditorialDetail(s: AcademicSubject) {
  const versions = await supabase.from("subjects").select("id").eq("stable_key", s.stable_key);
  if (versions.error) throw versions.error;
  const [history, competencies, references, aliases, changes] = await Promise.all([
    supabase.from("editorial_events").select("*").in("entity_id", versions.data.map((x) => x.id)).order("created_at", { ascending: false }),
    supabase.from("competencies").select("id,description").eq("subject_id", s.id),
    supabase.from("subject_source_references").select("source_id,country").eq("subject_id", s.id),
    supabase.from("subject_aliases").select("*").eq("subject_stable_key", s.stable_key),
    supabase.from("audit_events").select("action,reason,created_at,actor_id").in("resource", [s.id, s.stable_key]).order("created_at", { ascending: false }).limit(50),
  ]);
  for (const r of [history, competencies, references, aliases, changes]) if (r.error) throw r.error;
  return { history: history.data ?? [], competencies: competencies.data ?? [], references: references.data ?? [], aliases: aliases.data ?? [], changes: changes.data ?? [] };
}

export async function academicRpc<K extends keyof Database["public"]["Functions"]>(name: K, args: Database["public"]["Functions"][K]["Args"]) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}