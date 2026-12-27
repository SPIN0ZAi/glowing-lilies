# Contributing to Glowing Lilies & Bouquets

Welcome! Whether you're collaborating directly on the roadmap or submitting a drive-by improvement, thanks for helping make this WebGL2 studio even more magical.

## Quick Local Setup

Zero build step or `npm install` is required — everything runs natively in the browser with WebGL2 + ES modules.

```bash
git clone https://github.com/SPIN0ZAi/glowing-lilies.git
cd glowing-lilies

# Option 1: Python
python -m http.server 8080

# Option 2: Node
npx serve -l 8080 .
```

Open `http://localhost:8080` in Chrome, Edge, Firefox, or Safari.

## Project Architecture

| File | Purpose |
| --- | --- |
| `index.html` | Studio generator UI, themed question gate, stage canvas, music dock, creator credit |
| `style.css` | Obsidian-velvet responsive glass styling (desktop + mobile safe-area layout) |
| `app.js` | URL state router (`?name=`, `?v=`, `?rstyle=`, `?lib=`, `?c=`, `?song=`, `?msg=`, `#p=`), gate physics, Spotify/YouTube embeds |
| `scenes-data.js` | Catalog metadata and procedural 3D curve definitions for all 13 luminous scenes |
| `lilies-data.js`, `peonies-data.js`, `hearts-data.js` | Core procedural geometry & glyph-cloud datasets |
| `lilies-shaders.js` | GLSL ES 3.00 shaders for ASCII silk glyphs, warped FBM smoke, caustics, and HDR bloom |
| `lilies-gl.js` | WebGL2 renderer for the 12 bouquet & occasion themes |
| `lilies.js` | 2D Canvas CPU fallback renderer when WebGL2 is unavailable |
| `love-rose.js` | Dedicated WebGL2 renderer for the **143-Lang Rose** (3 styles: `stardust`, `smoke`, `velvet`) |
| `ascii-catalog.js` | Compact metadata catalog indexing 734 pieces from `ascii-magic-art` |
| `ascii-library-gl.js` | On-demand CDN loader + WebGL2 Neon Glow / Native halftone renderer |
| `photo-engine-gl.js` | Client-side photo feature extractor, motion modes, and compact URL-hash encoder |
| `docs/` | Dedicated GitHub Pages showcase site (deployed via GitHub Actions) |

## Workflow & Conventions

1. **Pick or create an issue** before starting large visual/shader work.
2. **Create a feature branch** off `main`:
   ```bash
   git checkout -b feat/your-improvement
   ```
3. **Shader & WebGL2 rules**:
   - Declare `precision highp int;` in **both** vertex and fragment shaders whenever sharing `int` uniforms in GLSL ES 3.00.
   - Keep `alpha >= 1/255` when packing non-alpha data into canvas RGBA `A` channels to avoid premultiplied-alpha RGB zeroing on WebGL upload.
   - Guard all GPU allocations inside `destroy()` so resize rebuilds and mode switches never leak buffers, textures, or FBOs.
   - Test both **desktop (`1280×720`)** and **portrait mobile (`390×844`)** plus Arabic RTL names (e.g., `?name=مريم`) and Latin names (e.g., `?name=Sarah`).
4. **Syntax-check all JavaScript** before opening a PR (CI runs this automatically):
   ```bash
   for f in *.js docs/*.js; do node --check "$f"; done
   ```
5. **Open a Pull Request** describing the visual change. Include before/after screenshots whenever modifying shaders, geometry, or layout!

## Maintainers & Collaborators

- **Soulaimane Ben Louaret** ([@SPIN0ZAi](https://github.com/SPIN0ZAi)) — Creator & Lead Developer
- **Hatim Ben Ayad** ([@hatimbenayad](https://github.com/hatimbenayad)) — Collaborator
