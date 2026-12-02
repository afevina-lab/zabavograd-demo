#!/usr/bin/env python3
"""Fast, offline checks for the familiarity import calculations and batching."""
import importlib.util
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "import-familiarity.py"
SPEC = importlib.util.spec_from_file_location("import_familiarity", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


class FamiliarityImportTests(unittest.TestCase):
    def test_formula_and_missing_component(self):
        self.assertEqual(MODULE.aoa_part(8.0), 40.0)
        self.assertEqual(MODULE.zipf_part(4.0), 50.0)
        self.assertEqual(MODULE.familiarity(8.0, 4.0), 44.0)
        self.assertEqual(MODULE.aoa_part(0.0), 100.0)
        self.assertEqual(MODULE.aoa_part(18.0), 0.0)
        self.assertEqual(MODULE.zipf_part(9.0), 100.0)
        self.assertIsNone(MODULE.familiarity(8.0, None))

    def test_expanded_aoa_takes_priority_and_norare_fills_gaps(self):
        combined, sources = MODULE.merge_aoa_sources(
            {"дом": 4.5, "река": 6.0}, {"дом": 5.0, "кот": 3.0}
        )
        self.assertEqual(combined, {"дом": 4.5, "река": 6.0, "кот": 3.0})
        self.assertEqual(sources, {"дом": "expanded", "река": "expanded", "кот": "norare"})

    def test_batches_obey_operation_and_request_size_limits(self):
        source_sha = "a" * 64
        operations = [
            {"id": f"word-{index}", "path": "/selection/familiarity",
             "expect": {"exists": False}, "value": {"payload": "я" * 1800}}
            for index in range(120)
        ]
        batches = MODULE._split_operations(operations, source_sha)
        self.assertGreater(len(batches), 1)
        self.assertEqual(sum(map(len, batches)), len(operations))
        for batch in batches:
            self.assertLessEqual(len(batch), 30)
            request = {"version": 1, "mode": "preview", "source_sha256": source_sha, "operations": batch}
            self.assertLessEqual(MODULE._request_bytes(request), 48 * 1024)


if __name__ == "__main__":
    unittest.main()
