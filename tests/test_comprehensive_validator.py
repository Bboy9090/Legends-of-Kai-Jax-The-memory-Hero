#!/usr/bin/env python3
"""Verify comprehensive metadata gate reporting and fail-closed source checks."""

import contextlib
import io
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import validate_all as gate  # noqa: E402

character_checks = gate.character_checks
REQUIRED_FILES = (
    character_checks.SPEC_PATH,
    character_checks.SCHEMA_PATH,
    character_checks.ART_PATH,
    character_checks.COMBAT_SOURCE,
    character_checks.DESIGN_SOURCE,
    gate.STORY_SCHEMA,
    gate.REQUIRED_STORY_CONFIG,
)


class ComprehensiveValidatorTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        for path in REQUIRED_FILES:
            destination = self.root / path
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(gate.ROOT / path, destination)

    def run_gate(self):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = gate.main(self.root)
        return code, out.getvalue(), err.getvalue()

    def mutate(self, path, f):
        file = self.root / path
        instance = json.loads(file.read_text())
        f(instance)
        file.write_text(json.dumps(instance))

    def test_truthful_not_applicable_summary(self):
        code, stdout, stderr = self.run_gate()
        self.assertEqual(code, 0, stderr)
        self.assertIn("PASS story schema conformance: data/story_mode/roaring_city.json", stdout)
        self.assertIn("Embedded legacy governance declarations: NOT APPLICABLE", stdout)
        self.assertIn("2 passed, 0 failed, 1 not applicable", stdout)
        self.assertIn("External governance has not been verified", stdout)
        self.assertNotIn("ALL CHECKS PASSED", stdout)
        self.assertNotIn("The codebase meets all acceptance criteria", stdout)

    def test_missing_every_required_source_is_failure(self):
        for path in REQUIRED_FILES:
            with self.subTest(path=path):
                file = self.root / path
                file.unlink()
                try:
                    code, stdout, stderr = self.run_gate()
                    self.assertNotEqual(code, 0, stdout)
                    self.assertIn("FAIL", stderr)
                finally:
                    shutil.copy2(gate.ROOT / path, file)

    def test_invalid_actual_story_config_is_failure(self):
        self.mutate(gate.REQUIRED_STORY_CONFIG, lambda cfg: cfg["districts"][0]["unlock_requirement"].pop("type"))
        code, stdout, stderr = self.run_gate()
        self.assertNotEqual(code, 0, stdout)
        self.assertIn("'type' is a required property", stderr)
        self.assertIn("Retained story config schema conformance: FAIL", stdout)

    def test_invalid_additional_story_config_is_failure(self):
        (self.root / gate.STORY_DIRECTORY / "additional.json").write_text("{}")
        code, stdout, stderr = self.run_gate()
        self.assertNotEqual(code, 0, stdout)
        self.assertIn("additional.json", stderr)

    def test_partial_governance_metadata_not_discarded_as_not_applicable(self):
        self.mutate(character_checks.SPEC_PATH, lambda spec: spec.update(metadata={"constraints": {}}))
        code, stdout, stderr = self.run_gate()
        self.assertNotEqual(code, 0, stdout)
        self.assertIn("Embedded legacy governance declarations: FAIL", stdout)
        self.assertNotIn("Embedded legacy governance declarations: NOT APPLICABLE", stdout)

    def test_valid_governance_declarations_checked_as_metadata_only(self):
        self.mutate(
            character_checks.SPEC_PATH,
            lambda spec: spec.update(
                metadata={"constraints": {
                    "unifiedCore": True, "pcFirst": True, "noLogicDivergence": True, "mustValidate": True,
                }},
                designPrinciples={
                    key: "test declaration" for key in (
                        "silhouetteFirst", "layeredRendering", "lodStrategy", "pcFirst",
                        "deterministicBehavior", "noPlaceholderLogic",
                    )
                },
            ),
        )
        code, stdout, stderr = self.run_gate()
        self.assertEqual(code, 0, stderr)
        self.assertIn("PASS embedded legacy governance declaration shape/values (not enforcement)", stdout)
        self.assertIn("3 passed, 0 failed, 0 not applicable", stdout)
        self.assertIn("No claim of gameplay", stdout)


if __name__ == "__main__":
    unittest.main()
