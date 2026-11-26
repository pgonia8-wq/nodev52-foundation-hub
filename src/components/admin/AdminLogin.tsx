import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { LockKeyhole, ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { adminIdentity } from '@/lib/admin/admin.functions';
import { MfaCard } from '@/components/identity/MfaCard';

export function AdminLogin() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const identity = useServerFn(adminIdentity);
  const q = useQuery({ queryKey: ['admin-entry'], queryFn: async () => {
    const user = await supabase.auth.getUser();
    if (!user.data.user) return null;
    return identity();
  }, retry: false });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function signIn(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw new Error('No se pudo entrar. Revisa el correo y la contraseña.');
      setPassword(''); await qc.invalidateQueries({ queryKey: ['admin-entry'] });
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo entrar.'); }
    finally { setBusy(false); }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const factors = await supabase.auth.mfa.listFactors();
      const factor = factors.data?.totp.find(f => f.status === 'verified');
      if (!factor) throw new Error('Activa la verificación en dos pasos y vuelve a verificar.');
      const result = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (result.error) throw new Error('Código inválido o vencido.');
      setCode(''); await qc.invalidateQueries({ queryKey: ['admin-entry'] });
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo verificar.'); }
    finally { setBusy(false); }
  }
  async function leave() {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut();
    await navigate({ to: '/panel', replace: true });
    await qc.invalidateQueries({ queryKey: ['admin-entry'] });
  }
  const assigned = q.data && q.data.role !== 'none' && q.data.enabled;
  return <main className="min-h-screen bg-background px-5 py-8 sm:py-16">
    <div className="mx-auto max-w-md">
      <Button asChild variant="ghost" className="mb-8"><Link to="/"><ArrowLeft className="h-4 w-4" />Volver</Link></Button>
      <div className="mb-5 flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent text-primary"><LockKeyhole className="h-6 w-6" /></div><p className="font-display text-xl font-bold">NODEV52</p></div>
      <h1 className="text-3xl font-semibold">Administración privada</h1>
      <p className="mt-2 text-sm text-muted-foreground">Acceso exclusivo del equipo designado.</p>
      {q.isPending ? <p className="mt-8" role="status">Comprobando acceso…</p> : q.error ? <p className="mt-8 text-destructive" role="alert">No se pudo comprobar la sesión. <Button variant="link" onClick={() => void q.refetch()}>Reintentar</Button></p> : !q.data ? <form onSubmit={signIn} className="mt-8 space-y-4">
        <label className="block text-sm font-medium">Correo<Input className="mt-2" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="block text-sm font-medium">Contraseña<Input className="mt-2" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        <Button type="submit" disabled={busy} className="w-full"><LockKeyhole className="h-4 w-4" />{busy ? 'Entrando…' : 'Entrar al panel'}</Button>
      </form> : !assigned ? <div className="mt-8 border-y py-6"><h2 className="font-semibold">Acceso no autorizado</h2><p className="mt-2 text-sm text-muted-foreground">Esta cuenta no tiene acceso administrativo activo.</p><Button variant="outline" className="mt-4" onClick={() => void leave()}>Salir de esta cuenta</Button></div> : q.data.aal === 'aal2' ? <div className="mt-8 space-y-4"><p className="flex items-center gap-2 text-sm text-success"><ShieldCheck className="h-5 w-5" />Identidad y verificación confirmadas</p><Button asChild className="w-full"><Link to="/administracion">Abrir centro de control</Link></Button><Button variant="ghost" className="w-full" onClick={() => void leave()}>Cerrar sesión</Button></div> : <div className="mt-8"><MfaCard /><form className="mt-5 space-y-3" onSubmit={verify}><label className="block text-sm font-medium">Código de verificación<Input className="mt-2" aria-label="Código de acceso al panel" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} /></label><Button className="w-full" disabled={busy || code.length !== 6}><ShieldCheck className="h-4 w-4" />Verificar acceso</Button></form><Button className="mt-3 w-full" variant="ghost" onClick={() => void leave()}>Cerrar sesión</Button></div>}
      {error && <p className="mt-4 text-sm text-destructive" role="alert">{error}</p>}
    </div>
  </main>;
}