# Two Worlds Assets — Provenance & Data Sources

All files in `koinox/assets/two-worlds/` are derived from `koinoxlovesentropy/two-worlds/data/`
and are **excluded from MIT release builds** alongside `koinox/two-worlds.js` because the
parent `two-worlds` repository is licensed under **PolyForm Noncommercial License 1.0.0**.

> Required Notice: Copyright (c) 2026 koinoxlovesentropy (https://github.com/koinoxlovesentropy)

## Underlying Public Data Attribution

1. **Earth Imagery (`day.jpg`, `night.jpg`, `clouds_a.jpg`, `clouds_b.jpg`)**
   - Source: **NASA** (Blue Marble Next Generation, Black Marble, VIIRS cloud layers of 2023-06-21 and 2023-08-28) via `koinoxlovesentropy/two-worlds`.
   - License/Status: U.S. Government / NASA Public Domain imagery (attribution requested).

2. **Elevation Data (`erciyes.png`, `rainier.png`, `dem_meta.json`)**
   - Derived from `erciyes.npz` (Mount Erciyes, Turkey) and `rainier.npz` (Mount Rainier, USA) in `koinoxlovesentropy/two-worlds` (downsampled from 3072×3072 int16 deltas to 1024×1024 16-bit RG PNGs + peak/extent metadata).
   - Source: **Terrain Tiles on AWS** (Mapzen/Tilezen Terrain Tiles — **SRTM** and **3DEP** terrain data courtesy of the **U.S. Geological Survey**).
   - License/Status: U.S. Geological Survey (USGS) elevation data in the public domain; Mapzen Terrain Tiles compilation open with attribution to USGS/NASA SRTM/3DEP.
