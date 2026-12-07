#!/usr/bin/env python3
"""Verify *observed* Android accessibility hierarchy for Kai-Jax screens.

Passing means the specified text was present in the real Android UI dump.
It does not establish WebGL rendering, interactive gameplay or visual fidelity.
"""
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

EXPECTED = {
    "title": ("Begin Legends of Kai-Jax", "The Memory Hero"),
    "menu": ("CONTINUE", "TRAINING"),
    "training": ("TRAINING MODE - IMMORTAL",),
}

def visible_labels(path):
    tree = ET.parse(path)
    root = tree.getroot()
    labels = []
    for node in root.iter("node"):
        if node.attrib.get("visible-to-user", "true") == "false":
            continue
        for attribute in ("text", "content-desc"):
            value = node.attrib.get(attribute, "").strip()
            if value:
                labels.append(value)
    return labels

def validate(screen, labels):
    if screen not in EXPECTED:
        raise ValueError("unknown screen")
    observed = "\n".join(labels).casefold()
    missing = [text for text in EXPECTED[screen] if text.casefold() not in observed]
    return missing

def self_test():
    assert not validate("title", ["Begin Legends of Kai-Jax", "The Memory Hero"])
    assert not validate("menu", ["CONTINUE", "TRAINING"])
    assert not validate("training", ["TRAINING MODE - IMMORTAL"])
    assert validate("training", ["CONTINUE", "TRAINING"])
    assert validate("title", ["Android System UI"])
    assert validate("menu", ["CONTINUE"])
    try:
        validate("other", ["TRAINING"])
    except ValueError:
        pass
    else:
        raise AssertionError("unsupported screen accepted")
    # Actual XML parser, not just string matching.
    import tempfile
    with tempfile.TemporaryDirectory() as folder:
        valid = Path(folder) / "valid.xml"
        valid.write_text('<hierarchy><node text="Begin Legends of Kai-Jax" content-desc="" /><node text="The Memory Hero"/></hierarchy>')
        assert not validate("title", visible_labels(valid))
        invalid = Path(folder) / "invalid.xml"
        invalid.write_text('<hierarchy><node text="Begin Legends of Kai-Jax" visible-to-user="false"/></hierarchy>')
        assert validate("title", visible_labels(invalid))
    print("ANDROID_HIERARCHY_ASSERTION_SELF_TEST_PASS")

def main():
    if len(sys.argv) == 2 and sys.argv[1] == "--self-test":
        self_test()
        return 0
    if len(sys.argv) != 3 or sys.argv[1] not in EXPECTED:
        print("Usage: ci-android-ui-hierarchy.py {title|menu|training} dump.xml", file=sys.stderr)
        return 64
    screen, filename = sys.argv[1:]
    try:
        labels = visible_labels(filename)
        missing = validate(screen, labels)
    except (ET.ParseError, OSError, ValueError) as error:
        print(f"ANDROID_UI_{screen.upper()}_BLOCKED: invalid Android UI hierarchy: {error}", file=sys.stderr)
        return 65
    print(f"ANDROID_UI_{screen.upper()}_OBSERVED_LABELS={len(labels)}")
    for item in labels[:35]:
        print(f"ANDROID_UI_OBSERVED={item[:160]}")
    if missing:
        print(f"ANDROID_UI_{screen.upper()}_UNVERIFIED: missing accessible labels: {missing!r}", file=sys.stderr)
        return 66
    print(f"ANDROID_UI_{screen.upper()}_ACCESSIBILITY_PASS")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
