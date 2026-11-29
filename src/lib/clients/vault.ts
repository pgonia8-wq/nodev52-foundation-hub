import { emptyLocalRecord, type LocalRecord } from '../../../backend/clients/experience';
export interface EncryptedEnvelope { version: 1; salt: string; iv: string; ciphertext: string }
const b64 = (bytes: Uint8Array) => btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
const bytes = (text: string) => Uint8Array.from(atob(text),c=>c.charCodeAt(0));
export async function deriveVaultKey(password: string,salt: Uint8Array) {
 if(password.length<12) throw new Error('Usa una clave de al menos 12 caracteres.');
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt as BufferSource,iterations:310000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function encryptRecord(record: LocalRecord,key: CryptoKey,salt: string): Promise<EncryptedEnvelope> {
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(record)));
 return {version:1,salt,iv:b64(iv),ciphertext:b64(new Uint8Array(cipher))};
}
export async function decryptRecord(envelope: EncryptedEnvelope,key: CryptoKey): Promise<LocalRecord> {
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(envelope.iv) as BufferSource},key,bytes(envelope.ciphertext) as BufferSource);
 const record: unknown=JSON.parse(new TextDecoder().decode(plain));
 if(!record || typeof record!=='object' || !('version' in record) || record.version!==1 || !('tasks' in record) || !Array.isArray(record.tasks) || !('events' in record) || !Array.isArray(record.events)) throw new Error('Copia no válida');
 for(const t of record.tasks) if(!t || typeof t.id!=='string'||typeof t.subjectKey!=='string'||typeof t.title!=='string'||typeof t.note!=='string'||typeof t.due!=='string'||typeof t.done!=='boolean'||typeof t.createdAt!=='string') throw new Error('Tarea no válida');
 for(const e of record.events) if(!e || typeof e.id!=='string'||typeof e.subjectKey!=='string'||typeof e.title!=='string'||typeof e.at!=='string'|| !['task_created','task_completed','task_reopened'].includes(e.kind)) throw new Error('Historial no válido');
 return record as LocalRecord;
}
function openDB(): Promise<IDBDatabase> { return new Promise((resolve,reject)=>{const r=indexedDB.open('nodev52-encrypted-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);}); }
export async function readEnvelope(scope: string): Promise<EncryptedEnvelope|undefined> { const db=await openDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('records','readonly');const r=tx.objectStore('records').get(scope);r.onsuccess=()=>resolve(r.result as EncryptedEnvelope|undefined);r.onerror=()=>reject(r.error);});}finally{db.close();} }
export async function writeEnvelope(scope: string,envelope: EncryptedEnvelope) { const db=await openDB();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('records','readwrite');tx.objectStore('records').put(envelope,scope);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});}finally{db.close();} }
export async function unlockVault(scope: string,password: string) { const envelope=await readEnvelope(scope); const salt=envelope?.salt ?? b64(crypto.getRandomValues(new Uint8Array(16)));const key=await deriveVaultKey(password,bytes(salt));const record=envelope?await decryptRecord(envelope,key):emptyLocalRecord();return {key,salt,record}; }

// One readonly snapshot, restricted to a student's key prefix.
export async function snapshotAssessments(prefix: string) {
 const db=await openDB(); try {return await new Promise<Record<string,EncryptedEnvelope>>((resolve,reject)=>{
 const rows: Record<string,EncryptedEnvelope>=Object.create(null); const tx=db.transaction('records');
 const cursor=tx.objectStore('records').openCursor(IDBKeyRange.bound(prefix,prefix+'\uffff'));
 cursor.onsuccess=()=>{const c=cursor.result;if(c){rows[String(c.key)]=c.value;c.continue();}};
 tx.oncomplete=()=>resolve(rows);tx.onabort=()=>reject(tx.error);
 });}finally{db.close();}
}
// Insert missing envelopes only. A conflict rolls back the entire import.
export async function mergeAssessments(rows: Record<string,EncryptedEnvelope>) {
 const db=await openDB();try{await new Promise<void>((resolve,reject)=>{
 const tx=db.transaction('records','readwrite'), store=tx.objectStore('records');let conflict=false;
 for(const [id,env] of Object.entries(rows)){const r=store.get(id);r.onsuccess=()=>{
 if(r.result===undefined)store.add(env,id);else if(!['version','salt','iv','ciphertext'].every(k=>r.result[k]===env[k as keyof EncryptedEnvelope])){conflict=true;tx.abort();}
 };}tx.oncomplete=()=>resolve();tx.onabort=()=>reject(conflict?new Error('La copia difiere del expediente local. No se importó ninguna evaluación.'):tx.error);
 });}finally{db.close();}
}
