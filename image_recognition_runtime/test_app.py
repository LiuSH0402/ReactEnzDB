import io,unittest
from PIL import Image
from rdkit import Chem
from app import canonical_result,recognize,RecognitionError

class RecognitionValidationTest(unittest.TestCase):
    def test_canonical_output_preserves_stereochemistry_and_requires_review(self):
        original='C[C@H](O)C(=O)O';result=canonical_result(original)
        self.assertEqual(result['smiles'],Chem.MolToSmiles(Chem.MolFromSmiles(original),isomericSmiles=True))
        self.assertTrue(result['needs_review'])
        self.assertIsNotNone(Chem.MolFromMolBlock(result['molblock']))
    def test_invalid_wildcard_and_multiple_structures_are_rejected(self):
        for smiles in ['', 'C1(', '*CC', 'CC.O']:
            with self.subTest(smiles=smiles),self.assertRaises(RecognitionError):canonical_result(smiles)
    def test_corrupt_images_are_rejected_without_starting_model(self):
        with self.assertRaises(RecognitionError) as result:recognize(b'not an image')
        self.assertEqual(result.exception.status,415)
    def test_blank_and_oversized_images_are_rejected_without_model(self):
        for size in [(100,100),(4097,40)]:
            out=io.BytesIO();Image.new('RGB',size,'white').save(out,format='PNG')
            with self.subTest(size=size),self.assertRaises(RecognitionError):recognize(out.getvalue())
if __name__=='__main__':unittest.main()
