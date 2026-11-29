// Offline regression: fresh in-memory database, no Supabase URL or secrets.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {PGlite} = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const hash = n => String(n).repeat(64);
const ack = (n, parent, h) => db.query('select public.lf_assessment_ack($1,$2,$3)', [uuid(n),parent,h]);
try {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create table assessments(id uuid primary key, student_id uuid, subject_stable_key text, status text, result jsonb, grader_agreement numeric, hints jsonb, scored_at timestamptz);
    create table assessment_evidence(id int); grant all on assessments, assessment_evidence to service_role;`);
  await db.exec(await readFile(new URL('../../drizzle/migrations/0031_local_first_assessment.sql',import.meta.url),'utf8'));
  for (const [n,s,k] of [[1,11,'MAT'],[2,12,'MAT'],[3,11,'LEN'],[4,11,'MAT']])
    await db.query("insert into assessments(id,student_id,subject_stable_key,status) values($1,$2,$3,'open')",[uuid(n),uuid(s),k]);
  for (const role of ['anon','authenticated']) {
    await db.exec(`set role ${role}`);
    await assert.rejects(ack(1,null,hash(1)), e => e.code === '42501');
    await db.exec('reset role');
  }
  await db.exec('set role service_role');
  await ack(1,null,hash(1)); await ack(2,null,hash(2)); await ack(3,null,hash(3));
  for (const wrongParent of [hash(2),hash(3)]) await assert.rejects(ack(4,wrongParent,hash(4)),/historial_cambio/);
  await ack(4,hash(1),hash(4)); await ack(4,hash(1),hash(4));
  const {rows} = await db.query('select lf_seq::int as seq, result, grader_agreement from assessments order by id');
  assert.deepEqual(rows.map(r=>[r.seq,r.result,r.grader_agreement]),[[1,null,null],[1,null,null],[1,null,null],[2,null,null]]);
  console.log('OK: independent student/subject chains, wrong parent rejected, retry stable, RPC denied to both client roles');
} finally { await db.close(); }
