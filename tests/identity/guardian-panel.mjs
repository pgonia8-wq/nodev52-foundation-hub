// Synthetic fixture. Run from repo root; PGlite in memory only.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite(), dir='drizzle/migrations';
const migration=async n=>readFile(`${dir}/${(await readdir(dir)).find(s=>s.startsWith(n+'_'))}`,'utf8');
async function fn(n,name){const sql=await migration(n);const m=sql.match(new RegExp(`create (?:or replace )?function public\\.${name}\\([^]*?\\$\\$;`,'i'));assert.ok(m,name);await db.exec(m[0]);}
const id=i=>`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`;
const check=async(sql,val)=>assert.equal((await db.query(`select ${sql} as v`)).rows[0].v,val,sql);
try{
await db.exec(`create schema auth; create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$; create function auth.jwt() returns jsonb language sql as $$ select jsonb_build_object('aal',current_setting('test.aal')) $$; create type app_role as enum('owner','employee','guardian','student'); create table student_profiles(id uuid primary key,owner_user_id uuid,birth_date date,is_minor boolean); create table guardian_relationships(student_id uuid,guardian_id uuid,valid_until timestamptz,revoked_at timestamptz,scope text[]); create table admin_access(user_id uuid,enabled boolean,permissions text[]); create table user_roles(user_id uuid,role app_role);`);
await fn('0000','adult_age');await fn('0002','age_from_date');await db.exec(await migration('0032'));await fn('0000','can_access_student');await fn('0022','has_role');await fn('0022','admin_can');await fn('0022','admin_require');
const s=id(1),g=id(2), access=`can_access_student('${s}','${g}')`;
await db.exec(`insert into student_profiles values('${s}',null,current_date-interval '18 years'+interval '1 day',true); insert into guardian_relationships values('${s}','${g}',null,null,'{reports}')`);await check(access,true);
await db.exec(`update guardian_relationships set revoked_at=now()`);await check(access,false);
await db.exec(`update guardian_relationships set revoked_at=null,valid_until=now()`);await check(access,false);
await db.exec(`update guardian_relationships set valid_until=null; update student_profiles set birth_date=current_date-interval '18 years'`);await check(access,false);
await db.exec(`update student_profiles set owner_user_id='${id(3)}'`);await check(`can_access_student('${s}','${id(3)}')`,true);
await db.exec(`update student_profiles set birth_date=null`);await check(access,false);
await db.exec(`insert into user_roles values('${id(4)}','owner'),('${id(5)}','employee');insert into admin_access values('${id(5)}',true,'{academia,staff}');set test.uid='${id(4)}';set test.aal='aal1'`);await check("admin_can('staff')",false);await db.exec(`set test.aal='aal2'`);await check("admin_can('staff')",true);await db.exec(`set test.uid='${id(5)}'`);await check("admin_can('academia')",true);await assert.rejects(db.exec("select admin_require('staff')"),e=>e.code==='42501');await db.exec('update admin_access set enabled=false');await check("admin_can('academia')",false);console.log('PASS: guardian boundaries, expiry, revocation, adult self, owner/employee, AAL and disabled staff');
}finally{await db.close()}
