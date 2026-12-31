"""Rebuild the Latin subsets of Inter from the full variable fonts.

Usage: python3 scripts/build-font-subsets.py   (needs fonttools and brotli)

The site preloads the small subsets. src/styles/fonts.css keeps the full files
as a fallback for any character outside the subset. After changing UNICODES,
copy it and the printed fallback ranges into the unicode-range lists there.
"""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

FONTS = Path(__file__).resolve().parents[1] / "public/assets/fonts/inter"
# Latin, typographic punctuation, and the arrows and symbols used on the site.
UNICODES = (
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,"
    "U+03C0,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2196-2197,U+2212,U+2215"
)
FEATURES = ["kern", "calt", "ccmp", "locl", "mark", "mkmk", "tnum"]



def fallback_ranges(characters):
    """List what the full font adds. Gaps between symbols stay out of the ranges:
    a symbol Inter lacks, such as a disclosure arrow, must not fetch the full font."""
    kept = set(subset.parse_unicodes(UNICODES))
    ranges = []
    for code in sorted(set(characters) - kept):
        gap = 1 if 0x2190 <= code < 0x3000 else 128
        if ranges and code - ranges[-1][1] <= gap and not kept.intersection(range(ranges[-1][1], code)):
            ranges[-1][1] = code
        else:
            ranges.append([code, code])
    return ", ".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in ranges)


for style in ("normal", "italic"):
    font = TTFont(FONTS / f"inter-{style}.woff2")
    print(f"{style} fallback: {fallback_ranges(font.getBestCmap())}")
    # macOS draws small text differently at 1x when the glyph names are missing.
    options = subset.Options(layout_features=FEATURES, glyph_names=True)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=subset.parse_unicodes(UNICODES))
    subsetter.subset(font)
    # Both axes stay whole: narrowing one rounds the outlines and shifts the text.
    font.flavor = "woff2"
    target = FONTS / f"inter-latin-{style}.woff2"
    font.save(target)
    print(f"{target.name}: {target.stat().st_size / 1024:.1f} KiB")
