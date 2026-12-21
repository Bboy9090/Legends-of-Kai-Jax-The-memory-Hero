#!/usr/bin/env python3
"""Exercise the story schema with one valid fixture and isolated mutations."""

import json
import sys
from pathlib import Path

import jsonschema

ROOT = Path(__file__).resolve().parents[1]


def validator():
    schema = json.loads((ROOT / "schemas/story_mode.schema.json").read_text())
    jsonschema.Draft7Validator.check_schema(schema)
    return jsonschema.Draft7Validator(schema)


def valid_config():
    # Synthetic test fixture only; no claim of production campaign data.
    return {
        "version": "1.0.0",
        "game_world": {"name": "Test World", "setting": "Test setting"},
        "districts": [
            {
                "id": "test_district",
                "name": "Test District",
                "description": "A test district",
                "unlock_requirement": {"type": "tail_count", "value": 3},
                "traversal_features": {
                    "verticality_enabled": True,
                    "rooftop_access": True,
                    "interior_transitions": True,
                },
                "zones": [
                    {
                        "id": "test_zone",
                        "name": "Test Zone",
                        "zone_type": "safe",
                        "enemy_spawn_enabled": False,
                    }
                ],
            }
        ],
    }


def assert_only_error(config, *, rule, path, property_name=None):
    """Check the specific rule and instance path; unrelated failures never count."""
    errors = list(validator().iter_errors(config))
    if len(errors) != 1:
        raise AssertionError(
            f"Expected exactly one {rule} violation at {path}; got "
            f"{[(e.validator, list(e.absolute_path), e.message) for e in errors]}"
        )
    error = errors[0]
    if error.validator != rule or list(error.absolute_path) != path:
        raise AssertionError(
            f"Expected {rule} at {path}; got {error.validator} "
            f"at {list(error.absolute_path)}: {error.message}"
        )
    if property_name and property_name not in error.message:
        raise AssertionError(f"Wrong offending property: {error.message}")


def test_valid_config():
    validator().validate(valid_config())


def test_committed_story_configs():
    paths = sorted((ROOT / "data/story_mode").glob("*.json"))
    if not paths:
        raise AssertionError("No committed story configurations found")
    story_validator = validator()
    for path in paths:
        story_validator.validate(json.loads(path.read_text()))


def test_missing_type():
    config = valid_config()
    district = config["districts"][0]
    del district["unlock_requirement"]["type"]
    assert_only_error(
        config,
        rule="required",
        path=["districts", 0, "unlock_requirement"],
        property_name="'type'",
    )


def test_missing_value():
    config = valid_config()
    del config["districts"][0]["unlock_requirement"]["value"]
    assert_only_error(
        config,
        rule="required",
        path=["districts", 0, "unlock_requirement"],
        property_name="'value'",
    )


def test_additional_properties():
    config = valid_config()
    config["districts"][0]["unlock_requirement"]["extra_field"] = "invalid"
    assert_only_error(
        config,
        rule="additionalProperties",
        path=["districts", 0, "unlock_requirement"],
        property_name="'extra_field'",
    )


def test_missing_enemy_spawn_flag():
    config = valid_config()
    del config["districts"][0]["zones"][0]["enemy_spawn_enabled"]
    assert_only_error(
        config,
        rule="required",
        path=["districts", 0, "zones", 0],
        property_name="'enemy_spawn_enabled'",
    )


def test_optional_unlock_requirement():
    # A district without an unlock requirement remains supported; if provided,
    # however, the object must be complete.
    config = valid_config()
    del config["districts"][0]["unlock_requirement"]
    validator().validate(config)


def main():
    tests = (
        test_valid_config,
        test_committed_story_configs,
        test_missing_type,
        test_missing_value,
        test_additional_properties,
        test_missing_enemy_spawn_flag,
        test_optional_unlock_requirement,
    )
    failures = 0
    for test in tests:
        try:
            test()
            print(f"PASS {test.__name__}")
        except (AssertionError, ValueError, OSError, jsonschema.exceptions.ValidationError,
                jsonschema.exceptions.SchemaError) as error:
            failures += 1
            print(f"FAIL {test.__name__}: {error}", file=sys.stderr)
    print(f"{len(tests) - failures}/{len(tests)} story-schema checks passed")
    return int(failures > 0)


if __name__ == "__main__":
    sys.exit(main())
