"""Look up verified single-step BioG2G results for a supported metabolite."""
import json
import sys
from pathlib import Path

from rdkit import Chem, RDLogger
from rdkit.Chem.MolStandardize import rdMolStandardize

RDLogger.DisableLog("rdApp.error")
INDEX = Path(__file__).parent / "data" / "biog2g-predictions.json"


def target_key(smiles):
    if not isinstance(smiles, str):
        return None
    smiles = smiles.strip()
    if not 1 <= len(smiles) <= 2000 or any(c.isspace() for c in smiles):
        return None
    params = Chem.SmilesParserParams()
    params.allowCXSMILES = False
    params.parseName = False
    mol = Chem.MolFromSmiles(smiles, params)
    if mol is None or len(Chem.GetMolFrags(mol)) != 1:
        return None
    for atom in mol.GetAtoms():
        atom.SetAtomMapNum(0)
    neutral = rdMolStandardize.Uncharger().uncharge(mol)
    return Chem.MolToSmiles(neutral, isomericSmiles=True)


def lookup(target, limit, catalog):
    key = target_key(target)
    if key is None:
        return {"status": 400, "error": "Enter one valid molecular structure as SMILES."}
    item = catalog["targets"].get(key)
    if item is None:
        return {"status": 422, "error": "This structure is outside the supported metabolite list. Check the structure and its stereochemistry."}
    return {
        "status": 200, "tool": "biog2g", "mode": "verified_precomputed_single_step",
        "target_smiles": key, "target_name": item["name"],
        "note": "Precomputed with the BioG2G checkpoint for the displayed target structure. Candidate precursors require experimental validation.",
        "predictions": [{"rank": i, "precursor_smiles": s, "score": None}
                        for i, s in enumerate(item["precursors"][:limit], start=1)],
    }


if __name__ == "__main__":
    request = json.loads(sys.argv[1])
    count = request.get("topK", 5)
    if type(count) is not int or not 1 <= count <= 10:
        print(json.dumps({"status": 400, "error": "Choose between 1 and 10 precursor sets."}))
    else:
        print(json.dumps(lookup(request.get("target"), count, json.loads(INDEX.read_text(encoding="utf-8")))))
