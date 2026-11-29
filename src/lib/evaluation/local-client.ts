import { deriveVaultKey, readEnvelope, writeEnvelope } from "../clients/vault";
import { supabase } from "@/integrations/supabase/client";
import { ackFn, submitAssessmentFn } from "./evaluation.functions";
import type { Ticket } from "./local-protocol.server";
import type { SubjectResult } from "../../../backend/evaluation/scoring";
const enc = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join(""));
const dec = (s: string) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
type Packet = { body: string; ticket: Ticket };
type Input = { assessmentId: string; answers: string[]; adultAided: boolean[] };
async function scope(id: string, student: string) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("inicia_sesion");
  if (![student, id].every((x) => typeof x === "string" && /^[A-Za-z0-9_-]+$/.test(x))) throw new Error("identificador_invalido");
  return `assessment:v2:${data.session.user.id}:${student}:${id}`;
}
async function open(id: string, student: string, p: string) {
  const name = await scope(id, student),
    env = await readEnvelope(name);
  const [, , account] = name.split(":");
  if (!env && await readEnvelope(`assessment:v1:${account}:${id}`)) throw new Error("evaluacion_anterior_requiere_vinculacion");
  const salt = env?.salt ?? enc(crypto.getRandomValues(new Uint8Array(16)));
  const key = await deriveVaultKey(p, dec(salt));
  const state = env
    ? (JSON.parse(
        new TextDecoder().decode(
          await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: dec(env.iv) },
            key,
            dec(env.ciphertext),
          ),
        ),
      ) as { binding?: string; draft?: Input; packet?: Packet })
    : {};
  if (env && state.binding !== name) throw new Error("expediente_incorrecto");
  return {
    state,
    save: async (value: typeof state) => {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const blob = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(JSON.stringify({ ...value, binding: name })),
      );
      await writeEnvelope(name, {
        version: 1,
        salt,
        iv: enc(iv),
        ciphertext: enc(new Uint8Array(blob)),
      });
    },
  };
}
export async function localReport(id: string, student: string, p: string) {
  const packet = (await open(id, student, p)).state.packet;
  if (!packet) throw new Error("Restaura la copia local para leer este informe.");
  return JSON.parse(packet.body).result as SubjectResult;
}
export async function deliver(input: Input, student: string, subject: string, p: string) {
  return navigator.locks.request(await scope(input.assessmentId, student), async () => {
    const vault = await open(input.assessmentId, student, p);
    let packet = vault.state.packet;
    if (!packet) {
      const draft = vault.state.draft ?? input;
      await vault.save({ draft });
      const { data, error } = await supabase
        .from("assessments")
        .select("id")
        .eq("student_id", student)
        .eq("subject_stable_key", subject)
        .not("lf_seq", "is", null)
        .order("lf_seq", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw new Error("historial_no_disponible");
      const previous = data ? (await open(data.id, student, p)).state.packet?.body : null;
      if (data && !previous) throw new Error("restaura_el_expediente");
      packet = await submitAssessmentFn({
        data: { ...draft, previous: previous ?? null, protocol: 1 },
      });
      await vault.save({ packet });
    }
    await ackFn({ data: packet.ticket });
    return JSON.parse(packet.body).result as SubjectResult;
  });
}
