import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import curriculum from '../../backend/curriculum/early-primary-v1.json';
import { activitySatisfied, firstVisualLesson, normalizeVisual, primaryPath, visualInstructions } from '../../backend/curriculum/early-primary';
import { patio } from '../../backend/curriculum/patio-scene';
import { normalizeMemory } from '../../backend/ai-teacher/memory';
describe('primaria visual correlativa', () => {
  it('primero y segundo tienen Lengua y Matemáticas correlativas, no recursos aislados', () => {
    for (const key of ['PRI-MAT-01','PRI-MAT-02','PRI-LEN-01','PRI-LEN-02']) {
      const path = primaryPath(key); expect(path?.weeks.map(w => w.week)).toEqual(Array.from({length:32},(_,i)=>i+1));
      expect(path?.weeks.map(w=>w.unit)).toEqual(Array.from({length:32},(_,i)=>Math.floor(i/4)+1));
    }
    expect(primaryPath('SEC-MAT-01')).toBeNull(); expect(primaryPath('PRI-MAT-03')).toBeNull();
  });
  it('cada recurso de la primera actividad existe, incluyendo animales, plantas y casa', () => {
    for(const p of curriculum.paths) for(const a of p.weeks[0]?.activities ?? []) for(const id of a.targets) expect(patio.some(r=>r.id===id)).toBe(true);
    for(const id of ['dog','tree','plant','house']) expect(patio.some(r=>r.id===id)).toBe(true);
  });
  it('tocar una región equivocada no completa la consigna y pintar requiere la región pedida', () => {
    const id = firstVisualLesson('PRI-MAT-01')?.id ?? '';
    expect(activitySatisfied('PRI-MAT-01',{lessonId:id,step:0,colors:{},selected:['dog']})).toBe(false);
    expect(activitySatisfied('PRI-MAT-01',{lessonId:id,step:0,colors:{},selected:['sun']})).toBe(true);
    expect(activitySatisfied('PRI-MAT-01',{lessonId:id,step:1,colors:{tree:'primary'},selected:[]})).toBe(false);
    expect(activitySatisfied('PRI-MAT-01',{lessonId:id,step:1,colors:{house:'primary'},selected:[]})).toBe(true);
  });
  it('contar en segundo requiere los tres pájaros, no una selección cualquiera', () => {
    const id = firstVisualLesson('PRI-MAT-02')?.id ?? '';
    expect(activitySatisfied('PRI-MAT-02',{lessonId:id,step:0,colors:{},selected:['bird1','bird2']})).toBe(false);
    expect(activitySatisfied('PRI-MAT-02',{lessonId:id,step:0,colors:{},selected:['bird1','bird2','bird3']})).toBe(true);
  });
  it('estado visual queda en memoria portable y no puede trasladar otra materia al profesor', () => {
    const visual={lessonId:'PRI-MAT-01-W01',step:1,colors:{house:'primary'},selected:[]};
    expect(normalizeMemory({visual}).visual).toEqual(visual);
    expect(visualInstructions('PRI-LEN-01',visual,'es')).toBe('');
    expect(normalizeVisual({...visual,colors:{house:'ignore-safety'}})?.colors).toEqual({});
    expect(normalizeVisual({...visual,lessonId:'UNI-X-W01'})).toBeNull();
  });
  it('web y Android usan exactamente el mismo currículo y dibujos', () => {
    expect(JSON.parse(readFileSync('mobile/assets/early-primary-v1.json','utf8'))).toEqual(curriculum);
    expect(JSON.parse(readFileSync('mobile/assets/patio-scene-v1.json','utf8'))).toEqual(patio);
  });
});