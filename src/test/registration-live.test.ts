/** Opt-in integration tests; supply the session of an explicitly created disposable test user. */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Database } from "@/integrations/supabase/types";

const file = process.env["NODEV52_TEST_SESSION_FILE"];
describe.skipIf(!file)("registro incompleto y fuentes: cuenta de prueba real", () => {
  it("corrige el registro incompleto pero mantiene protegidos los menores y las cuentas terminadas", async () => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!file || !url || !key) throw new Error("Explicit test session and backend configuration required");
    const saved = JSON.parse(readFileSync(file, "utf8")) as { session: { access_token: string } };
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${saved.session.access_token}` } },
    });
    const { data: user, error: authError } = await client.auth.getUser(saved.session.access_token);
    expect(authError).toBeNull();
    if (!user.user?.email?.startsWith("agent-test+") || !user.user.email.endsWith("@example.com")) throw new Error("Only an explicitly created disposable test user is permitted");
    const uid = user.user.id;
    const before = await client.from("student_profiles").select("id");
    expect(before.error).toBeNull();
    expect(before.data).toEqual([]);

    const adult = await client.rpc("complete_onboarding", { _type: "adult", _name: "Prueba de registro", _country: "MX", _locale: "es" });
    expect(adult.error).toBeNull();
    const incomplete = await client.from("profiles").select("onboarded").eq("id", uid).single();
    expect(incomplete.data?.onboarded).toBe(false);
    const minor = await client.rpc("create_self_student", { _name: "Menor de prueba", _country: "MX", _locale: "es", _birth_date: "2014-01-01", _level: "primaria", _grade: "4" });
    expect(minor.error?.message).toContain("age out of range for adult");

    const guardian = await client.rpc("complete_onboarding", { _type: "guardian", _name: "Tutor de prueba", _country: "MX", _locale: "es" });
    expect(guardian.error).toBeNull();
    const roles = await client.from("user_roles").select("role").eq("user_id", uid);
    expect(roles.data?.map(row => row.role)).toEqual(["guardian"]);

    const student = await client.rpc("create_minor_student", { _name: "Estudiante de prueba", _country: "MX", _locale: "es", _birth_date: "2014-01-01", _level: "primaria", _grade: "4", _consent_version: "test-v1" });
    expect(student.error).toBeNull();
    expect(typeof student.data).toBe("string");
    const blocked = await client.rpc("complete_onboarding", { _type: "adult", _name: "Cambio bloqueado", _country: "MX", _locale: "es" });
    expect(blocked.error?.message).toContain("after student registration");
    const after = await client.from("profiles").select("account_type,onboarded").eq("id", uid).single();
    expect(after.data).toEqual({ account_type: "guardian", onboarded: true });
    const afterRoles = await client.from("user_roles").select("role").eq("user_id", uid);
    expect(afterRoles.data?.map(row => row.role)).toEqual(["guardian"]);
  });

  it("lee las seis referencias nacionales documentadas y no reemplaza México por Argentina", async () => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!file || !url || !key) throw new Error("Explicit test session required");
    const saved = JSON.parse(readFileSync(file, "utf8")) as { session: { access_token: string } };
    const client = createClient<Database>(url, key, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${saved.session.access_token}` } } });
    const subject = await client.from("subjects").select("id,source_id").eq("stable_key", "PRI-MAT-01").eq("status", "published").single();
    expect(subject.error).toBeNull();
    if (!subject.data) throw new Error("Published subject missing");
    expect(subject.data.source_id).toBeNull();
    const refs = await client.from("subject_source_references").select("country,content_sources(country,title)").eq("subject_id", subject.data.id);
    expect(refs.error).toBeNull();
    expect(refs.data?.filter(ref => ref.country).map(ref => ref.country).sort()).toEqual(["AR", "BR", "CL", "CO", "MX", "SV"]);
    expect(refs.data?.filter(ref => ref.country === "MX").map(ref => ref.content_sources?.country)).toEqual(["México"]);
  });
});