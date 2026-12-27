"""Query the reviewed internal DNA/protein-property layer by stable enzyme or source ID."""
from pathlib import Path
import argparse,json,sqlite3,sys

def main():
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--db',type=Path,default=Path(__file__).resolve().parents[1]/'web_release/nonkinetic_annotations.sqlite')
 parser.add_argument('--id',help='ReactEnzDB E ID, canonical biopart ID, or an admitted original source ID')
 parser.add_argument('--kind',choices=['all','dna','properties','summary'],default='all')
 parser.add_argument('--format',choices=['json','fasta'],default='json')
 args=parser.parse_args();db=args.db.resolve()
 c=sqlite3.connect(db.as_uri()+'?mode=ro',uri=True);c.row_factory=sqlite3.Row
 if args.kind=='summary':
  r=c.execute('SELECT summary_json FROM import_runs ORDER BY imported_at_utc DESC LIMIT 1').fetchone();print(json.dumps(json.loads(r[0]),ensure_ascii=False,indent=2));return
 if not args.id:parser.error('--id is required unless --kind=summary')
 parents=c.execute('SELECT * FROM enzyme_parents WHERE biopart_id=? OR reactenz_enzyme_id=? UNION SELECT p.* FROM enzyme_parents p JOIN source_records s USING(biopart_id) WHERE s.source_biopart_id=?',(args.id,args.id,args.id)).fetchall()
 if not parents:raise SystemExit('No reviewed supplementary record for this ID.')
 if len(parents)!=1:raise SystemExit('Ambiguous source identifier; use a canonical ReactEnzDB enzyme ID.')
 parent=dict(parents[0]);bid=parent['biopart_id'];result={'parent':parent}
 if args.kind in ['all','dna']:
  rows=[]
  for r in c.execute('SELECT * FROM coding_sequences WHERE biopart_id=? ORDER BY coding_sequence_id',(bid,)):
   row=dict(r);row['sources']=[dict(s) for s in c.execute('SELECT * FROM coding_sequence_sources WHERE coding_sequence_id=? ORDER BY source_biopart_id,source_field,source_sequence_index',(row['coding_sequence_id'],))];rows.append(row)
  result['coding_sequences']=rows
 if args.kind in ['all','properties']:
  rows=[]
  for r in c.execute('SELECT * FROM protein_properties WHERE biopart_id=? ORDER BY property_kind,property_id',(bid,)):
   row=dict(r)
   for k in ['qualifiers','pmids','source_databases','existing_attribute_ids']:row[k]=json.loads(row.pop(k+'_json'))
   row['sources']=[dict(s) for s in c.execute('SELECT * FROM property_sources WHERE property_id=? ORDER BY source_biopart_id,source_entry_index',(row['property_id'],))];rows.append(row)
  result['protein_properties']=rows
 if args.format=='fasta':
  if args.kind not in ['all','dna']:parser.error('FASTA output requires --kind=dna or --kind=all')
  for row in result['coding_sequences']:
   print('>'+row['coding_sequence_id']+' enzyme='+parent['reactenz_enzyme_id']+' biopart='+bid+' validation_genetic_code=1 translation_exact=true')
   for pos in range(0,len(row['dna_sequence']),80):print(row['dna_sequence'][pos:pos+80])
 else:print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=='__main__':
 try:main()
 except BrokenPipeError:sys.exit(0)
