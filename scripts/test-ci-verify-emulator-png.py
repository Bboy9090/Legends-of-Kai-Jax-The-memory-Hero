import struct
import unittest
import zlib

from pathlib import Path
import importlib.util

spec = importlib.util.spec_from_file_location("pngcheck", Path(__file__).with_name("ci-verify-emulator-png.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def chunk(tag, payload):
    return (struct.pack(">I", len(payload)) + tag + payload
            + struct.pack(">I", zlib.crc32(tag + payload) & 0xffffffff))


def valid_png():
    w, h = 320, 480
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    pixels = (b"\x00" + b"\x11\x22\x33\xff" * w) * h
    return (module.SIGNATURE + chunk(b"IHDR", ihdr)
            + chunk(b"IDAT", zlib.compress(pixels)) + chunk(b"IEND", b""))


class ScreenshotIntegrityTests(unittest.TestCase):
    def test_complete_png(self):
        self.assertEqual(module.inspect_png(valid_png())["structure"], "valid")

    def test_truncation_rejected(self):
        with self.assertRaises(ValueError):
            module.inspect_png(valid_png()[:-4])

    def test_modified_crc_rejected(self):
        png = bytearray(valid_png())
        png[20] ^= 1
        with self.assertRaises(ValueError):
            module.inspect_png(bytes(png))

    def test_bad_dimensions_rejected(self):
        bad = module.SIGNATURE + chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 6, 0, 0, 0))
        bad += chunk(b"IDAT", zlib.compress(b"\x00\x00\x00\x00\xff")) + chunk(b"IEND", b"")
        with self.assertRaises(ValueError):
            module.inspect_png(bad)

    def test_incomplete_idat_rejected(self):
        png = module.SIGNATURE + chunk(b"IHDR", struct.pack(">IIBBBBB", 320, 480, 8, 6, 0, 0, 0))
        png += chunk(b"IDAT", zlib.compress(b"wrong")) + chunk(b"IEND", b"")
        with self.assertRaises(ValueError):
            module.inspect_png(png)


if __name__ == "__main__":
    unittest.main()
