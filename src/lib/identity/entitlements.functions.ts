import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// El servidor es la autoridad de derechos (RMDR-080): nunca se confía en estado local.
export const getMyEntitlements = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("entitlements")
      .select("id, student_id, plan, subjects, program, valid_until, payment_status");
    if (error) throw new Error(error.message);
    const now = Date.now();
    return (data ?? []).map((e) => ({
      ...e,
      active: (e.payment_status === "active" || e.payment_status === "trial") && new Date(e.valid_until).getTime() > now,
    }));
  });
