from decimal import Decimal
import json,hashlib,re,unicodedata
def norm(x):return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',str(x or''))).strip().casefold()
def scientific_key(row):
 typ=row['parameter_type'];unit=row['unit'].replace('μ','u').replace('µ','u');factor=Decimal(1)
 if typ=='km'and unit in {'M','mM','uM','nM','pM'}:factor=Decimal({'M':'1','mM':'1e-3','uM':'1e-6','nM':'1e-9','pM':'1e-12'}[unit]);unit='M'
 elif typ=='kcat'and unit in ['s^-1','s-1','1/s','sec(-1)']:unit='s^-1'
 elif typ=='kcat'and unit in ['min^-1','min-1','1/min']:factor=Decimal(1)/60;unit='s^-1'
 elif typ=='kcat_km'and unit in ['mM^-1 s^-1','1/(mM*s)']:factor=Decimal(1000);unit='M^-1 s^-1'
 elif typ=='kcat_km'and re.fullmatch(r'(M|mM|uM)\^-1 (s|min)\^-1',unit):
  prefix,time=unit.split(' ');factor=Decimal({'M^-1':'1','mM^-1':'1000','uM^-1':'1000000'}[prefix]);factor=factor if time=='s^-1'else factor/60;unit='M^-1 s^-1'
 bounds=[str((Decimal(str(row[k]))*factor).normalize())if row[k]is not None else None for k in ['value_lower','value_upper']]
 value=[row['biopart_id'],typ,unit,bounds,row['value_relation'],norm(row['subject_name']),sorted({norm(v)for v in row['conditions']if v}),row['assay_forms'],sorted(set(row['pmids']))]
 return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
