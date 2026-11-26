import { useRef, useState } from 'react';
import { Mic, Square, Volume2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { recordWav } from './record-wav';

async function bearer() { const { data } = await supabase.auth.getSession(); return data.session?.access_token ?? ''; }

let current: HTMLAudioElement | null = null;
export async function playSpeech(studentId: string, text: string) {
  const res = await fetch('/api/public/voice-speak', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await bearer()}` }, body: JSON.stringify({ studentId, text }) });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { message?: string }).message ?? 'No se pudo reproducir la voz.');
  const url = URL.createObjectURL(await res.blob());
  current?.pause(); current = new Audio(url); current.onended = () => URL.revokeObjectURL(url); await current.play();
}

/** Botón para escuchar un texto con la voz y el acento del país del estudiante. */
export function SpeakButton({ studentId, text, label = 'Escuchar' }: { studentId: string; text: string; label?: string }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  return <span className="inline-flex items-center gap-1">
    <Button type="button" variant="ghost" size="sm" aria-label={label} title={label} disabled={busy || !text} onClick={async () => { setBusy(true); setErr(''); try { await playSpeech(studentId, text); } catch (e) { setErr(e instanceof Error ? e.message : 'Error'); } finally { setBusy(false); } }}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}<span className="sr-only">{label}</span>
    </Button>{err && <span role="alert" className="text-xs text-destructive">{err}</span>}
  </span>;
}

/** Responder con voz: graba, transcribe en el idioma del país y entrega el texto. */
export function MicButton({ studentId, onText, disabled }: { studentId: string; onText: (t: string) => void; disabled?: boolean }) {
  const rec = useRef<{ stop: () => Promise<File> } | null>(null);
  const [state, setState] = useState<'idle' | 'rec' | 'busy'>('idle'); const [err, setErr] = useState('');
  async function toggle() {
    setErr('');
    if (state === 'idle') { try { rec.current = await recordWav(); setState('rec'); } catch { setErr('No se pudo usar el micrófono.'); } return; }
    if (state !== 'rec' || !rec.current) return;
    setState('busy');
    try {
      const file = await rec.current.stop(); const form = new FormData(); form.append('studentId', studentId); form.append('file', file);
      const res = await fetch('/api/public/voice-transcribe', { method: 'POST', headers: { Authorization: `Bearer ${await bearer()}` }, body: form });
      const j = (await res.json()) as { text?: string; message?: string };
      if (!res.ok) throw new Error(j.message ?? 'Error'); if (j.text) onText(j.text);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Error'); } finally { rec.current = null; setState('idle'); }
  }
  const label = state === 'rec' ? 'Detener grabación' : 'Responder con voz';
  return <span className="inline-flex items-center gap-1">
    <Button type="button" variant={state === 'rec' ? 'destructive' : 'outline'} size="sm" aria-label={label} title={label} aria-pressed={state === 'rec'} disabled={disabled || state === 'busy'} onClick={() => void toggle()}>
      {state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" /> : state === 'rec' ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}<span className="sr-only">{label}</span>
    </Button>{state === 'rec' && <span role="status" className="text-xs">Grabando…</span>}{err && <span role="alert" className="text-xs text-destructive">{err}</span>}
  </span>;
}
