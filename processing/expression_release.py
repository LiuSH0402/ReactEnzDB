"""Field review and export helpers for isolated copies of the 1.0 staging data.

The review patch is a separate input containing decisions, checksums and QC flags.
The production database, working files and per-article source passages are excluded.
"""
import csv, gzip, hashlib, json, sqlite3

HIDDEN_COLUMNS = {
    "experimental_expression_candidates": "confidence",
    "expression_article_correspondence": "max_candidate_confidence",
}


def public_row(table, row):
    result = dict(row)
    if table in HIDDEN_COLUMNS:
        result.pop(HIDDEN_COLUMNS[table], None)
    if table == "experimental_expression_qc_flags" and result.get("flag_code") == "LOW_CONFIDENCE":
        result["flag_code"] = "SOURCE_TEXT_REVIEW_RECOMMENDED"
        result["details_json"] = "{}"
    return result


def apply_table(a,b,patch):
 qc='qc_flags' in a.name
 seen=set()
 with gzip.open(a,'rt',encoding='utf8',newline='') as f,gzip.open(b,'wt',encoding='utf8',newline='') as g:
  reader=csv.DictReader(f,delimiter='\t');writer=csv.DictWriter(g,reader.fieldnames,delimiter='\t',lineterminator='\n');writer.writeheader()
  for r in reader:
   if qc:assert r['flag_code']!='FIELD_ATTRIBUTION_WITHHELD'
   elif r['pmid'] in patch['articles']:
    assert r['pmid'] not in seen
    seen.add(r['pmid'])
    r['qc_flag_count']=str(int(r['qc_flag_count'])+patch['articles'][r['pmid']])
   writer.writerow(r)
  if qc:writer.writerows(patch['flags'])
  else:assert len(seen)==348
def check_db(c,patch):
 for k,v in patch['stats'].items():
  assert k.isidentifier()
  count=c.execute("select count(*) from expression_evidence_candidates where trim("+k+") not in ('','not_reported')").fetchone()[0]
  assert count==v,(k,count,v)
 assert c.execute("select count(*) from expression_evidence_candidates").fetchone()[0]==3341
 assert c.execute("select count(*) from expression_evidence_candidate_qc_flags where flag_code='FIELD_ATTRIBUTION_WITHHELD'").fetchone()[0]==356
 assert c.execute('select sum(qc_flag_count) from article_master_correspondence').fetchone()[0]==c.execute('select count(*) from expression_evidence_candidate_qc_flags').fetchone()[0]==13201
 assert c.execute('pragma quick_check').fetchone()[0]=='ok'
def apply_db(c,patch):
 if not __debug__: raise RuntimeError('Validation requires assertions')
 c.row_factory=sqlite3.Row
 with c:
  c.execute('begin immediate')
  for i,vals in patch['changes'].items():
   assert set(vals)<={'expression_temperature_c','expression_time_text','host_id','host_name','host_match_text','strain_or_cell_line'} and all(v in ('',None) for v in vals.values())
   r=c.execute('select * from expression_evidence_candidates where candidate_id=?',(i,)).fetchone()
   assert hashlib.sha256(json.dumps({k:r[k] for k in vals},sort_keys=True).encode()).hexdigest()==patch['checksum'][i],i
   assert c.execute('update expression_evidence_candidates set '+','.join(k+'=?' for k in vals)+' where candidate_id=?',(*vals.values(),i)).rowcount==1
  c.executemany('insert into expression_evidence_candidate_qc_flags(candidate_id,flag_code,severity,details_json,qc_version,created_at) values(:candidate_id,:flag_code,:severity,:details_json,:qc_version,:created_at)',patch['flags'])
  for pm,n in patch['articles'].items():
   assert c.execute('update article_master_correspondence set qc_flag_count=qc_flag_count+? where pmid=?',(n,pm)).rowcount==1
  check_db(c,patch)

