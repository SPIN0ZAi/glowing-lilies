# Draft Permission Requests for Upstream Authors

Ready-to-send requests prepared for the repository owner (`@SPIN0ZAi`) during Phase 0 license cleanup.

---

## Draft 1: Request to `@koinoxlovesentropy` (`blue-lily` and `two-worlds`)

**Subject:** Request for permission to include WebGL2 ports of `blue-lily` & `two-worlds` in Luminous Studio (MIT)

Hi Koinox,

First, thank you for creating and sharing your generative shaders and art repos (`christmas-tree`, `flame-lily`, `higanbana`, `ice-flower`, `koi-pond`, `blue-lily`, and `two-worlds`).

I am building an open-source, free WebGL2 creative app and Windows desktop live wallpaper studio (`https://github.com/SPIN0ZAi/glowing-lilies`, live web preview at `https://luminous-blooms.vercel.app/`), which is licensed under MIT. While auditing all third-party licenses before packaging our desktop releases, I saw that:
- `christmas-tree`, `flame-lily`, `higanbana`, `ice-flower`, and `koi-pond` are MIT, whereas
- `blue-lily` and `two-worlds` are licensed under **PolyForm Noncommercial 1.0.0**.

To respect your license strictly, we currently exclude `blue-lily` and `two-worlds` (and derived `two-worlds` assets) from MIT release builds and keep your full PolyForm Noncommercial 1.0.0 `LICENSE` text and `Required Notice` next to them in the source tree.

Would you consider either:
1. Granting written permission (or dual-licensing) for our WebGL2 ports of `blue-lily` and `two-worlds` to be distributed inside our free GitHub Releases under attribution (`Copyright (c) 2026 koinoxlovesentropy`), **or**
2. Confirming you prefer that `blue-lily` and `two-worlds` remain excluded from MIT/GitHub release installers (and/or removed from any MIT-distributed bundle)?

Thank you either way for your inspiring work!

Best regards,  
Soulaimane Ben Louaret (`@SPIN0ZAi`)

---

## Draft 2: Request to Halil Çolak (`halilcolak.dev@gmail.com` / `@diamondart.dev`)

**Subject:** Request for open-source permission to keep ported geometry constants from `isiyan-lilyum`, `isiktan-sakayiklar`, and `kurdele-kalp`

Merhaba Halil / Hello Halil,

Thank you for sharing your generative Python art breakdowns on `halilcolak.com` (`isiyan-lilyum` / *Glowing Lilies*, `isiktan-sakayiklar` / *Luminous Peonies*, and `kurdele-kalp` / *Ribbon Heart*). Your tutorials inspired my open-source WebGL2 project at `https://github.com/SPIN0ZAi/glowing-lilies` (live web preview at `https://luminous-blooms.vercel.app/`).

While doing a strict pre-release license audit of my repository (which uses the MIT License), I noticed that `halilcolak.com` carries `© Halil Çolak. All rights reserved.` with no open-source license on those Python files, while some geometry/control-point constants in `lilies-data.js`, `peonies-data.js`, `hearts-data.js`, and `lilies.js` were ported from those three scripts.

Would you be willing to grant written permission under an open-source license (such as **MIT** or **BSD-3-Clause**, with full attribution and links back to `halilcolak.com` / `@diamondart.dev`) for those ported constants and 2D fallback functions? If you prefer not to grant open-source redistribution, please let me know and I will replace those data arrays with clean-room procedural curves before shipping any release builds.

Thank you very much for your time and inspiring visual work!

Best regards,  
Soulaimane Ben Louaret (`@SPIN0ZAi`)
