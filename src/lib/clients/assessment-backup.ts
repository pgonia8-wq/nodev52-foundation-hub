import {deriveVaultKey, snapshotAssessments, mergeAssessments, type EncryptedEnvelope} from './vault';
const format='nodev52-assessments-1';
const b64=(a:Uint8Array)=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s);};
const bytes=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function prefix(scope:string){if(!/^[\w-]+:[\w-]+$/.test(scope))throw Error('Expediente no válido');return `assessment:v2:${scope}:`;}
const aad=(scope:string)=>new TextEncoder().encode(`${format}:${scope}`);
export async function exportAssessments(scope:string,password:string){
 const rows=await snapshotAssessments(prefix(scope));if(!Object.keys(rows).length)throw Error('No hay evaluaciones locales v2 para copiar');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await deriveVaultKey(password,salt);
 const blob=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(scope)},key,new TextEncoder().encode(JSON.stringify(rows)));
 return JSON.stringify({format,salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(blob))});
}
export async function restoreAssessments(scope:string,password:string,text:string){
 const p=prefix(scope), f=JSON.parse(text);if(f?.format!==format)throw Error('No es una copia de evaluaciones');
 const key=await deriveVaultKey(password,bytes(f.salt));const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(f.iv),additionalData:aad(scope)},key,bytes(f.ciphertext));
 const rows:Record<string,EncryptedEnvelope>=JSON.parse(new TextDecoder().decode(plain));if(!rows||Array.isArray(rows)||!Object.keys(rows).length)throw Error('Copia vacía');
 for(const [id,e] of Object.entries(rows)){if(!id.startsWith(p)||!/^[-\w]+$/.test(id.slice(p.length))||e?.version!==1||bytes(e.salt).length!==16||bytes(e.iv).length!==12||bytes(e.ciphertext).length<16)throw Error('Registro no válido');}
 await mergeAssessments(rows);return Object.keys(rows).length;
}
