/** Original flat illustration. Geometry shared with Flutter, not external media. */
export type SceneShape = { kind: string; points?: number[]; x?: number; y?: number; w?: number; h?: number; rx?: number; ry?: number };
export type SceneRegion = { id: string; name: string; pt: string; shapes: SceneShape[] };
export const patio: SceneRegion[] = [
  { id: 'sun', name: 'Sol', pt: 'Sol', shapes: [{ kind: 'ellipse', x: 340, y: 45, rx: 24, ry: 24 }] },
  { id: 'house', name: 'Casa', pt: 'Casa', shapes: [{kind:'rect',x:145,y:125,w:110,h:100}, {kind:'polygon',points:[130,125,200,65,270,125]}] },
  { id: 'tree', name: 'Árbol', pt: 'Árvore', shapes: [{kind:'rect',x:55,y:130,w:17,h:95},{kind:'ellipse',x:64,y:115,rx:44,ry:55}] },
  { id: 'tree2', name: 'Otro árbol', pt: 'Outra árvore', shapes: [{kind:'rect',x:320,y:155,w:14,h:70},{kind:'ellipse',x:327,y:137,rx:32,ry:39}] },
  { id: 'plant', name: 'Planta', pt: 'Planta', shapes: [{kind:'polygon',points:[283,257,295,218,307,257]}, {kind:'ellipse',x:281,y:238,rx:18,ry:9},{kind:'ellipse',x:307,y:233,rx:17,ry:9}] },
  { id: 'dog', name: 'Perro', pt: 'Cachorro', shapes: [{kind:'ellipse',x:97,y:254,rx:37,ry:18},{kind:'ellipse',x:126,y:233,rx:19,ry:21},{kind:'ellipse',x:113,y:231,rx:8,ry:17},{kind:'rect',x:73,y:264,w:10,h:20},{kind:'rect',x:110,y:264,w:10,h:20},{kind:'polygon',points:[62,250,44,230,48,260]}] },
  ...[1,2,3].map((n): SceneRegion => ({id:`bird${n}`,name:`Pájaro ${n}`,pt:`Pássaro ${n}`,shapes:[{kind:'ellipse',x:120+n*44,y:40,rx:14,ry:10},{kind:'polygon',points:[131+n*44,36,142+n*44,40,131+n*44,44]}]})),
];