import re,hashlib
def parse_records(text):
 out=[]
 for block in re.split(r'^//\s*$',text,flags=re.M):
  if not block.strip():continue
  sequence_block=re.search(r'^SQ\s+.*?\n(.*)',block,re.S|re.M)
  if not sequence_block:continue
  sequence=re.sub(r'[^A-Z]','',sequence_block[1]);accs=re.findall(r'\b[A-Z0-9]{6,10}\b',' '.join(line[5:]for line in block.splitlines()if line.startswith('AC   ')));tax=re.findall(r'NCBI_TaxID=(\d+)',' '.join(line for line in block.splitlines()if line.startswith('OX   ')));version=re.search(r'^DT\s+.*entry version (\d+)\.',block,re.M);seqv=re.search(r'^DT\s+.*sequence version (\d+)\.',block,re.M);comments=' '.join(line[5:].strip()for line in block.splitlines()if line.startswith('CC   '));kms=[]
  for m in re.finditer(r'\bKM=([^;]+);',comments):
   full=m[1];literal=re.split(r'\s*\{\s*ECO:',full,maxsplit=1)[0].strip();pids=sorted(set(re.findall(r'ECO:0000269\|PubMed:(\d{1,9})',full)))
   kms.append({'literal':literal,'pmids':pids,'raw_field':full})
  out.append({'accessions':accs,'taxonomy_ids':tax,'sequence_sha256':hashlib.sha256(sequence.encode()).hexdigest(),'sequence_length':len(sequence),'entry_version':int(version[1])if version else None,'sequence_version':int(seqv[1])if seqv else None,'michaelis_fields':kms})
 return out
