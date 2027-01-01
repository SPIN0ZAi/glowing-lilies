export const config = { runtime: "edge" };

const SITE = "https://luminous-blooms.vercel.app";
const DEFAULT_IMAGE = `${SITE}/og-default.png`;
const DEFAULT_TITLE = "Glowing Lilies & Bouquets";
const DEFAULT_DESC = "Create a glowing personalized bouquet, 143-language love rose, ASCII world, or animated photo surprise link to share.";

const SCENES = {
  "lilies": { name: "Glowing Lilies", subtitle: "Stargazer lilies, peonies & hearts", image: "/docs/assets/lilies.webp", accent: "#ff69aa" },
  "love-rose": { name: "143-Lang Rose", subtitle: "Bloom & zoom \"I love you\" rose", image: "/docs/assets/rose-stardust.webp", accent: "#ff5698" },
  "grand-bouquet": { name: "Royal Bouquet", subtitle: "Wrapped roses, lilies, tulips & bow", image: "/docs/assets/grand-bouquet.webp", accent: "#ff70b0" },
  "roses": { name: "Velvet Roses", subtitle: "Spiral crimson roses & silk hearts", image: "/docs/assets/roses.webp", accent: "#ff446c" },
  "tulips": { name: "Spring Tulips", subtitle: "Dutch goblet tulips & butterflies", image: "/docs/assets/tulips.webp", accent: "#ff769c" },
  "sunflowers": { name: "Golden Sunflowers", subtitle: "Fibonacci sunflowers & dahlias", image: "/docs/assets/sunflowers.webp", accent: "#ffb644" },
  "sakura": { name: "Sakura Branch", subtitle: "Cherry blossom bough & drifting petals", image: "/docs/assets/sakura.webp", accent: "#ff8ac0" },
  "lotus": { name: "Sacred Lotus", subtitle: "Water lotus, glowing ripples & stars", image: "/docs/assets/lotus.webp", accent: "#f47ecc" },
  "orchids": { name: "Moonlight Orchids", subtitle: "Cascading moth orchids & butterflies", image: "/docs/assets/orchids.webp", accent: "#cc70ff" },
  "daisies": { name: "Daisy Meadow", subtitle: "Wild daisies, lavender & butterflies", image: "/docs/assets/daisies.webp", accent: "#ec84d6" },
  "teddy": { name: "Teddy Bear Hug", subtitle: "3D plush bear holding a bouquet", image: "/docs/assets/teddy.webp", accent: "#ff7ea2" },
  "birthday": { name: "Happy Birthday", subtitle: "Floral tier cake, candles & balloons", image: "/docs/assets/birthday.webp", accent: "#ff80a8" },
  "marriage": { name: "Marriage & Vows", subtitle: "Interlocking diamond rings & bridal bouquet", image: "/docs/assets/marriage.webp", accent: "#ffa4b2" }
};

const ROSE_STYLE_IMAGE = {
  "stardust": "/docs/assets/rose-stardust.webp",
  "smoke": "/docs/assets/rose-smoke.webp",
  "velvet": "/docs/assets/rose-velvet.webp"
};

const ROSE_STYLE_LABEL = {
  "stardust": "Stardust",
  "smoke": "Silk Smoke",
  "velvet": "Velvet SSS"
};

const PALETTE_ACCENT = {
  "rose": "#ff69aa",
  "ruby": "#ff4d6d",
  "gold": "#ffaa5c",
  "lavender": "#b57aff",
  "ice": "#5cc8ff"
};

function escHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanText(raw, max) {
  if (!raw) return "";
  return String(raw).trim().replace(/\s+/g, " ").slice(0, max);
}

function pickScene(v) {
  const key = cleanText(v, 40).toLowerCase();
  return SCENES[key] ? key : "lilies";
}

function pickRoseStyle(v) {
  const key = cleanText(v, 20).toLowerCase();
  return ROSE_STYLE_IMAGE[key] ? key : "stardust";
}

function pickPalette(v) {
  const key = cleanText(v, 20).toLowerCase();
  return Object.prototype.hasOwnProperty.call(PALETTE_ACCENT, key) ? key : "auto";
}

function absUrl(origin, path) {
  if (!path) return DEFAULT_IMAGE;
  if (/^https?:\/\//i.test(path)) return path;
  return new URL(path, origin).toString();
}

function setMetaName(html, name, content) {
  const safe = escHtml(content);
  const re = new RegExp(`(<meta\\s+name=["']${name}["']\\s+content=["'])[^"']*(["']\\s*\\/?>)`, "i");
  if (re.test(html)) return html.replace(re, (_, a, b) => a + safe + b);
  return html.replace(/<\/head>/i, () => `  <meta name="${name}" content="${safe}" />\n</head>`);
}

function setMetaProp(html, prop, content) {
  const safe = escHtml(content);
  const re = new RegExp(`(<meta\\s+property=["']${prop}["']\\s+content=["'])[^"']*(["']\\s*\\/?>)`, "i");
  if (re.test(html)) return html.replace(re, (_, a, b) => a + safe + b);
  return html.replace(/<\/head>/i, () => `  <meta property="${prop}" content="${safe}" />\n</head>`);
}

function setLinkCanonical(html, href) {
  const safe = escHtml(href);
  const re = /(<link\s+rel=["']canonical["']\s+href=["'])[^"']*(["']\s*\/?>)/i;
  if (re.test(html)) return html.replace(re, (_, a, b) => a + safe + b);
  return html.replace(/<\/head>/i, () => `  <link rel="canonical" href="${safe}" />\n</head>`);
}

function setTitle(html, title) {
  const safe = escHtml(title);
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${safe}</title>`);
  }
  return html.replace(/<\/head>/i, () => `  <title>${safe}</title>\n</head>`);
}

function buildImagePath({ sceneId, roseStyle, isLib, isPhoto }) {
  if (isPhoto) return "/docs/assets/photo-aurora.webp";
  if (isLib) return "/docs/assets/ascii-aurora.webp";
  if (sceneId === "love-rose") return ROSE_STYLE_IMAGE[roseStyle] || ROSE_STYLE_IMAGE.stardust;
  return (SCENES[sceneId] && SCENES[sceneId].image) || "/og-default.png";
}

function buildMeta(url) {
  const origin = url.origin;
  const name = cleanText(url.searchParams.get("name") || url.searchParams.get("n") || "", 36);
  const sceneId = pickScene(url.searchParams.get("v") || url.searchParams.get("scene") || "lilies");
  const roseStyle = pickRoseStyle(url.searchParams.get("rstyle"));
  const paletteKey = pickPalette(url.searchParams.get("c") || url.searchParams.get("color") || "auto");
  const lib = cleanText(url.searchParams.get("lib") || "", 60);
  const sample = cleanText(url.searchParams.get("sample") || "", 60);
  const pk = cleanText(url.searchParams.get("pk") || "", 80);
  const isLib = Boolean(lib);
  const isPhoto = Boolean(sample || pk);
  const ogMode = cleanText(url.searchParams.get("og") || "", 10).toLowerCase();

  const scene = SCENES[sceneId] || SCENES.lilies;
  let title = DEFAULT_TITLE;
  let description = DEFAULT_DESC;
  let imageAlt = "Glowing neon lilies and bouquets on a dark rose background";

  if (isPhoto) {
    title = name ? `For ${name} \u2014 Glowing Photo Surprise` : "Glowing Photo Surprise";
    description = name
      ? `A personalized glowing photo surprise made for ${name}.`
      : "A personal photo, animated in glowing light.";
    imageAlt = name ? `Glowing photo surprise for ${name}` : "Glowing photo surprise";
  } else if (isLib) {
    title = name ? `For ${name} \u2014 Luminous ASCII World` : "Luminous ASCII World";
    description = name
      ? `A glowing ASCII luminous world made for ${name}.`
      : "A glowing animated ASCII world, made to share.";
    imageAlt = name ? `Luminous ASCII world for ${name}` : "Luminous ASCII world";
  } else if (sceneId === "love-rose") {
    const styleLabel = ROSE_STYLE_LABEL[roseStyle] || "Stardust";
    title = name ? `For ${name} \u2014 143-Lang Rose` : "143-Lang Rose \u2014 Glowing Lilies & Bouquets";
    description = name
      ? `A glowing ${styleLabel.toLowerCase()} rose for ${name}, whispering "I love you" in 143 languages.`
      : `A glowing ${styleLabel.toLowerCase()} rose that whispers "I love you" in 143 languages.`;
    imageAlt = name ? `143-language glowing rose for ${name}` : "143-language glowing rose";
  } else {
    title = name ? `For ${name} \u2014 ${scene.name}` : `${scene.name} \u2014 Glowing Lilies & Bouquets`;
    description = name
      ? `A glowing ${scene.name.toLowerCase()} surprise made for ${name}. ${scene.subtitle}.`
      : `${scene.subtitle}. Create a glowing personalized surprise link to share.`;
    imageAlt = name ? `${scene.name} glowing surprise for ${name}` : `${scene.name} glowing preview`;
  }

  let image;
  if (ogMode === "svg") {
    // Explicit opt-in to dynamic SVG card endpoint.
    const ogUrl = new URL("/api/og", origin);
    const passthru = ["name", "n", "v", "scene", "rstyle", "c", "color", "lib", "sample", "pk"];
    for (const k of passthru) {
      const val = url.searchParams.get(k);
      if (val) ogUrl.searchParams.set(k, val);
    }
    image = ogUrl.toString();
  } else {
    image = absUrl(origin, buildImagePath({ sceneId, roseStyle, isLib, isPhoto }));
  }

  // Canonical/og:url should reflect the actual share URL (including params), never /api/meta.
  const shareUrl = new URL("/" + url.search, origin).toString();
  const themeColor = PALETTE_ACCENT[paletteKey] || (scene && scene.accent) || "#ff69aa";

  return { title, description, image, imageAlt, shareUrl, themeColor };
}

export default async function handler(request) {
  const url = new URL(request.url);
  const meta = buildMeta(url);

  // Fetch static index.html from same origin.
  const indexUrl = new URL("/index.html", url.origin);
  const upstream = await fetch(indexUrl.toString(), {
    headers: { "accept": "text/html" }
  });

  if (!upstream.ok) {
    return new Response("Upstream index.html not available", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }

  let html = await upstream.text();

  html = setTitle(html, meta.title);
  html = setMetaName(html, "description", meta.description);
  html = setMetaName(html, "theme-color", meta.themeColor);
  html = setLinkCanonical(html, meta.shareUrl);

  html = setMetaProp(html, "og:title", meta.title);
  html = setMetaProp(html, "og:description", meta.description);
  html = setMetaProp(html, "og:url", meta.shareUrl);
  html = setMetaProp(html, "og:image", meta.image);
  html = setMetaProp(html, "og:image:alt", meta.imageAlt);

  html = setMetaName(html, "twitter:title", meta.title);
  html = setMetaName(html, "twitter:description", meta.description);
  html = setMetaName(html, "twitter:image", meta.image);
  html = setMetaName(html, "twitter:image:alt", meta.imageAlt);

  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400"
    }
  });
}
