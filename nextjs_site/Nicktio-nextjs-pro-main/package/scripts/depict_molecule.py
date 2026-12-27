"""Bounded, deterministic 2D depiction; no inference models or identity normalization."""
import json
import sys
from rdkit import Chem, RDLogger
from rdkit.Chem import rdDepictor
from rdkit.Chem.Draw import rdMolDraw2D

RDLogger.DisableLog('rdApp.*')


def depict(smiles):
    if not isinstance(smiles, str) or not 0 < len(smiles) <= 2000:
        raise ValueError('Unsupported SMILES length')
    params = Chem.SmilesParserParams()
    params.parseName = False
    mol = Chem.MolFromSmiles(smiles, params)
    if mol is None or not 0 < mol.GetNumAtoms() <= 250:
        raise ValueError('Invalid or oversized molecule')
    # Work on a drawing copy; retain charges, isotopes and specified stereochemistry.
    original = Chem.MolToSmiles(mol, isomericSmiles=True)
    drawing = Chem.Mol(mol)
    for atom in drawing.GetAtoms():
        atom.SetAtomMapNum(0)
    rdDepictor.Compute2DCoords(drawing)
    drawer = rdMolDraw2D.MolDraw2DSVG(320, 180)
    options = drawer.drawOptions()
    options.padding = 0.12
    options.minFontSize = 12
    options.maxFontSize = 20
    options.bondLineWidth = 1.7
    options.clearBackground = True
    rdMolDraw2D.PrepareAndDrawMolecule(drawer, drawing)
    drawer.FinishDrawing()
    assert Chem.MolToSmiles(mol, isomericSmiles=True) == original
    return drawer.GetDrawingText()


if __name__ == '__main__':
    try:
        print(json.dumps({'svg': depict(sys.argv[1])}))
    except (ValueError, RuntimeError):
        print(json.dumps({'error': 'Structure diagram unavailable for this SMILES.'}))
