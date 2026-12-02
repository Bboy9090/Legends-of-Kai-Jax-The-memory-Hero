#!/usr/bin/env python3
"""Inspect a real emulator PNG for obvious blank/solid frames, without claiming gameplay QA.

This is a conservative *screen-content smoke test*: it verifies the presence of
visually varied pixels. It cannot prove the correct scene, character art, or
playability. The test operates on screenshot bytes, not mocked app responses.
"""
import argparse
import collections
import importlib.util
import math
import sys
import zlib
from pathlib import Path

VERIFY_PATH = Path(__file__).with_name("ci-verify-emulator-png.py")
spec = importlib.util.spec_from_file_location("kaijax_pngverify", VERIFY_PATH)
verifier = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verifier)

SHADES = " .:-=+*#%@"


def frame_content(data: bytes) -> dict:
    meta = verifier.inspect_png(data)
    width, height = meta["width"], meta["height"]
    # The emulator uses 1080x2340. Reject unexpectedly giant images before
    # reconstructing every scanline to avoid runaway runtime/memory.
    if width * height > 12_000_000:
        raise ValueError("Screenshot exceeds 12-megapixel content test ceiling")

    pos = len(verifier.SIGNATURE)
    kind = None
    chunks = []
    while pos < len(data):
        length = int.from_bytes(data[pos:pos + 4], "big")
        tag = data[pos + 4:pos + 8]
        payload = data[pos + 8:pos + 8 + length]
        if tag == b"IHDR":
            kind = payload[9]
        elif tag == b"IDAT":
            chunks.append(payload)
        pos += length + 12

    bpp = 3 if kind == 2 else 4
    row_bytes = width * bpp
    raw = zlib.decompress(b"".join(chunks))
    expected = height * (row_bytes + 1)
    if len(raw) != expected:
        raise ValueError("Decoded PNG has unexpected scanline length")

    xstride = max(1, width // 100)
    ystride = max(1, height // 100)
    # Quantization prevents antialiasing/noise from making black screens look
    # richly varied. Every sampled pixel is scored; not just one hero region.
    colors = collections.Counter()
    min_luma, max_luma = 255, 0
    row_preview = []
    prev = bytearray(row_bytes)
    for y in range(height):
        idx = y * (row_bytes + 1)
        filter_type = raw[idx]
        row = bytearray(raw[idx + 1:idx + 1 + row_bytes])
        if filter_type != 0:
            for i in range(row_bytes):
                left = row[i - bpp] if i >= bpp else 0
                above = prev[i]
                upper_left = prev[i - bpp] if i >= bpp else 0
                if filter_type == 1:
                    predictor = left
                elif filter_type == 2:
                    predictor = above
                elif filter_type == 3:
                    predictor = (left + above) // 2
                elif filter_type == 4:
                    p = left + above - upper_left
                    a, b, c = abs(p - left), abs(p - above), abs(p - upper_left)
                    predictor = left if a <= b and a <= c else above if b <= c else upper_left
                else:
                    raise ValueError(f"Unsupported PNG filter {filter_type}")
                row[i] = (row[i] + predictor) & 255

        if y % ystride == 0:
            samples = []
            for x in range(0, width, xstride):
                i = x * bpp
                r, g, b = row[i], row[i + 1], row[i + 2]
                colors[(r >> 5, g >> 5, b >> 5)] += 1
                lum = (54 * r + 183 * g + 19 * b) // 256
                min_luma = min(min_luma, lum)
                max_luma = max(max_luma, lum)
                samples.append(SHADES[min(len(SHADES) - 1, lum * len(SHADES) // 256)])
            # Text-only coarse preview for context, not a visual-certification substitute.
            if (y // ystride) % 5 == 0:
                row_preview.append("".join(samples[::4]))
        prev = row

    total = sum(colors.values())
    if not total:
        raise ValueError("No decoded screen samples")
    dominant_fraction = colors.most_common(1)[0][1] / total
    non_dominant = 1.0 - dominant_fraction
    result = {
        "sampled_pixels": total,
        "quantized_color_buckets": len(colors),
        "dominant_fraction": round(dominant_fraction, 6),
        "luminance_span": max_luma - min_luma,
        "preview": row_preview,
        "classification": "nonuniform" if len(colors) >= 2 and non_dominant >= 0.003 else "uniform_or_nearly_blank",
    }
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("png", type=Path)
    args = parser.parse_args()
    try:
        result = frame_content(args.png.read_bytes())
    except (OSError, ValueError, zlib.error) as error:
        print(f"SCREEN_CONTENT_INVALID: {error}", file=sys.stderr)
        return 1
    for key in ("sampled_pixels", "quantized_color_buckets", "dominant_fraction", "luminance_span", "classification"):
        print(f"SCREEN_CONTENT_{key.upper()}={result[key]}")
    print("SCREEN_CONTENT_ASCII_PREVIEW_BEGIN")
    print("\n".join(result["preview"][:24]))
    print("SCREEN_CONTENT_ASCII_PREVIEW_END")
    if result["classification"] != "nonuniform":
        print("SCREEN_CONTENT_FAIL: captured frame is blank or nearly uniform; no gameplay claim", file=sys.stderr)
        return 1
    print("SCREEN_CONTENT_NONUNIFORM_PASS")
    print("SCREEN_CONTENT_GAMEPLAY_QUALIFIED=false")
    print("SCREEN_CONTENT_VISUAL_CORRECTNESS_QUALIFIED=false")
    return 0


if __name__ == "__main__":
    sys.exit(main())
