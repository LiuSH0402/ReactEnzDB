from decimal import Decimal,InvalidOperation
import re,unicodedata,json
NUM=r'[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?'
PREFIX=re.compile(r'^\s*(?P<op><=|>=|≤|≥|<|>|~|≈|about\s+|ca\.\s*)?\s*(?P<lo>'+NUM+r')(?P<after>.*)$',re.I)
RANGE=re.compile(r'^\s*(?:[-–—]|to\b)\s*('+NUM+r')(?=$|\s|[a-zA-Zµμ])',re.I)
def norm(x):return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',str(x or''))).strip().casefold()
def parse_number(text):
 m=PREFIX.match(str(text or'').strip())
 if not m:return None
 try:lo=Decimal(m['lo'])
 except InvalidOperation:return None
 if not lo.is_finite()or lo<0:return None
 tail=m['after'];r=RANGE.match(tail);op=(m['op']or'').strip()
 if re.match(r'^,\d',tail):return None
 if r:
  hi=Decimal(r[1])
  if not hi.is_finite()or hi<lo:return None
  return {'relation':'range','value_numeric':None,'lower':str(lo.normalize()),'upper':str(hi.normalize()),'tail':tail[r.end():].strip()}
 if op in ['<','<=','≤']:return {'relation':'less_than'if op=='<'else'at_most','value_numeric':None,'lower':None,'upper':str(lo.normalize()),'tail':tail.strip()}
 if op in ['>','>=','≥']:return {'relation':'greater_than'if op=='>'else'at_least','value_numeric':None,'lower':str(lo.normalize()),'upper':None,'tail':tail.strip()}
 relation='value_with_reported_uncertainty'if re.match(r'^\s*(?:±|\+/-)',tail)else'approximate'if op else'equal'
 return {'relation':relation,'value_numeric':float(lo),'lower':str(lo.normalize()),'upper':str(lo.normalize()),'tail':tail.strip()}
def numeric_key(typ,text):
 n=parse_number(text)
 return(typ,n['relation'],n['lower'],n['upper'])if n else None
def conditions(values):return sorted({norm(x).replace('ºc','°c').replace(' degc','°c')for x in values if x})
def unit_matches(typ,a,b):
 def canon(u):return(u or'').replace('μ','µ').replace('uM','µM').replace(' ','').replace('s-1','s^-1').replace('1/s','s^-1').replace('1/(mM*s)','mM^-1s^-1')
 return canon(a)==canon(b)
