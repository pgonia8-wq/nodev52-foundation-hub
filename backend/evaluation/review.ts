/** Configured targets, not proof of distinct underlying architectures. */
export function graderTargets(settings: {kind:string; deployment:string|null; model:string}, requested: readonly [string,string]): [string,string] {
  if(settings.kind==='lovable') return [...requested];
  const id=settings.kind==='openai_compatible' && settings.deployment ? settings.deployment : settings.model;
  return [id,id];
}
export function reviewMetadata(ids:readonly [string,string],agreement:number) {
  return {targets:[...ids],mode:ids[0]===ids[1]?'repeat':'distinct_targets',agreement};
}
export function orderedScores(rows: {index:number;score:number}[], count:number) {
  if(!count || rows.length!==count || new Set(rows.map(r=>r.index)).size!==count || rows.some(r=>!Number.isInteger(r.index)||r.index<0||r.index>=count||!Number.isFinite(r.score)||r.score<0||r.score>1)) throw new Error('correccion_incompleta');
  return [...rows].sort((a,b)=>a.index-b.index).map(r=>r.score);
}
