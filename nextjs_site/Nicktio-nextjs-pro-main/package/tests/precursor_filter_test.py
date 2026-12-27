import importlib.util
from pathlib import Path
import unittest
p=Path(__file__).resolve().parents[1]/'scripts/filter_precursor_predictions.py'
spec=importlib.util.spec_from_file_location('quality_gate',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class FilterTests(unittest.TestCase):
 def run_filter(self,target,smiles):
  rows=[{'rank':i+1,'precursor_smiles':s,'score':0.9-i/10}for i,s in enumerate(smiles)]
  return m.filter_predictions({'target_smiles':target,'predictions':rows}),rows
 def test_readretro_no_op_and_atom_mapping_and_protonation(self):
  data,rows=self.run_filter('CC(=O)C(=O)O',['CC(=O)C(=O)O','CC(=O)C(=O)[O-]','CC(=O)O'])
  self.assertEqual(data['predictions'],[rows[2]])
  self.assertEqual(data['prediction_filter']['raw_predictions'],rows)
  self.assertEqual(data['prediction_filter']['excluded'][0]['reason'],'unchanged_target')
 def test_duplicate_sets_independent_of_fragment_order(self):
  data,rows=self.run_filter('CC=O',['CCO.O','O.OCC','CC(' ,'*C','CC=O.O'])
  self.assertEqual(data['predictions'],[rows[0]])
  self.assertEqual([x['reason']for x in data['prediction_filter']['excluded']],['duplicate_precursor_set','invalid_or_incomplete_structure','invalid_or_incomplete_structure','unchanged_target'])
 def test_stereochemistry_retained_and_target_identity_not_string_equality(self):
  data,rows=self.run_filter('C[C@H](O)C(=O)O',['C[C@@H](O)C(=O)O','C[C@H](O)C(=O)O'])
  self.assertEqual(data['predictions'],[rows[0]])
  self.assertEqual(m.structure_key('[CH3:1][CH2:2][OH:3]'),m.structure_key('OCC'))
 def test_empty_and_all_rejected_do_not_invent_a_result(self):
  data,_=self.run_filter('CCO',['OCC'])
  self.assertEqual(data['predictions'],[])
  self.assertEqual(data['prediction_filter']['returned_count'],0)
  with self.assertRaises(ValueError):m.filter_predictions({'target_smiles':'CC(','predictions':[]})

if __name__=='__main__':unittest.main()
