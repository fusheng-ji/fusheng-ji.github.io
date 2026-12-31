# Inter

Source: https://github.com/google/fonts/tree/main/ofl/inter
Upstream project: https://github.com/rsms/inter
License: SIL Open Font License 1.1; see OFL.txt.

Converted from official variable TTF files to WOFF2 with fontTools.
Both files retain the full character set, weight axis (100–900), and optical-size axis.

Pages load `inter-latin-normal.woff2` and `inter-latin-italic.woff2`, which keep the
Latin characters and symbols used on the site, plus the weight and optical-size
axes. The full files are fetched only for characters outside those subsets. To rebuild
the subsets, run `python3 scripts/build-font-subsets.py` (needs fonttools and brotli).

- inter.ttf SHA-256: `29160a80ff49ddcab2c97711247e08b1fab27a484a329ce8b813d820dc559031`
- inter-italic.ttf SHA-256: `acd98e64795781b2058f07b18475e0ecee2a0fe2b42a49e2f9e37d0d6bf66ce6`
