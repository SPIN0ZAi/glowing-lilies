export const config = { runtime: "edge" };

const SCENES = {
  "lilies": { name: "Glowing Lilies", subtitle: "Stargazer lilies, peonies & hearts", icon: "lily", glow: ["#ff69aa", "#ffb6d9", "#ffd6e8"], bg: ["#3a1024", "#16070f", "#040203"] },
  "love-rose": { name: "143-Lang Rose", subtitle: "Bloom & zoom \"I love you\" rose", icon: "rose", glow: ["#ff5698", "#ff9fc4", "#ffd7ea"], bg: ["#3a0e20", "#16060d", "#040203"] },
  "grand-bouquet": { name: "Royal Bouquet", subtitle: "Wrapped roses, lilies, tulips & bow", icon: "bouquet", glow: ["#ff70b0", "#ffb0d2", "#ffdced"], bg: ["#381022", "#15070e", "#040203"] },
  "roses": { name: "Velvet Roses", subtitle: "Spiral crimson roses & silk hearts", icon: "rose", glow: ["#ff446c", "#ff8aa6", "#ffc2d0"], bg: ["#3a0a16", "#160409", "#040203"] },
  "tulips": { name: "Spring Tulips", subtitle: "Dutch goblet tulips & butterflies", icon: "tulip", glow: ["#ff769c", "#ffb0c4", "#ffdbe4"], bg: ["#38101c", "#15070c", "#040203"] },
  "sunflowers": { name: "Golden Sunflowers", subtitle: "Fibonacci sunflowers & dahlias", icon: "sunflower", glow: ["#ffb644", "#ffd07a", "#ffeab8"], bg: ["#2f1f08", "#140d04", "#040302"] },
  "sakura": { name: "Sakura Branch", subtitle: "Cherry blossom bough & drifting petals", icon: "sakura", glow: ["#ff8ac0", "#ffc0dc", "#ffe4f1"], bg: ["#351224", "#15070f", "#040203"] },
  "lotus": { name: "Sacred Lotus", subtitle: "Water lotus, glowing ripples & stars", icon: "lotus", glow: ["#f47ecc", "#f2b0e0", "#fbe0f4"], bg: ["#2f1030", "#120612", "#040204"] },
  "orchids": { name: "Moonlight Orchids", subtitle: "Cascading moth orchids & butterflies", icon: "orchid", glow: ["#cc70ff", "#ddb0ff", "#f0deff"], bg: ["#271038", "#100616", "#030204"] },
  "daisies": { name: "Daisy Meadow", subtitle: "Wild daisies, lavender & butterflies", icon: "daisy", glow: ["#ec84d6", "#f2b8e6", "#fae2f6"], bg: ["#2f1030", "#130713", "#040204"] },
  "teddy": { name: "Teddy Bear Hug", subtitle: "3D plush bear holding a bouquet", icon: "teddy", glow: ["#ff7ea2", "#ffb8ca", "#ffe0e8"], bg: ["#361018", "#15070a", "#040203"] },
  "birthday": { name: "Happy Birthday", subtitle: "Floral tier cake, candles & balloons", icon: "birthday", glow: ["#ff80a8", "#ffb8cc", "#ffe0e8"], bg: ["#38101c", "#15070c", "#040203"] },
  "marriage": { name: "Marriage & Vows", subtitle: "Interlocking diamond rings & bridal bouquet", icon: "marriage", glow: ["#ffa4b2", "#ffd0c8", "#fff0ea"], bg: ["#331416", "#140809", "#040203"] }
};

const ROSE_STYLES = {
  "stardust": { label: "Stardust", subtitle: "Bloom & zoom \"I love you\" in 143 languages" },
  "smoke": { label: "Silk Smoke", subtitle: "Silk-smoke \"I love you\" in 143 languages" },
  "velvet": { label: "Velvet SSS", subtitle: "Velvet-glow \"I love you\" in 143 languages" }
};

const PALETTES = {
  "auto": null,
  "rose": { glow: ["#ff69aa", "#ffb6d9", "#ffd6e8"], accent: "#ff69aa" },
  "ruby": { glow: ["#ff4d6d", "#ff9eb0", "#ffd0d8"], accent: "#ff4d6d" },
  "gold": { glow: ["#ffaa5c", "#ffd6a8", "#ffecd0"], accent: "#ffaa5c" },
  "lavender": { glow: ["#b57aff", "#d9b8ff", "#efe0ff"], accent: "#b57aff" },
  "ice": { glow: ["#5cc8ff", "#a8e2ff", "#d8f2ff"], accent: "#5cc8ff" }
};

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hasRTL(s) {
  return /[\u0590-\u08FF\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(s);
}

function cleanName(raw) {
  if (!raw) return "";
  return String(raw).trim().replace(/\s+/g, " ").slice(0, 36);
}

function pickScene(v) {
  const key = String(v || "lilies").trim().toLowerCase();
  return SCENES[key] ? key : "lilies";
}

function pickRoseStyle(v) {
  const key = String(v || "stardust").trim().toLowerCase();
  return ROSE_STYLES[key] ? key : "stardust";
}

function pickPalette(v) {
  const key = String(v || "auto").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(PALETTES, key) ? key : "auto";
}

function iconMarkup(icon, color) {
  const c = esc(color);
  const common = `fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
  const icons = {
    lily: `<g ${common}><path d="M64 18c8 12 8 24 0 36-8-12-8-24 0-36Z"/><path d="M96 36c-14-1-24 5-30 18 14 3 24-3 30-18Z"/><path d="M32 36c14-1 24 5 30 18-14 3-24-3-30-18Z"/><path d="M90 70c-7-10-16-15-26-15 5 11 13 16 26 15Z"/><path d="M38 70c7-10 16-15 26-15-5 11-13 16-26 15Z"/><path d="M64 54v38"/></g>`,
    rose: `<g ${common}><path d="M64 20c16 0 28 11 28 26 0 17-13 29-28 29S36 63 36 46c0-15 12-26 28-26Z"/><path d="M50 44c4-8 22-9 27 0 4 7-2 15-12 15-8 0-13-5-11-10 2-5 8-6 12-3"/><path d="M64 75v20"/></g>`,
    bouquet: `<g ${common}><circle cx="50" cy="34" r="10"/><circle cx="78" cy="34" r="10"/><circle cx="64" cy="24" r="9"/><path d="M38 44 64 92 90 44Z"/><path d="M50 74c-8 1-11 7-6 10 5 3 12-2 20-8 8 6 15 11 20 8 5-3 2-9-6-10"/></g>`,
    tulip: `<g ${common}><path d="M44 24v20c0 12 9 22 20 22s20-10 20-22V24l-10 9-10-12-10 12-10-9Z"/><path d="M64 66v26"/></g>`,
    sunflower: `<g ${common}><circle cx="64" cy="54" r="14"/><path d="M64 20v10M64 78v14M30 54h10M88 54h10M40 30l7 7M81 71l7 7M88 30l-7 7M47 71l-7 7"/></g>`,
    sakura: `<g ${common}><path d="M64 18l7 8 7-6c3 10-1 20-14 28-13-8-17-18-14-28l7 6 7-8Z"/><path d="M100 46l-5 9 8 5c-8 7-20 6-32-4 4-15 13-22 23-22l1 9 5 3Z"/><path d="M28 46l5 9-8 5c8 7 20 6 32-4-4-15-13-22-23-22l-1 9-5 3Z"/><path d="M64 76v18"/></g>`,
    lotus: `<g ${common}><path d="M64 22c9 12 10 26 0 40-10-14-9-28 0-40Z"/><path d="M64 62c14-2 24-13 26-28-11 2-20 10-26 28Z"/><path d="M64 62c-14-2-24-13-26-28 11 2 20 10 26 28Z"/><path d="M30 78c12 4 24 5 34 5s22-1 34-5"/></g>`,
    orchid: `<g ${common}><path d="M64 18c8 7 9 17 0 27-9-10-8-20 0-27Z"/><path d="M64 45c15-12 32-9 35 5 3 12-14 19-35 5Z"/><path d="M64 45C49 33 32 36 29 50c-3 12 14 19 35 5Z"/><path d="M56 60c-3 12 2 22 8 22s11-10 8-22"/></g>`,
    daisy: `<g ${common}><circle cx="64" cy="50" r="11"/><ellipse cx="64" cy="26" rx="7" ry="12"/><ellipse cx="64" cy="74" rx="7" ry="12"/><ellipse cx="40" cy="50" rx="12" ry="7"/><ellipse cx="88" cy="50" rx="12" ry="7"/><path d="M64 85v13"/></g>`,
    teddy: `<g ${common}><circle cx="42" cy="32" r="10"/><circle cx="86" cy="32" r="10"/><circle cx="64" cy="56" r="28"/><ellipse cx="64" cy="63" rx="12" ry="9"/><circle cx="54" cy="50" r="3" fill="${c}" stroke="none"/><circle cx="74" cy="50" r="3" fill="${c}" stroke="none"/></g>`,
    birthday: `<g ${common}><path d="M64 16c5 6 5 12 0 15-5-3-5-9 0-15Z"/><path d="M64 31v12"/><rect x="40" y="43" width="48" height="18" rx="6"/><rect x="30" y="61" width="68" height="24" rx="7"/><path d="M30 74c8 4 15-4 22 0s14 4 24 0 14-4 22 0"/></g>`,
    marriage: `<g ${common}><circle cx="52" cy="62" r="20"/><circle cx="76" cy="62" r="20"/><path d="M76 22 86 32 76 42 66 32 76 22Z"/></g>`
  };
  return icons[icon] || icons.lily;
}

function renderCard({ title, subtitle, eyebrow, icon, glow, bg, name }) {
  const safeTitle = esc(title);
  const safeSubtitle = esc(subtitle);
  const safeEyebrow = esc(eyebrow);
  const safeName = esc(name);
  const rtl = hasRTL(name || title);
  const anchor = rtl ? "end" : "start";
  const x = rtl ? 700 : 90;
  const titleDir = rtl ? `direction="rtl" unicode-bidi="plaintext"` : `unicode-bidi="plaintext"`;
  const nameLine = name ? `<text x="${x}" y="250" text-anchor="${anchor}" ${titleDir} font-family="Georgia, 'Times New Roman', serif" font-size="76" font-weight="700" fill="#fff4f9">${safeName}</text>` : `<text x="${x}" y="250" text-anchor="${anchor}" font-family="Georgia, 'Times New Roman', serif" font-size="72" font-weight="700" fill="#fff4f9">A glowing surprise</text>`;
  const titleLine = name
    ? `<text x="${x}" y="320" text-anchor="${anchor}" ${titleDir} font-family="Georgia, 'Times New Roman', serif" font-size="42" fill="${esc(glow[1])}">${safeTitle}</text>`
    : `<text x="${x}" y="320" text-anchor="${anchor}" ${titleDir} font-family="Georgia, 'Times New Roman', serif" font-size="42" fill="${esc(glow[1])}">${safeTitle}</text>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${safeTitle}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${esc(bg[0])}"/>
      <stop offset="55%" stop-color="${esc(bg[1])}"/>
      <stop offset="100%" stop-color="${esc(bg[2])}"/>
    </linearGradient>
    <radialGradient id="glowA" cx="72%" cy="45%" r="45%">
      <stop offset="0%" stop-color="${esc(glow[0])}" stop-opacity="0.85"/>
      <stop offset="45%" stop-color="${esc(glow[1])}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${esc(glow[0])}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="30%" cy="70%" r="40%">
      <stop offset="0%" stop-color="${esc(glow[1])}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${esc(glow[1])}" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="6"/>
    </filter>
    <filter id="bloom" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="18" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <ellipse cx="860" cy="320" rx="360" ry="250" fill="url(#glowA)"/>
  <ellipse cx="360" cy="430" rx="320" ry="210" fill="url(#glowB)"/>
  <g opacity="0.9" fill="${esc(glow[1])}">
    <circle cx="150" cy="110" r="2"/><circle cx="1080" cy="120" r="2.2"/><circle cx="1020" cy="540" r="1.8"/><circle cx="260" cy="540" r="1.6"/>
    <circle cx="560" cy="90" r="1.4"/><circle cx="700" cy="560" r="1.5"/><circle cx="1120" cy="340" r="1.2"/>
  </g>
  <g stroke="${esc(glow[1])}" stroke-width="2" stroke-linecap="round" opacity="0.8">
    <line x1="170" y1="120" x2="190" y2="120"/><line x1="180" y1="110" x2="180" y2="130"/>
    <line x1="1040" y1="150" x2="1064" y2="150"/><line x1="1052" y1="138" x2="1052" y2="162"/>
  </g>

  <!-- decorative emblem -->
  <g transform="translate(760 170) scale(2.8)" filter="url(#bloom)" opacity="0.95">
    ${iconMarkup(icon, glow[0])}
  </g>
  <g transform="translate(760 170) scale(2.8)" opacity="0.95">
    ${iconMarkup(icon, glow[2])}
  </g>
  <ellipse cx="940" cy="470" rx="170" ry="50" fill="${esc(glow[0])}" opacity="0.14" filter="url(#soft)"/>

  <!-- text -->
  <text x="${x}" y="150" text-anchor="${anchor}" font-family="Arial, Helvetica, sans-serif" font-size="22" letter-spacing="6" fill="${esc(glow[1])}" opacity="0.95">${safeEyebrow}</text>
  ${nameLine}
  ${titleLine}
  <text x="${x}" y="390" text-anchor="${anchor}" ${titleDir} font-family="Arial, Helvetica, sans-serif" font-size="28" fill="#f3d7e5" opacity="0.92">${safeSubtitle}</text>

  <g>
    <rect x="90" y="470" rx="28" ry="28" width="360" height="56" fill="#2a0d1b" fill-opacity="0.72" stroke="${esc(glow[0])}" stroke-opacity="0.7"/>
    <text x="118" y="506" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#ffd9ea">luminous-blooms.vercel.app</text>
  </g>

  <rect x="18" y="18" width="1164" height="594" rx="28" fill="none" stroke="${esc(glow[0])}" stroke-opacity="0.35" stroke-width="2"/>
</svg>`;
}

export default async function handler(request) {
  const url = new URL(request.url);
  const name = cleanName(url.searchParams.get("name") || url.searchParams.get("n") || "");
  const sceneId = pickScene(url.searchParams.get("v") || url.searchParams.get("scene") || "lilies");
  const roseStyle = pickRoseStyle(url.searchParams.get("rstyle"));
  const paletteKey = pickPalette(url.searchParams.get("c") || url.searchParams.get("color") || "auto");
  const lib = cleanName(url.searchParams.get("lib") || "");
  const sample = cleanName(url.searchParams.get("sample") || "");

  const scene = SCENES[sceneId] || SCENES.lilies;
  const palette = PALETTES[paletteKey];
  const glow = (palette && palette.glow) || scene.glow;
  const bg = scene.bg;

  let eyebrow = "A GLOWING SURPRISE";
  let title = scene.name;
  let subtitle = scene.subtitle;
  let icon = scene.icon;

  if (sceneId === "love-rose") {
    const rs = ROSE_STYLES[roseStyle];
    subtitle = rs.subtitle;
    eyebrow = "143 LANGUAGES, ONE FEELING";
  }

  if (lib) {
    eyebrow = "ASCII LUMINOUS WORLD";
    title = "Luminous ASCII World";
    subtitle = "A glowing animated world, made to share";
    icon = "lily";
  }
  if (sample || url.searchParams.get("pk")) {
    eyebrow = "PHOTO LUMINOUS ENGINE";
    title = "Glowing Photo Surprise";
    subtitle = "A personal photo, animated in light";
    icon = "sakura";
  }

  const svg = renderCard({ title, subtitle, eyebrow, icon, glow, bg, name });

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
    }
  });
}
