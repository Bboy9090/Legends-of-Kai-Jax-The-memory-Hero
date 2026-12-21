#!/usr/bin/env python3
"""Source-only validation of retained character metadata and story configuration.

This verifies required files, schema conformance, declared identities, and
embedded legacy governance declarations when present. It does not attempt
to qualify runtime behavior, the active Beast-Kin canon, external governance,
target platforms, or release readiness.
"""

import sys
from pathlib import Path

import jsonschema

if __package__:
    from . import validate_characters as character_checks
else:
    import validate_characters as character_checks


ROOT = Path(__file__).resolve().parents[1]
STORY_SCHEMA = Path("schemas/story_mode.schema.json")
STORY_DIRECTORY = Path("data/story_mode")
REQUIRED_STORY_CONFIG = STORY_DIRECTORY / "roaring_city.json"

CHECK_ERRORS = (
    OSError,
    ValueError,
    KeyError,
    TypeError,
    AttributeError,
    jsonschema.exceptions.ValidationError,
    jsonschema.exceptions.SchemaError,
)


def validate_character_metadata(root):
    result = character_checks.main(root)
    if result != 0:
        raise ValueError("Retained character metadata gate failed; see preceding diagnostics")
    return True


def validate_story_schema(root):
    """Validate all retained concrete configurations, not merely a synthetic fixture."""
    schema = character_checks.load_json(root, STORY_SCHEMA)
    jsonschema.Draft7Validator.check_schema(schema)
    validator = jsonschema.Draft7Validator(schema)
    # Require the currently tracked configuration so an empty or partial data
    # directory cannot turn the story gate green.
    if not (root / REQUIRED_STORY_CONFIG).is_file():
        raise FileNotFoundError(f"Required story config not found: {REQUIRED_STORY_CONFIG}")
    for path in sorted((root / STORY_DIRECTORY).glob("*.json")):
        relative = path.relative_to(root)
        instance = character_checks.load_json(root, relative)
        try:
            validator.validate(instance)
        except jsonschema.exceptions.ValidationError as error:
            raise ValueError(f"{relative}: {error.message}") from error
        print(f"PASS story schema conformance: {relative}")
    return True


def check_constraints(root):
    """Check embedded legacy governance metadata if present; None means N/A."""
    spec = character_checks.load_json(root, character_checks.SPEC_PATH)
    if not isinstance(spec, dict):
        raise ValueError("Expected object for legacy character spec")
    metadata = spec.get("metadata", {})
    if not isinstance(metadata, dict):
        raise ValueError("Expected object for legacy metadata")
    if "constraints" not in metadata and "designPrinciples" not in spec:
        print("NOT APPLICABLE: retained single-character data has no embedded legacy governance declarations.")
        print("External governance has not been verified by this source-metadata check.")
        return None

    required_constraints = (
        "unifiedCore", "pcFirst", "noLogicDivergence", "mustValidate",
    )
    required_principles = (
        "silhouetteFirst", "layeredRendering", "lodStrategy", "pcFirst",
        "deterministicBehavior", "noPlaceholderLogic",
    )
    constraints = metadata.get("constraints")
    principles = spec.get("designPrinciples")
    if not isinstance(constraints, dict) or not isinstance(principles, dict):
        raise ValueError("Incomplete or invalid embedded legacy governance declarations")
    invalid = [key for key in required_constraints if constraints.get(key) is not True]
    missing = [key for key in required_principles if key not in principles]
    if invalid or missing:
        raise ValueError(f"Invalid legacy declarations: constraints={invalid}, principles={missing}")
    print("PASS embedded legacy governance declaration shape/values (not enforcement)")
    return True


def main(root=ROOT):
    print("Legends of Kai-Jax: The Memory Hero — retained source data validation")
    checks = (
        ("Retained character metadata", validate_character_metadata),
        ("Retained story config schema conformance", validate_story_schema),
        ("Embedded legacy governance declarations", check_constraints),
    )
    results = []
    for title, check in checks:
        try:
            result = check(root)
        except CHECK_ERRORS as error:
            print(f"FAIL {title}: {error}", file=sys.stderr)
            result = False
        results.append((title, result))

    print("\nVALIDATION SUMMARY")
    for title, result in results:
        status = "PASS" if result is True else "NOT APPLICABLE" if result is None else "FAIL"
        print(f"{title}: {status}")

    failed = sum(result is False for _, result in results)
    passed = sum(result is True for _, result in results)
    not_applicable = sum(result is None for _, result in results)
    print(f"Source checks: {passed} passed, {failed} failed, {not_applicable} not applicable")
    print("No claim of gameplay, deterministic behavior, platform readiness, active canon, or absence of placeholders.")
    return int(failed > 0)


if __name__ == "__main__":
    sys.exit(main())
