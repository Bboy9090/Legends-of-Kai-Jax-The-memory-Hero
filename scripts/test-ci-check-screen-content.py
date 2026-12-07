"""Real generated PNG fixtures: positive textured frame and negative blank/corrupt frames."""
import importlib.util
from pathlib import Path
import struct
import unittest
import zlib

spec = importlib.util.spec_from_file_location("screencheck", Path(__file__).with_name("ci-check-screen-content.py"))
screencheck = importlib.util.module_from_spec(spec)
spec.loader.exec_module(screencheck)


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)


def frame(mode):
    w, h = 320, 480
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    rows = []
    for y in range(h):
        pixels = bytearray()
        for x in range(w):
            if mode == "solid":
                pixels.extend((0, 0, 0, 255))
            elif mode == "white":
                pixels.extend((255, 255, 255, 255))
            elif mode == "pattern":
                pixels.extend(((x * 3) % 256, (y * 2) % 256, 128, 255))
            elif mode == "tiny_dot":
                pixels.extend((255, 255, 255, 255) if (x, y) == (100, 100) else (0, 0, 0, 255))
        rows.append(b"\x00" + pixels)
    return (screencheck.verifier.SIGNATURE + chunk(b"IHDR", ihdr)
            + chunk(b"IDAT", zlib.compress(b"".join(rows))) + chunk(b"IEND", b""))


class ScreenContentTests(unittest.TestCase):
    def test_textured_frame_detected(self):
        r = screencheck.frame_content(frame("pattern"))
        self.assertEqual(r["classification"], "nonuniform")
        self.assertGreater(r["quantized_color_buckets"], 2)

    def test_black_blank_detected(self):
        self.assertEqual(screencheck.frame_content(frame("solid"))["classification"], "uniform_or_nearly_blank")

    def test_white_blank_detected(self):
        self.assertEqual(screencheck.frame_content(frame("white"))["classification"], "uniform_or_nearly_blank")

    def test_single_noise_dot_cannot_fake_screen_content(self):
        self.assertEqual(screencheck.frame_content(frame("tiny_dot"))["classification"], "uniform_or_nearly_blank")

    def test_corrupted_source_is_rejected(self):
        p = bytearray(frame("pattern"))
        p[20] ^= 1
        with self.assertRaises(ValueError):
            screencheck.frame_content(bytes(p))


if __name__ == "__main__":
    unittest.main()
