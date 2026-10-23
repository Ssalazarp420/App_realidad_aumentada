#!/usr/bin/env python3
"""
Genera las texturas del centro anclado (como el "Center" de Halo AR):

- center.png: disco azul con borde blanco y una cruz blanca al centro.
- plane-dots.png: un punto blanco por baldosa; se repite sobre los planos
  detectados para dibujar la "base" punteada.

Uso:
    python3 scripts/generate-center-textures.py

Salida (PNG RGBA):
    assets/images/center.png      256x256 px
    assets/images/plane-dots.png   64x64 px
"""

import math
import struct
import zlib
from pathlib import Path

FEATHER = 0.012  # suavizado del borde, relativo al tamaño
BLUE = (19, 212, 255)
WHITE = (255, 255, 255)

ROOT = Path(__file__).resolve().parent.parent


def coverage(d, inner, outer):
    """Opacidad 0..1 de un anillo entre `inner` y `outer`, con borde suave."""
    a = min(1.0, max(0.0, (d - inner) / FEATHER + 0.5)) if inner > 0 else 1.0
    b = min(1.0, max(0.0, (outer - d) / FEATHER + 0.5))
    return a * b


def bar(v, half_width):
    """Opacidad 0..1 de una franja de ancho 2·half_width centrada en 0."""
    return min(1.0, max(0.0, (half_width - abs(v)) / FEATHER + 0.5))


def write_png(path, size, pixel):
    rows = []
    for py in range(size):
        row = bytearray(b"\x00")
        for px in range(size):
            x = (px + 0.5) / size - 0.5
            y = (py + 0.5) / size - 0.5
            row += bytes(pixel(x, y))
        rows.append(bytes(row))

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(b"".join(rows), 9))
    png += chunk(b"IEND", b"")
    path.write_bytes(png)
    print(f"{path.relative_to(ROOT)}  {size}x{size}px")


def center_pixel(x, y):
    d = math.hypot(x, y)
    disk = coverage(d, 0, 0.47)
    border = coverage(d, 0.40, 0.47)
    cross = max(bar(x, 0.025), bar(y, 0.025)) * coverage(d, 0, 0.16)
    white = max(border, cross)
    rgb = [round(w * white + b * (1 - white)) for w, b in zip(WHITE, BLUE)]
    return (*rgb, round(disk * 240))


def dots_pixel(x, y):
    alpha = coverage(math.hypot(x, y), 0, 0.14)
    return (*WHITE, round(alpha * 200))


def main():
    write_png(ROOT / "assets/images/center.png", 256, center_pixel)
    write_png(ROOT / "assets/images/plane-dots.png", 64, dots_pixel)


if __name__ == "__main__":
    main()
