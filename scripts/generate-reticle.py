#!/usr/bin/env python3
"""
Genera la textura de la retícula de colocación: un anillo blanco con borde
suave y un punto central, sobre fondo transparente (PNG RGBA).

Uso:
    python3 scripts/generate-reticle.py

Salida:
    assets/images/reticle.png  256x256 px
"""

import math
import struct
import zlib
from pathlib import Path

SIZE = 256
RING_OUTER = 0.46  # radios relativos al tamaño
RING_INNER = 0.38
DOT = 0.06
FEATHER = 0.012  # suavizado del borde

ROOT = Path(__file__).resolve().parent.parent


def coverage(d, inner, outer):
    """Opacidad 0..1 de un anillo entre `inner` y `outer`, con borde suave."""
    a = min(1.0, max(0.0, (d - inner) / FEATHER + 0.5)) if inner > 0 else 1.0
    b = min(1.0, max(0.0, (outer - d) / FEATHER + 0.5))
    return a * b


def main():
    rows = []
    for py in range(SIZE):
        row = bytearray(b"\x00")
        for px in range(SIZE):
            x = (px + 0.5) / SIZE - 0.5
            y = (py + 0.5) / SIZE - 0.5
            d = math.hypot(x, y)
            alpha = max(coverage(d, RING_INNER, RING_OUTER), coverage(d, 0, DOT))
            row += bytes((255, 255, 255, round(alpha * 235)))
        rows.append(bytes(row))

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(b"".join(rows), 9))
    png += chunk(b"IEND", b"")
    out = ROOT / "assets/images/reticle.png"
    out.write_bytes(png)
    print(f"{out.relative_to(ROOT)}  {SIZE}x{SIZE}px")


if __name__ == "__main__":
    main()
