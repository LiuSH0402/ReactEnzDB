"""Quality-gate public single-step output without changing model ranks or scores."""
import json
import sys
from rdkit import Chem, RDLogger
from rdkit.Chem.MolStandardize import rdMolStandardize

RDLogger.DisableLog('rdApp.error')


def structure_key(smiles):
    if not isinstance(smiles, str) or not smiles.strip() or any(c.isspace() for c in smiles.strip()):
        return None
    parser = Chem.SmilesParserParams()
    parser.allowCXSMILES = False
    parser.parseName = False
    mol = Chem.MolFromSmiles(smiles.strip(), parser)
    if mol is None or not mol.GetNumAtoms() or any(a.GetAtomicNum() == 0 for a in mol.GetAtoms()):
        return None
    for atom in mol.GetAtoms():
        atom.SetAtomMapNum(0)
    neutral = rdMolStandardize.Uncharger().uncharge(mol)
    return tuple(sorted(Chem.MolToSmiles(part, isomericSmiles=True) for part in Chem.GetMolFrags(neutral, asMols=True)))


def filter_predictions(payload):
    target = structure_key(payload.get('target_smiles'))
    if target is None or len(target) != 1:
        raise ValueError('Predictor returned an invalid target structure')
    raw = payload.get('predictions')
    if not isinstance(raw, list):
        raise ValueError('Predictor returned no proposal array')
    kept, excluded, seen = [], [], set()
    for proposal in raw:
        key = structure_key(proposal.get('precursor_smiles')) if isinstance(proposal, dict) else None
        reason = ('invalid_or_incomplete_structure' if key is None else
                  'unchanged_target' if target[0] in key else
                  'duplicate_precursor_set' if key in seen else None)
        if reason:
            excluded.append({'rank': proposal.get('rank') if isinstance(proposal, dict) else None, 'reason': reason})
        else:
            seen.add(key)
            kept.append(proposal)
    return {**payload, 'predictions': kept, 'prediction_filter': {
        'version': 'structure-quality-v1', 'raw_count': len(raw), 'returned_count': len(kept),
        'excluded': excluded, 'raw_predictions': raw,
        'stereochemistry_preserved': True, 'model_ranks_and_scores_unchanged': True,
        'normalization': 'atom-map removal and common protonation normalization for identity checks only',
    }}


if __name__ == '__main__':
    print(json.dumps(filter_predictions(json.load(sys.stdin))))
