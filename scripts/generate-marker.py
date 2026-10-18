#!/usr/bin/env python3
"""
Genera el marcador de imagen para ARCore (Augmented Images).

ARCore detecta mejor imágenes con muchos puntos distintivos (esquinas, bordes)
y sin patrones repetidos. Este script dibuja figuras aleatorias superpuestas
con alto contraste, de forma determinista (misma semilla = mismo marcador).

Uso:
    python3 scripts/generate-marker.py

Salidas:
    assets/markers/marker.png        1024 px, el que registra la app.
    docs/marcador-imprimible.png     15 cm de ancho a 300 DPI, para imprimir.

Validar con la herramienta de Google (puntaje recomendado >= 75):
    arcoreimg eval-img --input_image_path=assets/markers/marker.png
"""

import math
import random
import struct
import zlib
from pathlib import Path

SEED = 420
SHAPES = 520
PRINT_WIDTH_CM = 15.0
PRINT_DPI = 300

ROOT = Path(__file__).resolve().parent.parent

PALETTE = [
    (16, 16, 20),
    (32, 138, 239),
    (242, 193, 78),
    (230, 72, 60),
    (76, 175, 80),
    (250, 250, 250),
    (120, 120, 130),
]


def make_shapes(rng):
    """Figuras en coordenadas normalizadas [0, 1] para dibujar a cualquier resolución."""
    shapes = []
    for i in range(SHAPES):
        # Las primeras figuras son grandes (estructura); las siguientes, pequeñas (detalle).
        size = 0.02 + 0.16 * (1 - i / SHAPES) ** 2 * rng.random()
        color = rng.choice(PALETTE)
        kind = rng.choice(["circle", "rect", "triangle", "ring"])
        cx, cy = rng.random(), rng.random()
        angle = rng.random() * math.pi
        shapes.append((kind, cx, cy, size, angle, color))
    return shapes


def inside(kind, x, y, cx, cy, size, angle):
    dx, dy = x - cx, y - cy
    if kind == "circle":
        return dx * dx + dy * dy <= size * size
    if kind == "ring":
        d = dx * dx + dy * dy
        return (size * 0.55) ** 2 <= d <= size * size
    # Rotar el punto al sistema de la figura.
    c, s = math.cos(angle), math.sin(angle)
    rx, ry = dx * c + dy * s, -dx * s + dy * c
    if kind == "rect":
        return abs(rx) <= size and abs(ry) <= size * 0.45
    # triangle
    return ry <= size * 0.6 and ry >= -size * 0.6 and abs(rx) <= (size * 0.6 - ry) * 0.7


def render(size_px, shapes, margin_px=0):
    inner = size_px
    full = inner + 2 * margin_px
    pixels = bytearray(b"\xff" * (full * full * 3))

    def put(px, py, color):
        i = (py * full + px) * 3
        pixels[i : i + 3] = bytes(color)

    for kind, cx, cy, size, angle, color in shapes:
        x0 = max(0, int((cx - size) * inner) - 1)
        x1 = min(inner - 1, int((cx + size) * inner) + 1)
        y0 = max(0, int((cy - size) * inner) - 1)
        y1 = min(inner - 1, int((cy + size) * inner) + 1)
        for py in range(y0, y1 + 1):
            y = (py + 0.5) / inner
            for px in range(x0, x1 + 1):
                x = (px + 0.5) / inner
                if inside(kind, x, y, cx, cy, size, angle):
                    put(px + margin_px, py + margin_px, color)

    # Marco negro: ayuda a ver los bordes al imprimir y agrega esquinas fuertes.
    border = max(4, inner // 64)
    for py in range(inner):
        for px in range(inner):
            if px < border or py < border or px >= inner - border or py >= inner - border:
                put(px + margin_px, py + margin_px, (0, 0, 0))
    return full, pixels


def write_png(path, size_px, pixels, dpi=None):
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    raw = b"".join(
        b"\x00" + bytes(pixels[y * size_px * 3 : (y + 1) * size_px * 3]) for y in range(size_px)
    )
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size_px, size_px, 8, 2, 0, 0, 0))
    if dpi:
        ppm = round(dpi / 0.0254)
        png += chunk(b"pHYs", struct.pack(">IIB", ppm, ppm, 1))
    png += chunk(b"IDAT", zlib.compress(raw, 9))
    png += chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)
    print(f"{path.relative_to(ROOT)}  {size_px}x{size_px}px")


def main():
    shapes = make_shapes(random.Random(SEED))

    size, pixels = render(1024, shapes)
    write_png(ROOT / "assets/markers/marker.png", size, pixels)

    print_px = round(PRINT_WIDTH_CM / 2.54 * PRINT_DPI)
    margin = round(1.0 / 2.54 * PRINT_DPI)  # 1 cm de margen blanco para recortar
    size, pixels = render(print_px, shapes, margin_px=margin)
    write_png(ROOT / "docs/marcador-imprimible.png", size, pixels, dpi=PRINT_DPI)


if __name__ == "__main__":
    main()
