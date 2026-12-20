#!/usr/bin/env python3
"""Duration of an MP4 file in seconds, read from its moov/mvhd box. Stdlib only.
  python3 tools/mp4info.py video.mp4   -> prints the duration in seconds
"""
import struct, sys

SHORTS_MAX = 180   # YouTube counts a video as a Short up to 3 minutes; longer ones are normal videos


def _boxes(f, end):
    while f.tell() + 8 <= end:
        start = f.tell()
        size, kind = struct.unpack('>I4s', f.read(8))
        if size == 1: size = struct.unpack('>Q', f.read(8))[0]
        elif size == 0: size = end - start
        if size < 8: return
        yield kind, start, size, f.tell()
        f.seek(start + size)


def duration(path):
    """Seconds, or None if the file has no readable mvhd box."""
    with open(path, 'rb') as f:
        f.seek(0, 2); end = f.tell(); f.seek(0)
        for kind, start, size, body in _boxes(f, end):
            if kind != b'moov': continue
            f.seek(body)
            for k2, s2, z2, b2 in _boxes(f, start + size):
                if k2 != b'mvhd': continue
                f.seek(b2); ver = f.read(4)[0]
                if ver == 1:
                    f.seek(b2 + 20); scale, dur = struct.unpack('>IQ', f.read(12))
                else:
                    f.seek(b2 + 12); scale, dur = struct.unpack('>II', f.read(8))
                return dur / scale if scale else None
    return None


def is_short(path):
    d = duration(path)
    return d is None or d <= SHORTS_MAX


if __name__ == '__main__':
    print(duration(sys.argv[1]))
