"""Offline, provider-free preservation of pedagogical reference documents.

Usage: python3 scripts/prepare_reference_library.py [--check]
Uses only the Python standard library; never writes SQL or invokes a model.
"""
import hashlib
import json
import sys
import tempfile
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / 'docs/academic-library/sources'
OUTPUT = Path(tempfile.gettempdir()) / 'nodev52-reference-library/reference-library-v1.json'
NS = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
      's': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def text(element):
    return ''.join(t.text or '' for t in element.findall('.//w:t', NS))


def word(archive):
    body = ET.fromstring(archive.read('word/document.xml')).find('w:body', NS)
    if body is None:
        raise ValueError('Documento Word sin cuerpo')
    blocks = []
    for position, element in enumerate(body):
        kind = element.tag.rsplit('}', 1)[-1]
        if kind == 'p':
            blocks.append({'position': position, 'kind': 'paragraph', 'text': text(element)})
        elif kind == 'tbl':
            blocks.append({'position': position, 'kind': 'table', 'rows': [
                [text(cell) for cell in row.findall('w:tc', NS)]
                for row in element.findall('w:tr', NS)]})
    return {'blocks': blocks}


def workbook(archive):
    strings = []
    if 'xl/sharedStrings.xml' in archive.namelist():
        strings = [''.join(t.text or '' for t in item.findall('.//s:t', NS))
                   for item in ET.fromstring(archive.read('xl/sharedStrings.xml'))]
    relationships = {r.attrib['Id']: r.attrib['Target']
                     for r in ET.fromstring(archive.read('xl/_rels/workbook.xml.rels'))}
    sheets = []
    for sheet in ET.fromstring(archive.read('xl/workbook.xml')).findall('s:sheets/s:sheet', NS):
        target = relationships[sheet.attrib['{' + NS['r'] + '}id']]
        path = target.lstrip('/') if target.startswith('/') else 'xl/' + target
        rows = []
        for row in ET.fromstring(archive.read(path)).findall('s:sheetData/s:row', NS):
            cells = []
            for cell in row.findall('s:c', NS):
                v = cell.find('s:v', NS)
                value = v.text if v is not None else None
                kind = cell.get('t', 'n')
                if kind == 's' and value is not None:
                    value = strings[int(value)]
                elif kind == 'inlineStr':
                    value = ''.join(t.text or '' for t in cell.findall('.//s:t', NS))
                formula = cell.find('s:f', NS)
                cells.append({'coordinate': cell.attrib['r'], 'type': kind, 'value': value,
                              'formula': formula.text if formula is not None else None})
            rows.append({'row': int(row.attrib['r']), 'cells': cells})
        records = []
        if rows and not sheet.attrib['name'].startswith('Resumen'):
            headers = {''.join(filter(str.isalpha, c['coordinate'])): c['value']
                       for c in rows[0]['cells'] if c['value']}
            for row in rows[1:]:
                fields = {headers[column]: c['value'] for c in row['cells']
                          if (column := ''.join(filter(str.isalpha, c['coordinate']))) in headers}
                records.append({'row': row['row'], 'fields': fields})
        sheets.append({'name': sheet.attrib['name'], 'rows': rows, 'records': records})
    return {'sheets': sheets}


def prepare():
    paths = sorted(SOURCES.glob('*')) + [ROOT / p for p in [
        'docs/foundation/07_FASE_2_ACADEMIA.md',
        'docs/foundation/08_MAPA_UNIVERSITARIO_PROFESORES_IA.md',
        'docs/foundation/09_DOCUMENTO_MAESTRO_ACADEMICO_v1.md',
        'docs/foundation/10_DIRECTIVA_BIBLIOTECA_PEDAGOGICA.md']]
    if len(list(SOURCES.glob('*'))) != 6:
        raise ValueError('Se requieren exactamente los seis originales complementarios')
    documents = []
    for path in paths:
        raw = path.read_bytes()
        if path.suffix in ('.xlsx', '.docx'):
            with zipfile.ZipFile(path) as archive:
                content = workbook(archive) if path.suffix == '.xlsx' else word(archive)
        else:
            content = {'markdown': raw.decode('utf-8')}
        documents.append({'document_id': path.stem, 'source_path': str(path.relative_to(ROOT)),
                          'sha256': digest(raw), 'format': path.suffix[1:],
                          'authority': 'owner_directive' if path.name.startswith('10_') else 'documentary_reference',
                          'verification': 'not_independently_verified',
                          'content': content})
    return {'schema_version': 'pedagogical-reference-library/v1',
            'purpose': 'reference_not_institutional_program',
            'countries': ['AR', 'CL', 'BR', 'CO', 'SV', 'MX'],
            'live_catalog_modified': False, 'publication_authorized': False,
            'automatic_canonical_mapping': False, 'documents': documents}


if __name__ == '__main__':
    payload = (json.dumps(prepare(), ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    if OUTPUT.exists():
        if OUTPUT.read_bytes() != payload:
            raise ValueError('La biblioteca difiere: crear otra versión; no sobrescribir')
        result = 'unchanged'
    elif '--check' in sys.argv:
        result = 'checked'
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        with OUTPUT.open('xb') as f:
            f.write(payload)
        result = 'prepared'
    print(json.dumps({'result': result, 'documents': len(prepare()['documents']),
                      'sha256': digest(payload)}))