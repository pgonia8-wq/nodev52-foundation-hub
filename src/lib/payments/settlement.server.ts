import { z } from 'zod';
const event = z.object({provider:z.uuid(), order:z.uuid(), kind:z.enum(['spei','cash']), mode:z.enum(['test','live']), status:z.enum(['settled','pending','failed']), amount:z.number().int().positive().max(Number.MAX_SAFE_INTEGER), currency:z.string().regex(/^[A-Z]{3}$/), receipt:z.string().regex(/^[A-Za-z0-9_-]{1,100}$/)}).strict();
type Settlement=z.infer<typeof event>;
export async function receiveSettlement(request:Request, keyFor:(e:Settlement)=>string|undefined, settle:(e:Settlement)=>Promise<void>, now=Date.now()) {
 const ts=request.headers.get('x-settlement-time')??'', sig=request.headers.get('x-settlement-signature')??'';
 if(!/^\d{10}$/.test(ts)||Math.abs(now/1000-Number(ts))>300||!/^([a-f0-9]{64})$/.test(sig)) return new Response(null,{status:401});
 const reader=request.body?.getReader();if(!reader)return new Response(null,{status:400});let len=0;const chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>4096){await reader.cancel();return new Response(null,{status:413})}chunks.push(value)}
 const raw=new Uint8Array(len);let off=0;for(const c of chunks){raw.set(c,off);off+=c.length}let e:Settlement;try{e=event.parse(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)))}catch{return new Response(null,{status:400})}
 const secret=keyFor(e);if(!secret||!/^[0-9a-f]{64}$/.test(secret))return new Response(null,{status:401});
 const hex=(s:string)=>Uint8Array.from(s.match(/../g)!,x=>parseInt(x,16));const key=await crypto.subtle.importKey('raw',hex(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);const prefix=new TextEncoder().encode(ts+'.');const data=new Uint8Array(prefix.length+len);data.set(prefix);data.set(raw,prefix.length);
 if(!await crypto.subtle.verify('HMAC',key,hex(sig),data))return new Response(null,{status:401});
 if(e.status==='settled')await settle(e);return new Response(null,{status:204});
}
