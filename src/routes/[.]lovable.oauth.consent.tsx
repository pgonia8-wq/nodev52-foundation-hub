import { createFileRoute, redirect } from '@tanstack/react-router';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { protoHead } from '@/components/proto/AppShell';

export const Route = createFileRoute('/.lovable/oauth/consent')({
  ssr: false,
  head: () => protoHead('Conectar un agente', 'Autoriza o rechaza el acceso de un agente a tu cuenta NODEV52.'),
  validateSearch: (s: Record<string, unknown>) => ({ authorization_id: typeof s['authorization_id'] === 'string' ? s['authorization_id'] : '' }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error('La solicitud de conexión no es válida: falta su identificador.');
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error('No se pudo comprobar tu cuenta. Vuelve a iniciar sesión.');
    if (!data.session) throw redirect({ to: '/auth', search: { next: location.pathname + location.searchStr + location.hash } });
  },
  loader: async ({ location }) => {
    const id = new URLSearchParams(location.searchStr).get('authorization_id');
    if (!id) throw new Error('La solicitud de conexión no es válida.');
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
    if (error || !data) throw new Error('La solicitud ha caducado o no está disponible. Inicia la conexión de nuevo desde tu agente.');
    if ('redirect_url' in data) throw redirect({ href: data.redirect_url });
    const session = await supabase.auth.getSession();
    return { details: data, email: session.data.session?.user.email ?? '' };
  },
  errorComponent: ({ error }) => <main className="mx-auto max-w-lg px-5 py-12"><h1 className="text-2xl font-semibold">No se pudo conectar el agente</h1><p role="alert" className="mt-4 text-muted-foreground">{error instanceof Error ? error.message : 'La solicitud no está disponible.'}</p><Button className="mt-6" onClick={() => window.location.reload()}>Reintentar</Button></main>,
  component: Consent,
});

function Consent() {
  const { details, email } = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function decide(approve: boolean) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const result = approve
        ? await supabase.auth.oauth.approveAuthorization(authorization_id, { skipBrowserRedirect: true })
        : await supabase.auth.oauth.denyAuthorization(authorization_id, { skipBrowserRedirect: true });
      if (result.error || !result.data?.redirect_url) throw new Error(approve ? 'No se pudo aprobar la conexión. Inténtalo de nuevo.' : 'No se pudo cancelar la conexión. Inténtalo de nuevo.');
      window.location.assign(result.data.redirect_url);
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la decisión.'); setBusy(false); }
  }
  const scopeLabels: Record<string, string> = { openid: 'Identificar tu cuenta', profile: 'Compartir tu perfil básico', email: 'Compartir tu dirección de correo' };
  return <main className="mx-auto max-w-lg px-5 py-12">
    <p className="font-display text-xl font-bold">NODEV52</p>
    <h1 className="mt-8 break-words text-2xl font-semibold">Conectar {details.client.name ?? 'el agente'} con NODEV52</h1>
    <p className="mt-4 break-words text-sm text-muted-foreground">Cuenta: {email}</p>
    <p className="mt-4">Esta conexión permite consultar tu perfil y los perfiles educativos creados por tu cuenta.</p>
    <dl className="mt-6 border-y py-4"><dt className="text-sm text-muted-foreground">Destino del agente</dt><dd className="mt-1 break-all text-sm">{details.redirect_uri}</dd></dl>
    <ul className="mt-4 space-y-2 text-sm">{details.scope.split(/\s+/).filter(Boolean).map(s => <li key={s}>{scopeLabels[s] ?? `Permiso adicional solicitado: ${s}`}</li>)}</ul>
    <p className="mt-5 text-sm text-muted-foreground">No incluye conversaciones, tareas cifradas, claves ni acciones de pago. Los permisos de NODEV52 siguen aplicándose.</p>
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
    <div className="mt-8 flex flex-wrap gap-3"><Button disabled={busy} onClick={() => void decide(true)}>Aprobar conexión</Button><Button variant="outline" disabled={busy} onClick={() => void decide(false)}>Cancelar conexión</Button></div>
  </main>;
}