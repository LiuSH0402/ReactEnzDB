import unittest
from processing.kinetics.scientific_keys import scientific_key
from processing.expression_release import public_row


class ReleaseTests(unittest.TestCase):
    def test_field_projection(self):
        row = {"confidence": 1, "candidate_id": "example", "expression_time_text": ""}
        self.assertEqual(public_row("experimental_expression_candidates", row),
                         {"candidate_id": "example", "expression_time_text": ""})
        self.assertIn("confidence", row)
        self.assertEqual(public_row("experimental_expression_qc_flags",
            {"flag_code": "LOW_CONFIDENCE", "details_json": "omitted"}),
            {"flag_code": "SOURCE_TEXT_REVIEW_RECOMMENDED", "details_json": "{}"})

    def test_same_measurement_units(self):
        row = dict(parameter_type="km", unit="mM", value_lower="1", value_upper=None,
                   biopart_id="synthetic", value_relation="=", subject_name="fixture",
                   conditions=[], assay_forms=[], pmids=["A"])
        self.assertEqual(scientific_key(row), scientific_key(dict(row, unit="M", value_lower="0.001")))
        self.assertNotEqual(scientific_key(row), scientific_key(dict(row, pmids=["B"])))
