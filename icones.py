#!/usr/bin/env python3
"""Génère les icônes PNG de l'app (invite de terminal « >_ » blanche sur fond bleu).

Python stdlib seulement : le PNG est écrit à la main (en-tête, IHDR, IDAT compressé par zlib,
IEND). Les traits sont lissés par suréchantillonnage 4×4 : chaque pixel est découpé en 16
points, et sa couleur dépend de la part de points qui tombent dans un trait.

Le fond couvre tout le carré et le dessin reste dans les 60 % du centre : l'icône sert aussi
de « maskable » (Android la découpe en cercle ou en carré arrondi sans rogner le dessin).

Usage : python3 icones.py            simulation (liste ce qui serait écrit)
        python3 icones.py --apply    écrit app/icones/*.png
"""
import struct
import sys
import zlib
from pathlib import Path

FOND = (0x25, 0x63, 0xEB)
TRAIT = (0xFF, 0xFF, 0xFF)
TAILLES = {"icone-192.png": 192, "icone-512.png": 512, "apple-touch-icon.png": 180}
SORTIE = Path(__file__).resolve().parent / "app" / "icones"

# Segments en coordonnées relatives (0 à 1) : le chevron « > » puis le tiret « _ ».
SEGMENTS = [((0.30, 0.34), (0.47, 0.50)), ((0.47, 0.50), (0.30, 0.66)), ((0.54, 0.66), (0.71, 0.66))]
EPAISSEUR = 0.075  # largeur du trait, relative au côté


def distance_segment(px, py, a, b):
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2) ** 0.5


def dessiner(cote):
    rayon = EPAISSEUR / 2
    lignes = []
    for y in range(cote):
        ligne = bytearray([0])  # filtre PNG « None » en tête de chaque ligne
        for x in range(cote):
            dedans = 0
            for sy in range(4):
                for sx in range(4):
                    px, py = (x + (sx + 0.5) / 4) / cote, (y + (sy + 0.5) / 4) / cote
                    if any(distance_segment(px, py, a, b) <= rayon for a, b in SEGMENTS):
                        dedans += 1
            k = dedans / 16
            ligne += bytes(round(f + (t - f) * k) for f, t in zip(FOND, TRAIT))
        lignes.append(bytes(ligne))
    return b"".join(lignes)


def png(cote, pixels):
    def bloc(nom, donnees):
        return struct.pack(">I", len(donnees)) + nom + donnees + struct.pack(">I", zlib.crc32(nom + donnees))
    ihdr = struct.pack(">IIBBBBB", cote, cote, 8, 2, 0, 0, 0)  # 8 bits, RVB, sans entrelacement
    return b"\x89PNG\r\n\x1a\n" + bloc(b"IHDR", ihdr) + bloc(b"IDAT", zlib.compress(pixels, 9)) + bloc(b"IEND", b"")


def main():
    appliquer = "--apply" in sys.argv
    for nom, cote in TAILLES.items():
        cible = SORTIE / nom
        if not appliquer:
            print(f"[simulation] écrirait {cible.relative_to(SORTIE.parent.parent)} ({cote}×{cote})")
            continue
        SORTIE.mkdir(parents=True, exist_ok=True)
        donnees = png(cote, dessiner(cote))
        cible.write_bytes(donnees)
        print(f"écrit {cible.relative_to(SORTIE.parent.parent)} ({cote}×{cote}, {len(donnees)} octets)")
    if not appliquer:
        print("Simulation : rien n'est écrit. Relancer avec --apply.")


if __name__ == "__main__":
    main()
