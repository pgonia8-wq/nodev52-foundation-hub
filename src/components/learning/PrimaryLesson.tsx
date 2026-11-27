import { useState } from 'react';
import { ArrowRight, Eraser, RotateCcw, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SpeakButton } from '@/lib/voice/VoiceControls';
import { activitySatisfied, crayons, firstVisualLesson, primaryPath, type VisualState } from '../../../backend/curriculum/early-primary';
import { patio } from '../../../backend/curriculum/patio-scene';

export function PrimaryLesson({ subjectKey, studentId, state, onChange, onTell, disabled = false, portuguese = false }: {
  subjectKey: string; studentId: string; state: VisualState | null | undefined; onChange: (s: VisualState) => void;
  onTell: (text: string) => void; disabled?: boolean; portuguese?: boolean;
}) {
  const [color, setColor] = useState<string>('primary');
  const [undo, setUndo] = useState<VisualState[]>([]);
  const lesson = firstVisualLesson(subjectKey); const path = primaryPath(subjectKey);
  if (!lesson || !path) return null;
  const current = state?.lessonId === lesson.id ? state : { lessonId: lesson.id, step: 0, colors: {}, selected: [] };
  const activity = lesson.activities[current.step]; if (!activity) return null;
  const prompt = portuguese ? activity.promptPt : activity.prompt;
  const change = (next: VisualState) => { setUndo(u => [...u.slice(-19), current]); onChange(next); };
  const touch = (id: string) => {
    if (disabled) return;
    if (activity.kind === 'paint') { const colors = {...current.colors}; if (color === 'erase') delete colors[id]; else colors[id] = color; change({...current, colors}); }
    else if (activity.kind === 'select') change({...current, selected: current.selected.includes(id) ? current.selected.filter(x => x !== id) : [...current.selected, id]});
  };
  const satisfied = activitySatisfied(subjectKey, current);
  return <section className="mb-6 border-b pb-6" aria-label="Actividad visual" data-visual-ready>
    <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">{portuguese ? 'Nosso quintal' : 'Nuestro patio'}</h2><span className="text-sm text-muted-foreground">{current.step + 1} / 3</span></div>
    <div className="my-3 flex items-start gap-2"><p className="flex-1 font-medium">{prompt}</p><SpeakButton studentId={studentId} text={prompt} label={portuguese ? 'Ouvir' : 'Escuchar consigna'} /></div>
    <svg viewBox="0 0 400 310" className="w-full rounded-lg border bg-card" aria-label="Patio con casa, perro, árboles y pájaros">
      <path d="M0 225 Q100 205 200 225 T400 220 V310 H0Z" className="fill-success/10" />
      {patio.map(region => <g key={region.id} role="button" tabIndex={disabled ? -1 : 0} aria-label={portuguese ? region.pt : region.name} aria-pressed={current.selected.includes(region.id)} onClick={() => touch(region.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); touch(region.id); } }} className={`cursor-pointer stroke-foreground focus:outline-none focus:stroke-primary ${current.selected.includes(region.id) ? 'stroke-[4]' : 'stroke-[2]'}`} fill={current.colors[region.id] ? `var(--${current.colors[region.id]})` : current.selected.includes(region.id) ? 'var(--accent)' : 'var(--card)'}>
        <title>{portuguese ? region.pt : region.name}</title>
        {region.shapes.map((s,i) => s.kind === 'ellipse' ? <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} /> : s.kind === 'rect' ? <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx="2" /> : <polygon key={i} points={s.points?.join(' ')} />)}
      </g>)}
      <g className="fill-card stroke-foreground stroke-2 pointer-events-none"><rect x="186" y="174" width="27" height="51" rx="2"/><rect x="157" y="145" width="22" height="22" rx="2"/><rect x="222" y="145" width="22" height="22" rx="2"/><circle cx="131" cy="229" r="2"/><path d="M131 242 Q138 245 141 238" fill="none"/></g>
    </svg>
    {activity.kind === 'paint' && <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Colores">
      {crayons.map((c,i) => <Button key={c} size="icon" variant="outline" className={`h-11 w-11 ${color === c ? 'ring-2 ring-ring' : ''}`} aria-label={['Azul','Verde','Amarillo','Rojo','Coral'][i]} aria-pressed={color === c} onClick={() => setColor(c)} disabled={disabled}><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill={`var(--${c})`} /></svg></Button>)}
      <Button size="icon" variant="outline" title="Goma" aria-label="Goma" onClick={() => setColor('erase')}><Eraser /></Button>
    </div>}
    <div className="mt-3 flex flex-wrap gap-2">
      <Button size="icon" variant="outline" aria-label="Deshacer" title="Deshacer" disabled={disabled || !undo.length} onClick={() => { const prev = undo.at(-1); if (prev) { onChange(prev); setUndo(undo.slice(0,-1)); } }}><Undo2 /></Button>
      <Button size="icon" variant="outline" aria-label="Reiniciar actividad" title="Reiniciar actividad" disabled={disabled} onClick={() => change({...current, colors: {}, selected: []})}><RotateCcw /></Button>
      {activity.kind === 'oral' ? <Button disabled={disabled} onClick={() => onTell(prompt)}>{portuguese ? 'Contar ao professor' : 'Contárselo al profesor'}<ArrowRight /></Button> : current.step < 2 ? <Button disabled={disabled || !satisfied} onClick={() => change({...current, step: current.step+1, selected: []})}>{portuguese ? 'Continuar' : 'Continuar'}<ArrowRight /></Button> : <Button disabled={disabled || !satisfied} onClick={() => onTell(portuguese ? 'Vamos conversar sobre a atividade que fiz.' : 'Quiero contar lo que hice en la actividad visual.')}>{portuguese ? 'Falar com o professor' : 'Hablar con el profesor'}<ArrowRight /></Button>}
    </div>
    <details className="mt-4 text-sm"><summary className="cursor-pointer text-muted-foreground">{portuguese ? 'Percurso de aprendizagem' : 'Recorrido de aprendizaje'}</summary><ol className="mt-3 space-y-2">{path.weeks.filter(w => w.week % 4 === 1).map(w => <li key={w.id} className="border-l-2 border-border pl-3"><p className="font-medium">{w.unit}. {w.title}</p><p className="text-muted-foreground">{w.goal}</p></li>)}</ol></details>
  </section>;
}