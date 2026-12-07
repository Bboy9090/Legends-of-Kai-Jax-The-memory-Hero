#!/usr/bin/env python3
"""Fail-closed integrity checks for an actual Android emulator screencap.

This verifies PNG structure/CRC, decoded dimensions and IDAT integrity.
It does not claim the captured game screen looks correct.
"""
import argparse
import hashlib
import struct
import sys
import zlib
from pathlib import Path

SIGNATURE = b"\x89PNG\r\n\x1a\n"


def inspect_png(data: bytes) -> dict:
    if not data.startswith(SIGNATURE):
        raise ValueError("Invalid PNG signature")
    pos = len(SIGNATURE)
    width = height = bpp = None
    compressed = bytearray()
    seen_ihdr = seen_iend = False
    while pos < len(data):
        if pos + 12 > len(data):
            raise ValueError("Truncated PNG chunk header")
        length = struct.unpack_from(">I", data, pos)[0]
        tag = data[pos + 4:pos + 8]
        if pos + 12 + length > len(data):
            raise ValueError("Truncated PNG chunk payload")
        payload = data[pos + 8:pos + 8 + length]
        crc = struct.unpack_from(">I", data, pos + 8 + length)[0]
        if (zlib.crc32(tag + payload) & 0xffffffff) != crc:
            raise ValueError("PNG chunk CRC mismatch")
        pos += length + 12
        if not seen_ihdr and tag != b"IHDR":
            raise ValueError("PNG missing leading IHDR")
        if tag == b"IHDR":
            if seen_ihdr or length != 13:
                raise ValueError("Duplicate or invalid PNG IHDR")
            width, height, depth, kind, compression, filtering, interlace = struct.unpack(">IIBBBBB", payload)
            if not (320 <= width <= 10000 and 480 <= height <= 10000):
                raise ValueError("Unexpected emulator screenshot dimensions")
            if depth != 8 or kind not in (2, 6) or (compression, filtering, interlace) != (0, 0, 0):
                raise ValueError("Unsupported PNG pixel representation")
            bpp = 3 if kind == 2 else 4
            seen_ihdr = True
        elif tag == b"IDAT":
            compressed.extend(payload)
        elif tag == b"IEND":
            if length or not compressed or pos != len(data):
                raise ValueError("Invalid PNG terminator")
            seen_iend = True
            break
        elif tag[0] & 0x20 == 0 and tag not in (b"PLTE",):
            raise ValueError("Unexpected critical PNG chunk")
    if not seen_ihdr or not seen_iend:
        raise ValueError("PNG missing mandatory chunks")
    decoder = zlib.decompressobj()
    raw = decoder.decompress(bytes(compressed), (1 + width * bpp) * height + 1)
    raw += decoder.flush()
    if not decoder.eof or decoder.unused_data or len(raw) != (1 + width * bpp) * height:
        raise ValueError("PNG scanline data incomplete or malformed")
    stride = 1 + width * bpp
    for row in range(height):
        if raw[row * stride] > 4:
            raise ValueError("Invalid PNG scanline filter")
    return {"width": width, "height": height, "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(), "structure": "valid",
            "visual_correctness": "unverified"}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("image", type=Path)
    args = parser.parse_args()
    try:
        result = inspect_png(args.image.read_bytes())
    except (OSError, ValueError, zlib.error, struct.error) as exc:
        print(f"SCREENSHOT_INTEGRITY_FAIL: {exc}", file=sys.stderr)
        return 1
    for name, value in result.items():
        print(f"SCREENSHOT_{name.upper()}={value}")
    print("SCREENSHOT_INTEGRITY_PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
