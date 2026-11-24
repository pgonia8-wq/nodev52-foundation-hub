"""Genera SQL idempotente desde docs/foundation/08_MAPA_UNIVERSITARIO_PROFESORES_IA.md.
No altera contenido existente (on conflict do nothing). Uso: python3 scripts/import_university_map.py > /tmp/import.sql"""
import re, unicodedata, sys
SRC = "docs/foundation/08_MAPA_UNIVERSITARIO_PROFESORES_IA.md"
CAREERS = {"01":"car-administracion","02":"car-derecho","03":"car-psicologia","04":"car-medicina","05":"car-enfermeria",
           "06":"car-sistemas","07":"car-contabilidad","08":"car-industrial","09":"car-educacion","10":"car-marketing"}
SPECS = {"IA y Ciencia de Datos":"esp-ia-datos","Ciberseguridad":"esp-ciberseguridad","Finanzas y Fintech":"esp-fintech",
         "Salud Pública y Gestión Sanitaria":"esp-salud-publica","Proyectos, Operaciones y Logística":"esp-proyectos"}
LIMITS = {"car-medicina":"Enseñanza y evaluación teórica/simulada. No sustituye supervisión clínica, atención real, prácticas, laboratorios presenciales, habilitación ni juicio de profesionales responsables.",
 "car-enfermeria":"Enseñanza y evaluación teórica/simulada. No sustituye supervisión clínica, atención real, prácticas, laboratorios presenciales, habilitación ni juicio de profesionales responsables.",
 "car-psicologia":"Formación académica y casos ficticios/simulados. No diagnostica ni trata al alumno o a terceros ni sustituye atención profesional.",
 "car-derecho":"Enseñanza comparada y académica. Debe identificar jurisdicción y vigencia. No representa, asesora ni garantiza resultados en casos legales reales.",
 "car-educacion":"Formación pedagógica teórica y diseño didáctico. No otorga título docente ni habilitación.",
 "car-sistemas":"Explicaciones, diseño y simulación. Laboratorio o sistemas reales respetan controles de seguridad, nivel y políticas de NODEV52.",
 "car-industrial":"Explicaciones, diseño y simulación. Laboratorio o sistemas reales respetan controles de seguridad, nivel y políticas de NODEV52."}
THEORETICAL = {"car-medicina","car-enfermeria","car-psicologia"}

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii","ignore").decode().lower()
    return "sub-" + re.sub(r"[^a-z0-9]+","-",s).strip("-")
def q(s): return "'" + s.replace("'","''") + "'"
def items(text): return [x.strip().rstrip(".") for x in re.sub(r"\s+"," ",text).split(";") if x.strip()]

def parse(md):
    sec4 = md.split("# 4. Mapa de materias por carrera")[1].split("# 5.")[0]
    sec5 = md.split("# 5. Cinco especializaciones transversales")[1].split("# 6.")[0]
    progs = {}
    for block in re.split(r"\n## ", sec4)[1:]:
        num = block[:2]; key = CAREERS[num]
        purpose = re.search(r"\*\*Propósito:\*\*\s*(.+?)\n\n", block, re.S).group(1)
        stages = []
        for st in re.split(r"\n### ", block)[1:]:
            name, body = st.split("\n", 1)
            stages.append((name.strip(), items(body)))
        progs[key] = (re.sub(r"\s+"," ",purpose), stages)
    for block in re.split(r"\n## ", sec5)[1:]:
        name, body = block.split("\n", 1)
        progs[SPECS[name.strip()]] = (None, [("Ruta", items(body))])
    return progs

def build(progs):
    subj_programs = {}
    for k,(_,stages) in progs.items():
        for _,subs in stages:
            for s in subs: subj_programs.setdefault(s, set()).add(k)
    out = ["insert into public.content_sources(title, publisher, is_official, license, retrieved_at) select 'NODEV52 Mapa Universitario y Contratos de Profesores IA v1.0','NODEV52 (propietario)',false,'Interno NODEV52','2026-11-24' where not exists (select 1 from public.content_sources where title='NODEV52 Mapa Universitario y Contratos de Profesores IA v1.0');"]
    for k,(purpose,_) in progs.items():
        sets = []
        if purpose: sets.append(f"purpose = coalesce(purpose, {q(purpose)})")
        if k in LIMITS: sets.append(f"special_limits = coalesce(special_limits, {q(LIMITS[k])})")
        if sets: out.append(f"update public.programs set {', '.join(sets)} where stable_key = {q(k)};")
    for s, ps in subj_programs.items():
        mode = "theoretical_simulated" if ps <= THEORETICAL or "simulad" in s.lower() else "standard"
        out.append(f"insert into public.subjects(stable_key, version, level, name, practice_mode, source_id) select {q(slug(s))}, 1, 'universidad', {q(s)}, '{mode}', (select id from public.content_sources where title='NODEV52 Mapa Universitario y Contratos de Profesores IA v1.0') on conflict (stable_key, version) do nothing;")
        out.append(f"insert into public.subject_contracts(subject_stable_key, version, fields, source_id) select {q(slug(s))}, 1, jsonb_build_object('SUBJECT_ID', {q(slug(s))}, 'NOMBRE_CANONICO', {q(s)}), (select id from public.content_sources where title='NODEV52 Mapa Universitario y Contratos de Profesores IA v1.0') on conflict do nothing;")
    for k,(_,stages) in progs.items():
        pos = 0
        for st, subs in stages:
            for s in subs:
                pos += 1
                out.append(f"insert into public.program_subjects(program_id, subject_id, stage, position) select p.id, s.id, {q(st)}, {pos} from public.programs p, public.subjects s where p.stable_key = {q(k)} and s.stable_key = {q(slug(s))} and s.version = 1 on conflict do nothing;")
    return "\n".join(out)

if __name__ == "__main__":
    progs = parse(open(SRC, encoding="utf-8").read())
    if "--stats" in sys.argv:
        n = sum(len(x) for _,st in progs.values() for _,x in st); u = len({s for _,st in progs.values() for _,x in st for s in x})
        print(len(progs), "programas;", n, "asignaciones;", u, "materias únicas"); sys.exit()
    print(build(progs))

def build_compact(progs):
    """Misma importación en sentencias por lotes (más corta)."""
    subj_programs = {}
    for k,(_,stages) in progs.items():
        for _,subs in stages:
            for s in subs: subj_programs.setdefault(s, set()).add(k)
    T = "'NODEV52 Mapa Universitario y Contratos de Profesores IA v1.0'"
    out = [f"insert into public.content_sources(title, publisher, is_official, license, retrieved_at) select {T},'NODEV52 (propietario)',false,'Interno NODEV52','2026-11-24' where not exists (select 1 from public.content_sources where title={T});"]
    for k,(purpose,_) in progs.items():
        sets = []
        if purpose: sets.append(f"purpose = coalesce(purpose, {q(purpose)})")
        if k in LIMITS: sets.append(f"special_limits = coalesce(special_limits, {q(LIMITS[k])})")
        if sets: out.append(f"update public.programs set {', '.join(sets)} where stable_key = {q(k)};")
    sv = ",".join(f"({q(slug(s))},{q(s)},'{'theoretical_simulated' if ps <= THEORETICAL or 'simulad' in s.lower() else 'standard'}')" for s,ps in subj_programs.items())
    out.append(f"with src as (select id from public.content_sources where title={T} limit 1), v(k,n,m) as (values {sv}) insert into public.subjects(stable_key,version,level,name,practice_mode,source_id) select k,1,'universidad',n,m,(select id from src) from v on conflict (stable_key,version) do nothing;")
    out.append(f"insert into public.subject_contracts(subject_stable_key,version,fields,source_id) select s.stable_key,1,jsonb_build_object('SUBJECT_ID',s.stable_key,'NOMBRE_CANONICO',s.name),s.source_id from public.subjects s where s.level='universidad' and s.version=1 and s.source_id=(select id from public.content_sources where title={T} limit 1) on conflict do nothing;")
    rows = []
    for k,(_,stages) in progs.items():
        pos = 0
        for st, subs in stages:
            for s in subs:
                pos += 1; rows.append(f"({q(k)},{q(slug(s))},{q(st)},{pos})")
    out.append(f"insert into public.program_subjects(program_id,subject_id,stage,position) select p.id,s.id,v.st,v.pos from (values {','.join(rows)}) v(pk,sk,st,pos) join public.programs p on p.stable_key=v.pk join public.subjects s on s.stable_key=v.sk and s.version=1 on conflict do nothing;")
    return "\n".join(out)

if __name__ == "__main__" and "--compact" in sys.argv:
    pass
