(() => {
  "use strict";

  const LIVE_BASE = "https://luminous-blooms.vercel.app/";

  const ROSE_VIEWS = {
    velvet: {
      img: "assets/rose-velvet.webp",
      badge: "Option C · ?rstyle=velvet",
      title: "Velvet SSS — Backlit Subsurface Scattering",
      desc: "Two-sided foliage translucency, deep emerald-jade veined compound leaf sprays, warm backlit crimson petals, satin sheen, and drifting golden-mint firefly spores.",
      url: `${LIVE_BASE}?name=Mariam&v=love-rose&rstyle=velvet`,
    },
    smoke: {
      img: "assets/rose-smoke.webp",
      badge: "Option B · ?rstyle=smoke",
      title: "Silk Smoke — Glowing Lilies Signature",
      desc: "Warped FBM silk smoke plumes billowing behind the rose, spike10 caustic light waves, chartreuse-mint veined leaves, and soft blush-ivory calligraphy.",
      url: `${LIVE_BASE}?name=Mariam&v=love-rose&rstyle=smoke`,
    },
    stardust: {
      img: "assets/rose-stardust.webp",
      badge: "Option A · ?rstyle=stardust",
      title: "Stardust — Point-Cloud Botanical Nebula",
      desc: "Emerald-aqua glowing vein filaments, sweeping champagne-pink stardust C-arc ribbon, cosmic 4-point diamond stars, and micro-scripted compound leaves.",
      url: `${LIVE_BASE}?name=Mariam&v=love-rose`,
    },
    overhead: {
      img: "assets/rose-overhead.webp",
      badge: "Automated Camera Tour · t ≈ 11.8s",
      title: "Overhead Golden-Angle Bloom Spiral",
      desc: "49 smooth, curved rose petals arranged in 9 golden-angle tiers unfold seamlessly as the camera ascends into an overhead spiral shot.",
      url: `${LIVE_BASE}?name=Mariam&v=love-rose&rstyle=velvet`,
    },
    macro: {
      img: "assets/rose-macro.webp",
      badge: "Macro Zoom · Arabic + Latin Weighted",
      title: "Close-Up Calligraphy on Every Petal",
      desc: "Screen-space orientation guarantees Arabic (أحبك، بحبك، أهواك، أعشقك) and widely-known Latin phrases always read crisply right-side-up as you zoom inside.",
      url: `${LIVE_BASE}?name=Mariam&v=love-rose&rstyle=velvet`,
    },
  };

  const THEMES = [
    { id: "lilies", name: "Glowing Lilies", cat: "floral", img: "assets/lilies.webp", desc: "Stargazer lilies, corner luminous peonies, and floating ribbon hearts.", sampleName: "Mariam" },
    { id: "love-rose", name: "143-Lang Rose", cat: "floral", img: "assets/rose-velvet.webp", desc: "Bloom & zoom rose woven with 143 love phrases and 3 selectable shader styles.", sampleName: "Sarah", extra: "&rstyle=velvet" },
    { id: "grand-bouquet", name: "Royal Bouquet", cat: "floral", img: "assets/grand-bouquet.webp", desc: "Wrapped roses, lilies, tulips, and glowing bow ribbons.", sampleName: "مريم" },
    { id: "roses", name: "Velvet Roses", cat: "floral", img: "assets/roses.webp", desc: "Spiral crimson velvet roses surrounded by drifting silk hearts.", sampleName: "Sarah" },
    { id: "tulips", name: "Spring Tulips", cat: "floral", img: "assets/tulips.webp", desc: "Dutch goblet tulips blooming alongside glowing butterflies.", sampleName: "Lina" },
    { id: "sunflowers", name: "Golden Sunflowers", cat: "floral", img: "assets/sunflowers.webp", desc: "Fibonacci-seeded golden sunflowers and luminous butterflies.", sampleName: "Nour", extra: "&c=gold" },
    { id: "sakura", name: "Sakura Branch", cat: "floral", img: "assets/sakura.webp", desc: "Cherry blossom bough drifting soft pink petals through the night.", sampleName: "Hana" },
    { id: "lotus", name: "Sacred Lotus", cat: "floral", img: "assets/lotus.webp", desc: "Calm midnight water lotus with glowing concentric ripples.", sampleName: "Sarah" },
    { id: "orchids", name: "Moonlight Orchids", cat: "floral", img: "assets/orchids.webp", desc: "Cascading violet moth orchids and moonlit butterflies.", sampleName: "Sarah", extra: "&c=lavender" },
    { id: "daisies", name: "Daisy Meadow", cat: "floral", img: "assets/daisies.webp", desc: "Wild daisies, lavender breeze, and floating meadow butterflies.", sampleName: "Sarah" },
    { id: "teddy", name: "Teddy Bear Hug", cat: "occasion", img: "assets/teddy.webp", desc: "3D luminous plush teddy bear holding a bouquet of flowers.", sampleName: "Mariam" },
    { id: "birthday", name: "Happy Birthday", cat: "occasion", img: "assets/birthday.webp", desc: "Tiered floral birthday cake, flickering candles, stars & balloons.", sampleName: "Sarah" },
    { id: "marriage", name: "Marriage & Vows", cat: "occasion", img: "assets/marriage.webp", desc: "Interlocking diamond rings, vows aura & bridal bouquet.", sampleName: "مريم" },
  ];

  // Rose view switcher
  const roseImg = document.getElementById("rose-preview-img");
  const roseBadge = document.getElementById("rose-badge");
  const roseTitle = document.getElementById("rose-title");
  const roseDesc = document.getElementById("rose-desc");
  const roseLink = document.getElementById("rose-launch-link");

  document.querySelectorAll("[data-rose-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.roseView;
      const info = ROSE_VIEWS[key];
      if (!info) return;
      document.querySelectorAll("[data-rose-view]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      roseImg.src = info.img;
      roseImg.alt = info.title;
      roseBadge.textContent = info.badge;
      roseTitle.textContent = info.title;
      roseDesc.textContent = info.desc;
      roseLink.href = info.url;
    });
  });

  // Theme gallery
  const galleryEl = document.getElementById("theme-gallery");
  function renderGallery(filter = "all") {
    galleryEl.innerHTML = "";
    const list = filter === "all" ? THEMES : THEMES.filter((t) => t.cat === filter);
    for (const t of list) {
      const params = new URLSearchParams({ name: t.sampleName });
      if (t.id !== "lilies") params.set("v", t.id);
      const href = `${LIVE_BASE}?${params.toString()}${t.extra || ""}`;
      const card = document.createElement("article");
      card.className = "theme-card";
      card.innerHTML = `
        <img src="${t.img}" alt="${t.name}" loading="lazy" />
        <div class="theme-body">
          <div class="theme-title-row">
            <h3>${t.name}</h3>
            <code>${t.id}</code>
          </div>
          <p>${t.desc}</p>
          <a href="${href}" target="_blank" rel="noopener noreferrer">Try live with ${t.sampleName} →</a>
        </div>
      `;
      galleryEl.appendChild(card);
    }
  }
  renderGallery("all");

  document.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderGallery(btn.dataset.filter);
    });
  });

  // Live link builder
  const bName = document.getElementById("b-name");
  const bScene = document.getElementById("b-scene");
  const bRstyleWrap = document.getElementById("b-rstyle-wrap");
  const bRstyle = document.getElementById("b-rstyle");
  const bColor = document.getElementById("b-color");
  const bUrl = document.getElementById("b-url");
  const bCopy = document.getElementById("b-copy");
  const bOpenLocal = document.getElementById("b-open-local");
  const bOpen = document.getElementById("b-open");

  function syncBuilder() {
    const name = bName.value.trim() || "Sarah";
    const scene = bScene.value;
    const isRose = scene === "love-rose";
    bRstyleWrap.style.opacity = isRose ? "1" : "0.4";
    bRstyle.disabled = !isRose;

    const u = new URL(LIVE_BASE);
    u.searchParams.set("name", name);
    if (scene !== "lilies") u.searchParams.set("v", scene);
    if (isRose && bRstyle.value !== "stardust") u.searchParams.set("rstyle", bRstyle.value);
    if (bColor.value !== "auto") u.searchParams.set("c", bColor.value);
    const out = u.toString();
    bUrl.textContent = out;
    bOpen.href = out;
    if (bOpenLocal) bOpenLocal.href = `studio/${u.search}`;
  }

  [bName, bScene, bRstyle, bColor].forEach((el) => el.addEventListener("input", syncBuilder));
  bCopy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(bUrl.textContent);
      bCopy.textContent = "Copied!";
      setTimeout(() => { bCopy.textContent = "Copy Link"; }, 1600);
    } catch {
      bCopy.textContent = "Select URL";
    }
  });
  syncBuilder();
})();
