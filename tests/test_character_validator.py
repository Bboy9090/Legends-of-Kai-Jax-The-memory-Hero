#!/usr/bin/env python3
"""Fail-closed regression tests for the retained character metadata validator."""

import contextlib
import io
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

# Support running this focused script from any working directory.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import validate_characters as gate  # noqa: E402


class CharacterValidatorTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        # Use the committed source/data shape; mutations remain test-only.
        for path in (gate.SPEC_PATH, gate.SCHEMA_PATH, gate.ART_PATH,
                     gate.COMBAT_SOURCE, gate.DESIGN_SOURCE):
            destination = self.root / path
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(gate.ROOT / path, destination)

    def mutate_json(self, path, mutation):
        file = self.root / path
        payload = json.loads(file.read_text())
        mutation(payload)
        file.write_text(json.dumps(payload))

    def run_gate(self):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = gate.main(self.root)
        return code, out.getvalue(), err.getvalue()

    def assert_failure(self, contains):
        code, stdout, stderr = self.run_gate()
        self.assertNotEqual(code, 0, stdout)
        self.assertIn(contains, stderr)
        self.assertNotIn("PASS retained character metadata checks", stdout)

    def test_retained_spec_positive_and_limitations(self):
        code, out, err = self.run_gate()
        self.assertEqual(code, 0, err)
        self.assertIn("NOT APPLICABLE", out)
        self.assertIn("no runtime or visual equivalence claim", out)

    def test_missing_required_input_fails_closed(self):
        for path in (gate.SPEC_PATH, gate.SCHEMA_PATH, gate.ART_PATH,
                     gate.COMBAT_SOURCE, gate.DESIGN_SOURCE):
            with self.subTest(path=path):
                file = self.root / path
                file.unlink()
                try:
                    self.assert_failure("No such file")
                finally:
                    shutil.copy2(gate.ROOT / path, file)

    def test_bad_evolution_value_rejected(self):
        self.mutate_json(gate.SPEC_PATH, lambda s: s["evolution"].update(skip_unlocks_disallowed=False))
        self.assert_failure("True was expected")

    def test_rig_anatomy_mismatch_rejected(self):
        self.mutate_json(gate.SPEC_PATH, lambda s: s["rigging"]["extra_bones"]["tails"].update(count=8))
        self.assert_failure("anatomy/rig tail-count mismatch")

    def test_duplicate_role_index_rejected(self):
        self.mutate_json(gate.SPEC_PATH, lambda s: s["tail_roles"][1].update(index=1))
        self.assert_failure("complete, unique and ordered")

    def test_missing_declared_id_rejected(self):
        for path in (gate.COMBAT_SOURCE, gate.DESIGN_SOURCE):
            with self.subTest(path=path):
                file = self.root / path
                original = file.read_text()
                # Preserve the literal elsewhere in a comment: it cannot prove
                # existence of a declared character.
                changed = gate.DECLARED_ID.sub(
                    lambda match: match.group(0).replace(match.group(2), "other")
                    if gate.normalize_id(match.group(2)) == "kaijax" else match.group(0),
                    original,
                )
                self.assertNotEqual(changed, original)
                file.write_text(changed + '\n// id: "kaijax"\n')
                try:
                    self.assert_failure("Missing declared identity")
                finally:
                    file.write_text(original)

    def test_missing_art_identity_rejected(self):
        self.mutate_json(gate.ART_PATH, lambda s: s["characters"].pop(0))
        self.assert_failure("Expected one legacy art identity")

    def test_duplicate_art_alias_rejected(self):
        self.mutate_json(gate.ART_PATH, lambda s: s["characters"].append({**s["characters"][0], "id": "kaijax"}))
        self.assert_failure("Expected one legacy art identity")

    def test_bad_art_color_rejected(self):
        self.mutate_json(gate.ART_PATH, lambda s: s["characters"][0].update(primaryColor="invalid"))
        self.assert_failure("Invalid hex color")

    def test_shared_color_disagreement_rejected(self):
        self.mutate_json(gate.SPEC_PATH, lambda s: s.update(appearance={"primaryColor": "#111111"}))
        self.assert_failure("Legacy shared color mismatch")


if __name__ == "__main__":
    unittest.main()
