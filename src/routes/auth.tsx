import { accessCopy } from "@/lib/access-copy";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { protoHead } from "@/components/proto/AppShell";
import { oauthReturnPath } from '@/lib/oauth-return-path';
import { useAuth } from '@/hooks/useAuth';

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { next?: string | undefined; oauth_return?: boolean } => ({ next: s['next'] === undefined ? '/cuenta' : oauthReturnPath(s['next']), oauth_return: s['oauth_return'] === '1' || s['oauth_return'] === true }),
  headers: () => ({ Vary: "Accept-Language" }),
  head: ({ match }) => protoHead(accessCopy(match.context.accessLang)("Entrar"), accessCopy(match.context.accessLang)("Inicia sesión o crea tu cuenta en NODEV52.")),
  component: AuthPage,
});

const GoogleG = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function AuthPage() {
  const { accessLang } = Route.useRouteContext();
  const t = accessCopy(accessLang);
  const { next, oauth_return } = Route.useSearch();
  const { session } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const dest = next ?? '/cuenta';
  useEffect(() => { if (oauth_return && session) void navigate({ to: dest, replace: true }); }, [oauth_return, session, dest, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: dest });
      } else if (mode === "up") {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: new URL(dest, window.location.origin).href } });
        if (error) throw error;
        toast.success(t("Revisa tu correo para confirmar la cuenta."));
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        toast.success(t("Te enviamos un enlace para recuperar tu cuenta."));
      }
    } catch (err) {
      toast.error(accessLang === "es" && err instanceof Error ? err.message : t("No se pudo completar"));
    } finally { setBusy(false); }
  }

  async function google() {
    const callback = new URL('/auth', window.location.origin);
    callback.searchParams.set('next', dest);
    callback.searchParams.set('oauth_return', '1');
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: callback.href });
    if (r.error) { toast.error(t("No se pudo entrar con Google")); return; }
    if (r.redirected) return;
    navigate({ to: dest });
  }

  const title = mode === "in" ? t("Entrar") : mode === "up" ? t("Crear cuenta") : t("Recuperar cuenta");
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-md px-5 py-10">
        <p className="font-display text-xl font-bold">NODE<span className="text-signal">V52</span></p>
        <h1 className="mt-8 text-3xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Si el estudiante es menor de 18 años, la cuenta la crea su padre, madre o tutor.")}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-3 rounded-3xl bg-card p-5 shadow-soft">
          <label className="block text-sm font-medium">{t("Correo")}
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-2xl border bg-background px-4 py-3 outline-none focus:border-primary" />
          </label>
          {mode !== "forgot" && (
            <label className="block text-sm font-medium">{t("Contraseña")}
              <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-2xl border bg-background px-4 py-3 outline-none focus:border-primary" />
            </label>
          )}
          <button disabled={busy} className="w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60">
            {mode === "in" ? t("Entrar") : mode === "up" ? t("Crear cuenta") : t("Enviar enlace")}
          </button>
          {mode !== "forgot" && (
            <button type="button" onClick={google} className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#747775] bg-[#FFFFFF] py-3 text-sm font-medium text-[#1F1F1F]">
              <GoogleG /> {t("Continuar con Google")}
            </button>
          )}
        </form>
        <div className="mt-4 flex flex-col items-center gap-2 text-sm">
          {mode !== "in" && <button className="text-primary" onClick={() => setMode("in")}>{t("Ya tengo cuenta")}</button>}
          {mode !== "up" && <button className="text-primary" onClick={() => setMode("up")}>{t("Crear cuenta nueva")}</button>}
          {mode === "in" && <button className="text-muted-foreground" onClick={() => setMode("forgot")}>{t("Olvidé mi contraseña")}</button>}
        </div>
      </div>
    </div>
  );
}
