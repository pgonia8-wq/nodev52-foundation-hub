import { it, expect, vi, afterEach } from "vitest";
import { digest, nonce, ticket, verify } from "../lib/evaluation/local-protocol.server";
afterEach(() => vi.unstubAllEnvs());
it("requires explicit signing key and never stores a grade inside an ACK", () => {
  vi.stubEnv("ASSESSMENT_RECEIPT_KEY", "");
  expect(() => ticket("x", null, "grade")).toThrow();
  vi.stubEnv("ASSESSMENT_RECEIPT_KEY", "ab".repeat(32));
  const t = ticket("x", null, "grade");
  expect(Object.keys(t).sort()).toEqual(["hash", "id", "parent", "proof"]);
  verify(t);
  verify(t);
});
it("binds assessment, parent and salted content; rejects substitution", () => {
  vi.stubEnv("ASSESSMENT_RECEIPT_KEY", "ce".repeat(32));
  const t = ticket("x", null, nonce() + "result");
  for (const delta of [
    { id: "y" },
    { parent: digest("old") },
    { hash: digest("fake") },
    { proof: "00".repeat(32) },
  ])
    expect(() => verify({ ...t, ...delta })).toThrow();
  expect(ticket("x", null, nonce() + "result").hash).not.toBe(t.hash);
});
