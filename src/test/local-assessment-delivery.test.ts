import {exportAssessments,restoreAssessments} from "../lib/clients/assessment-backup";
// Exercise the client save/ack ordering with in-memory transport & durable storage doubles.
import { it, expect, vi } from "vitest";
const f = vi.hoisted(() => ({
  storage: new Map<string, unknown>(),
  ack: vi.fn(),
  grade: vi.fn(),
  head: vi.fn(),
  fail: false,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: "test" } } } }) },
    from: () => {
      const q = {
        select: () => q,
        eq: () => q,
        not: () => q,
        order: () => q,
        limit: () => q,
        maybeSingle: f.head,
      };
      return q;
    },
  },
}));
vi.mock("../lib/clients/vault", async (load) => ({
  ...(await load<typeof import("../lib/clients/vault")>()),
  snapshotAssessments: async (p:string)=>Object.fromEntries([...f.storage].filter(([k])=>k.startsWith(p))),
  mergeAssessments: async (rows:Record<string,unknown>)=>{for(const [k,v] of Object.entries(rows))f.storage.set(k,v);},
  readEnvelope: async (k: string) => f.storage.get(k),
  writeEnvelope: async (k: string, v: unknown) => {
    if (f.fail) {
      f.fail = false;
      throw Error("disk full");
    }
    f.storage.set(k, v);
  },
}));
vi.mock("../lib/evaluation/evaluation.functions", () => ({
  submitAssessmentFn: f.grade,
  ackFn: f.ack,
}));
import { deliver, localReport } from "../lib/evaluation/local-client";
import { webcrypto } from "node:crypto";
it("requires durable encryption before ACK; resumes draft & saved packet after failures", async () => {
  vi.stubGlobal("crypto", webcrypto);
  Object.defineProperty(navigator, "locks", {
    configurable: true,
    value: { request: async (_k: string, fn: () => unknown) => fn() },
  });
  const input = { assessmentId: "a", answers: ["test-answer"], adultAided: [false] };
  const grade = { grade: 8.2 };
  const packet = { body: JSON.stringify({ result: grade }), ticket: { id: "a" } };
  f.grade.mockResolvedValue(packet);
  f.head.mockResolvedValue({ data: null });
  const send = () => deliver(input, "s", "math", "test-secret-12345");
  f.fail = true;
  await expect(send()).rejects.toThrow("disk full");
  expect(f.grade).not.toHaveBeenCalled();
  f.grade.mockRejectedValueOnce(Error("offline"));
  await expect(send()).rejects.toThrow("offline");
  expect(f.ack).not.toHaveBeenCalled();
  f.ack.mockRejectedValueOnce(Error("lost reply"));
  await expect(send()).rejects.toThrow("lost reply");
  expect(JSON.stringify([...f.storage.values()])).not.toMatch(/test-answer|8\.2/);
  f.storage.set("assessment:v2:test:sibling:b",f.storage.get("assessment:v2:test:s:a"));
  const backup=await exportAssessments("test:s","copy-password-123");
  f.storage.clear();
  await expect(restoreAssessments("test:sibling","copy-password-123",backup)).rejects.toThrow();
  await expect(restoreAssessments("test:s","incorrect-password",backup)).rejects.toThrow();
  expect(f.storage.size).toBe(0);
  expect(await restoreAssessments("test:s","copy-password-123",backup)).toBe(1);
  expect([...f.storage.keys()]).toEqual(["assessment:v2:test:s:a"]);
  expect(await send()).toEqual(grade);
  expect(f.grade).toHaveBeenCalledTimes(2);
  expect(f.ack.mock.calls[0]).toEqual(f.ack.mock.calls[1]);
  expect(await localReport("a", "s", "test-secret-12345")).toEqual(grade);
  await expect(localReport("a", "s", "wrong-secret-12345")).rejects.toThrow();
  await expect(localReport("a", "sibling", "test-secret-12345")).rejects.toThrow("Restaura");
  f.storage.set("assessment:v2:test:sibling:a", f.storage.get("assessment:v2:test:s:a"));
  await expect(localReport("a", "sibling", "test-secret-12345")).rejects.toThrow("expediente_incorrecto");
  f.storage.set("assessment:v1:test:legacy", f.storage.get("assessment:v2:test:s:a"));
  await expect(localReport("legacy", "s", "test-secret-12345")).rejects.toThrow("requiere_vinculacion");
  vi.unstubAllGlobals();
});
