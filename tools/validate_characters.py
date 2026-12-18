#!/usr/bin/env python3
"""Validate the retained character data contract and source identity references.

This is a legacy data/metadata check, not a runtime, artwork or canon approval
gate. CURRENT_STATE.md and the Beast-Kin authority supersede this historical
JSON's physical-tail and silhouette language for the active game.
"""

import json
import re
import sys
from pathlib import Path

import jsonschema

ROOT = Path(__file__).resolve().parents[1]
SPEC_PATH = Path("data/kai_jax.character.json")
SCHEMA_PATH = Path("schemas/character.schema.json")
ART_PATH = Path("specs/primary/character_art_spec.json")
COMBAT_SOURCE = Path("apps/web/src/lib/characters.ts")
DESIGN_SOURCE = Path("apps/web/src/data/characterDesigns.ts")
HEX_COLOR = re.compile(r"#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?|#[0-9a-fA-F]{3}")
COLOR_FIELDS = ("primaryColor", "accentColor", "secondaryColor", "webbingColor")
DECLARED_ID = re.compile(r"^\s+id\s*:\s*([\"'])([A-Za-z0-9_-]+)\1", re.MULTILINE)


def load_json(root, path):
    return json.loads((root / path).read_text(encoding="utf-8"))


def normalize_id(identifier):
    # The same historical identity uses kai_jax, kaijax and kai-jax in the
    # three existing source formats. Do not conflate it with Kai or Jax.
    return identifier.lower().replace("_", "").replace("-", "")


def check_spec(root):
    spec = load_json(root, SPEC_PATH)
    schema = load_json(root, SCHEMA_PATH)
    jsonschema.Draft7Validator.check_schema(schema)
    jsonschema.Draft7Validator(schema).validate(spec)

    # The schema constrains individual count values but cannot express these
    # cross-field relationships. They belong to this retained data only.
    count = spec["anatomy"]["tail_count"]
    rig_count = spec["rigging"]["extra_bones"]["tails"]["count"]
    if rig_count != count:
        raise ValueError(f"Legacy anatomy/rig tail-count mismatch: {count} != {rig_count}")
    final_count = spec["evolution"]["final_tail_count"]
    indices = [role["index"] for role in spec["tail_roles"]]
    if indices != list(range(1, final_count + 1)):
        raise ValueError("Legacy tail role indices must be complete, unique and ordered")
    if not spec["evolution"]["starting_tail_count"] <= count <= final_count:
        raise ValueError("Legacy anatomy tail count is outside its declared progression")

    print(f"PASS legacy character data/schema: {spec['character_id']}")
    return spec


def check_source_ids(root, spec):
    expected = normalize_id(spec["character_id"])
    for path in (COMBAT_SOURCE, DESIGN_SOURCE):
        content = (root / path).read_text(encoding="utf-8")
        ids = {normalize_id(identity) for _, identity in DECLARED_ID.findall(content)}
        if expected not in ids:
            raise ValueError(f"Missing declared identity {spec['character_id']} in {path}")
        print(f"PASS static identity reference: {path}")


def validate_colors(appearance, source, required=()):
    for field in required:
        if not appearance.get(field):
            raise ValueError(f"Missing {source}.{field}")
    for field in COLOR_FIELDS:
        if field in appearance:
            value = appearance[field]
            if not isinstance(value, str) or (value != "" and not HEX_COLOR.fullmatch(value)):
                raise ValueError(f"Invalid hex color in {source}.{field}: {value!r}")
    if "eyeColors" in appearance:
        eyes = appearance["eyeColors"]
        if not isinstance(eyes, list) or not all(
            isinstance(color, str) and HEX_COLOR.fullmatch(color) for color in eyes
        ):
            raise ValueError(f"Invalid hex eye color in {source}.eyeColors")


def check_art_identity(root, spec):
    expected = normalize_id(spec["character_id"])
    art = load_json(root, ART_PATH)
    matches = [
        char for char in art["characters"]
        if normalize_id(char["id"]) == expected
    ]
    if len(matches) != 1:
        raise ValueError(f"Expected one legacy art identity for {spec['character_id']}; got {len(matches)}")
    art_char = matches[0]
    validate_colors(art_char, ART_PATH, required=("primaryColor", "accentColor"))
    print(f"PASS legacy art identity and color format: {art_char['id']}")

    # This single-character record contains no appearance palette. Do not
    # manufacture equality by comparing two missing values or assume that an
    # older art spec governs the approved contemporary design.
    appearance = spec.get("appearance")
    shared = (
        [field for field in COLOR_FIELDS if appearance.get(field) and art_char.get(field)]
        if isinstance(appearance, dict) else []
    )
    if isinstance(appearance, dict):
        validate_colors(appearance, SPEC_PATH)
    elif appearance is not None:
        raise ValueError("Invalid legacy appearance object")
    for field in shared:
        if appearance[field].lower() != art_char[field].lower():
            raise ValueError(f"Legacy shared color mismatch: {field}")
    if shared:
        print(f"PASS comparison of declared shared legacy palette fields: {', '.join(shared)}")
    else:
        print("NOT APPLICABLE: legacy character record has no shared appearance palette; no color-parity claim.")


def main(root=ROOT):
    print("Legends of Kai-Jax: The Memory Hero — retained character metadata checks")
    print("LIMITATION: historical schema/spec is not the active Beast-Kin visual canon or a gameplay qualification.")
    try:
        spec = check_spec(root)
        check_source_ids(root, spec)
        check_art_identity(root, spec)
    except (OSError, ValueError, KeyError, TypeError, AttributeError,
            jsonschema.exceptions.ValidationError, jsonschema.exceptions.SchemaError) as error:
        print(f"FAIL legacy character check: {error}", file=sys.stderr)
        return 1
    print("PASS retained character metadata checks (source-only; no runtime or visual equivalence claim)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
