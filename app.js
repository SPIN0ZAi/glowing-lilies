(() => {
  "use strict";

  const params = new URLSearchParams(window.location.search);
  let rawName = (params.get("name") || params.get("n") || "").trim().slice(0, 36);
  const rawSong = (params.get("song") || params.get("s") || "").trim().slice(0, 240);
  const rawMsg = (params.get("msg") || params.get("m") || "").trim().slice(0, 120);
  let rawColor = (params.get("c") || params.get("color") || "auto").trim().toLowerCase();
  const rawScene = (params.get("v") || params.get("scene") || "lilies").trim().toLowerCase();
  const rawRoseStyle = (params.get("rstyle") || "stardust").trim().toLowerCase();
  const rawLib = (params.get("lib") || "").trim().replace(/[^a-z0-9-]/gi, "").toLowerCase();
  const rawStyle = (params.get("style") || "glow").trim().toLowerCase();
  const rawLook = (params.get("look") || "original").trim().toLowerCase();
  let rawSample = (params.get("sample") || "").trim().toLowerCase();
  let rawPhotoKey = (params.get("pk") || "").trim().replace(/[^a-z0-9_-]/gi, "");
  const rawMotion = (params.get("mot") || "bloom").trim().toLowerCase();
  const rawSurface = (params.get("surf") || "glyphs").trim().toLowerCase();
  const rawWord = (params.get("w") || "").trim().slice(0, 16);
  let isAscii3DMode = params.get("a3d") === "1";
  let rawA3dCam = (params.get("cam") || "orbit").trim().toLowerCase();
  let rawA3dStyle = (params.get("a3dstyle") || "alley").trim().toLowerCase();
  const isWallpaperMode = params.get("wallpaper") === "1";
  const isEmbedPreview = params.get("preview") === "1";
  const isChromeless = isWallpaperMode || isEmbedPreview;
  let desktopFpsCap = Math.max(0, Number(params.get("fps") || 0) || 0);
  const desktopQuality = Math.min(1.5, Math.max(0.45, Number(params.get("q") || 1.0) || 1.0));
  const hideHud = isWallpaperMode || params.get("hud") === "0";

  let hashPhotoUrl = "";
  if (window.location.hash && window.location.hash.startsWith("#p=")) {
    try {
      hashPhotoUrl = decodeURIComponent(window.location.hash.slice(3));
    } catch (_) {
      hashPhotoUrl = "";
    }
  }

  let isPhotoMode = !isAscii3DMode && Boolean(hashPhotoUrl || rawSample || rawPhotoKey);
  const isLibMode = !isAscii3DMode && !isPhotoMode && Boolean(rawLib);
  let isSharedExperience = rawName.length > 0 || isAscii3DMode || isPhotoMode || isLibMode || isChromeless;

  const SCENE_ICONS = {
    lily: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2.2 3.2 2.2 6.2 0 9-2.2-2.8-2.2-5.8 0-9Z"/><path d="M19.8 7.5c-3.7-.3-6.2 1.3-7.8 4.5 3.6.7 6.3-.8 7.8-4.5Z"/><path d="M4.2 7.5c3.7-.3 6.2 1.3 7.8 4.5-3.6.7-6.3-.8-7.8-4.5Z"/><path d="M18.2 15.8c-1.8-2.6-3.9-3.9-6.2-3.8 1.2 2.8 3.3 4 6.2 3.8Z"/><path d="M5.8 15.8c1.8-2.6 3.9-3.9 6.2-3.8-1.2 2.8-3.3 4-6.2 3.8Z"/><path d="M12 12v9"/></svg>`,
    bouquet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7.2" r="2.3"/><circle cx="15" cy="7.2" r="2.3"/><circle cx="12" cy="5" r="2.2"/><path d="M5.5 9.5 12 20.5 18.5 9.5Z"/><path d="M9.2 16.2c-2 .2-2.8 1.6-1.5 2.4 1.2.7 2.8-.6 4.3-1.8 1.5 1.2 3.1 2.5 4.3 1.8 1.3-.8.5-2.2-1.5-2.4"/></svg>`,
    rose: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5c3.6 0 6 2.5 6 5.6 0 3.7-2.7 6.2-6 6.2s-6-2.5-6-6.2c0-3.1 2.4-5.6 6-5.6Z"/><path d="M9.2 9.5c.8-1.6 4.2-1.8 5.2-.1.8 1.4-.5 3.1-2.4 3.1-1.6 0-2.6-1.1-2.2-2.2.4-.9 1.5-1.1 2.3-.5"/><path d="M12 16.3V21"/><path d="M12 18.5c2-.2 3.5-1.2 4.2-2.5"/></svg>`,
    tulip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 5.5v4.8c0 3 2.2 5.2 5 5.2s5-2.2 5-5.2V5.5l-2.6 2.3L12 4.8 9.6 7.8 7 5.5Z"/><path d="M12 15.5V21"/><path d="M12 20c-2.6-.7-4.5-2.6-5.2-5.2"/><path d="M12 20c2.6-.7 4.5-2.6 5.2-5.2"/></svg>`,
    sunflower: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="11" r="3.4"/><path d="M12 3.2v2.4M12 16.4v4.8M5.2 11h2.4M16.4 11h2.4M7.2 6.2l1.7 1.7M15.1 14.1l1.7 1.7M16.8 6.2l-1.7 1.7M8.9 14.1l-1.7 1.7"/></svg>`,
    sakura: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2 13.6 5l1.6-1.3c.7 2.2-.2 4.5-3.2 6.3-3-1.8-3.9-4.1-3.2-6.3L10.4 5 12 3.2Z"/><path d="M20.2 9.4l-1.2 2 1.7 1.1c-1.8 1.5-4.3 1.3-6.9-.9.8-3.4 2.7-5 5-4.9l.2 2.1 1.2.6Z"/><path d="M3.8 9.4l1.2 2-1.7 1.1c1.8 1.5 4.3 1.3 6.9-.9-.8-3.4-2.7-5-5-4.9l-.2 2.1-1.2.6Z"/><path d="M16.8 19.2c-2.3.5-4.2-.8-4.8-4.4 3.2-.6 5.2.6 6 2.7l-1.5.3.3 1.4Z"/><path d="M7.2 19.2c2.3.5 4.2-.8 4.8-4.4-3.2-.6-5.2.6-6 2.7l1.5.3-.3 1.4Z"/></svg>`,
    lotus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5c2.2 3 2.5 6.4 0 9.5-2.5-3.1-2.2-6.5 0-9.5Z"/><path d="M12 14c3.4-.6 5.8-3.2 6.2-6.8-2.6.6-4.7 2.5-6.2 6.8Z"/><path d="M12 14c-3.4-.6-5.8-3.2-6.2-6.8 2.6.6 4.7 2.5 6.2 6.8Z"/><path d="M4 17.5c2.6.8 5.3 1.2 8 1.2s5.4-.4 8-1.2"/><path d="M7.2 20.2c1.6.4 3.2.6 4.8.6s3.2-.2 4.8-.6"/></svg>`,
    orchid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.8c1.9 1.6 2.2 3.9 0 6.2-2.2-2.3-1.9-4.6 0-6.2Z"/><path d="M12 10c3.6-2.8 7.5-2.2 8.2 1.2.6 2.8-3.2 4.5-8.2 1.2Z"/><path d="M12 10C8.4 7.2 4.5 7.8 3.8 11.2c-.6 2.8 3.2 4.5 8.2 1.2Z"/><path d="M10 13.2c-.8 2.8.6 5.2 2 5.2s2.8-2.4 2-5.2"/></svg>`,
    daisy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10.5" r="2.5"/><ellipse cx="12" cy="5.2" rx="1.5" ry="2.6"/><ellipse cx="12" cy="15.8" rx="1.5" ry="2.6"/><ellipse cx="6.7" cy="10.5" rx="2.6" ry="1.5"/><ellipse cx="17.3" cy="10.5" rx="2.6" ry="1.5"/><path d="M12 18.4V21.5"/></svg>`,
    teddy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="6.5" r="2.6"/><circle cx="17.5" cy="6.5" r="2.6"/><circle cx="12" cy="12.2" r="6.6"/><ellipse cx="12" cy="13.8" rx="2.7" ry="2.1"/><circle cx="9.6" cy="10.5" r=".7" fill="currentColor"/><circle cx="14.4" cy="10.5" r=".7" fill="currentColor"/><path d="M12 12.8v1.4M10.8 14.6c.7.6 1.7.6 2.4 0"/></svg>`,
    birthday: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2c1.2 1.4 1.2 2.7 0 3.5-1.2-.8-1.2-2.1 0-3.5Z"/><path d="M12 6.8v3"/><rect x="6.5" y="9.8" width="11" height="4.4" rx="1.4"/><rect x="4.2" y="14.2" width="15.6" height="5.6" rx="1.6"/><path d="M4.2 17c2 .9 3.6-.9 5.2 0s3.2.9 5.2 0 3.2-.9 5.2 0"/></svg>`,
    marriage: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.2" cy="14.2" r="5.2"/><circle cx="14.8" cy="14.2" r="5.2"/><path d="M14.8 4.2 17.2 6.4 14.8 9 12.4 6.4 14.8 4.2Z"/><path d="M9.2 4.2v1.6M6.5 5.6l1.2 1.1"/></svg>`,
    sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"/><path d="M5 16l.7 1.6L7.3 18l-1.6.7L5 20.3l-.7-1.6L2.7 18l1.6-.7L5 16Z"/></svg>`,
    photo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.6"/><circle cx="8.8" cy="9.5" r="1.6"/><path d="m20.5 15.2-4.6-4.4a1.4 1.4 0 0 0-2 0l-6.4 6.2"/><path d="m14.5 16.5 2-1.8"/></svg>`,
  };

  const PALETTES = {
    rose: {
      pink: "#ff69aa",
      soft: "#ffb6d9",
      white: "#fff0f6",
      rgb: "255, 105, 170",
      btnA: "#f262a2",
      btnB: "#d02e7c",
      hueShift: 0.0,
      glowOuter: "rgba(255, 80, 158, 0.95)",
      glowMid: "rgba(255, 130, 190, 0.95)",
      glowEdge: "rgba(255, 190, 224, 0.98)",
      fillOuter: [255, 90, 162],
      fillMid: [255, 130, 192],
      stroke: [255, 215, 238],
    },
    ruby: {
      pink: "#ff4d6d",
      soft: "#ff9eb0",
      white: "#fff0f3",
      rgb: "255, 77, 109",
      btnA: "#ff4d6d",
      btnB: "#b5173c",
      hueShift: 0.42,
      glowOuter: "rgba(255, 55, 90, 0.95)",
      glowMid: "rgba(255, 110, 135, 0.95)",
      glowEdge: "rgba(255, 185, 200, 0.98)",
      fillOuter: [255, 65, 95],
      fillMid: [255, 115, 140],
      stroke: [255, 205, 215],
    },
    gold: {
      pink: "#ffaa5c",
      soft: "#ffd6a8",
      white: "#fff8f0",
      rgb: "255, 170, 92",
      btnA: "#ffaa5c",
      btnB: "#d96b27",
      hueShift: 0.95,
      glowOuter: "rgba(255, 150, 60, 0.95)",
      glowMid: "rgba(255, 190, 120, 0.95)",
      glowEdge: "rgba(255, 228, 190, 0.98)",
      fillOuter: [255, 155, 65],
      fillMid: [255, 195, 130],
      stroke: [255, 236, 205],
    },
    lavender: {
      pink: "#b57aff",
      soft: "#d9b8ff",
      white: "#f8f0ff",
      rgb: "181, 122, 255",
      btnA: "#b57aff",
      btnB: "#7b3fe4",
      hueShift: -0.78,
      glowOuter: "rgba(165, 95, 255, 0.95)",
      glowMid: "rgba(195, 150, 255, 0.95)",
      glowEdge: "rgba(226, 205, 255, 0.98)",
      fillOuter: [170, 100, 255],
      fillMid: [200, 155, 255],
      stroke: [232, 215, 255],
    },
    ice: {
      pink: "#5cc8ff",
      soft: "#a8e2ff",
      white: "#f0faff",
      rgb: "92, 200, 255",
      btnA: "#5cc8ff",
      btnB: "#1e88d8",
      hueShift: -1.65,
      glowOuter: "rgba(70, 185, 255, 0.95)",
      glowMid: "rgba(135, 212, 255, 0.95)",
      glowEdge: "rgba(205, 240, 255, 0.98)",
      fillOuter: [75, 190, 255],
      fillMid: [140, 215, 255],
      stroke: [215, 244, 255],
    },
    champagne: {
      pink: "#ff9ebb",
      soft: "#ffd8c8",
      white: "#fff8f5",
      rgb: "255, 158, 187",
      btnA: "#f08cae",
      btnB: "#c95a7e",
      hueShift: 0.0,
      glowOuter: "rgba(255, 138, 165, 0.95)",
      glowMid: "rgba(255, 192, 178, 0.95)",
      glowEdge: "rgba(255, 236, 224, 0.98)",
      fillOuter: [255, 142, 170],
      fillMid: [255, 196, 182],
      stroke: [255, 240, 228],
    },
  };

  const SCENE_NATURAL_UI = {
    lilies: "rose",
    "grand-bouquet": "rose",
    roses: "ruby",
    tulips: "rose",
    sunflowers: "gold",
    sakura: "rose",
    lotus: "rose",
    orchids: "lavender",
    daisies: "lavender",
    teddy: "champagne",
    birthday: "rose",
    marriage: "champagne",
    "love-rose": "rose",
  };

  function getActiveSceneMeta(sceneId) {
    if (window.ScenesData && window.ScenesData.getSceneMeta) {
      return window.ScenesData.getSceneMeta(sceneId);
    }
    return {
      id: "lilies",
      name: "Glowing Lilies",
      subtitle: "Stargazer lilies, peonies & hearts",
      icon: "lily",
      eyebrow: "A very important & scientific question",
      defaultQuestion: "Wait\u2026 {name}, do you promise to smile if I show you something pretty?",
      okayLabel: "Okay, show me",
      noLines: [
        "(Nice try, that button is just for decoration)",
        "(Still no? The flowers are waiting for you)",
        "(Okay I'm moving it, click the pink button)",
        "(I know you want to click okay)",
      ],
    };
  }

  function lookupCatalogPiece(slug) {
    const cat = window.ASCII_MAGIC_CATALOG;
    if (!cat || !cat.pieces) return null;
    for (const row of cat.pieces) {
      if (row[0] === slug) {
        return {
          slug: row[0],
          name: row[1],
          catIdx: row[2],
          catName: (cat.cats[row[2]] && cat.cats[row[2]][1]) || "Art",
          cols: row[3],
          rows: row[4],
          fps: row[5],
          tags: row[7],
          note: row[8],
        };
      }
    }
    return null;
  }

  function resolveTheme(colorKey, sceneId) {
    if (!colorKey || colorKey === "auto") {
      const meta = getActiveSceneMeta(sceneId);
      const uiKey = SCENE_NATURAL_UI[sceneId] || (meta && meta.uiPalette) || "rose";
      return { ...(PALETTES[uiKey] || PALETTES.rose), hueShift: 0.0 };
    }
    return PALETTES[colorKey] || { ...PALETTES.rose, hueShift: 0.0 };
  }

  function applyTheme(colorKey, sceneId) {
    const t = resolveTheme(colorKey, sceneId);
    const root = document.documentElement.style;
    root.setProperty("--pink", t.pink);
    root.setProperty("--pink-soft", t.soft);
    root.setProperty("--rose-white", t.white);
    root.setProperty("--accent-rgb", t.rgb);
    root.setProperty("--btn-a", t.btnA);
    root.setProperty("--btn-b", t.btnB);
    return t;
  }

  const generator = document.getElementById("generator");
  const modeTabs = document.getElementById("gen-mode-tabs");
  const panelScene = document.getElementById("panel-scene");
  const panelLibrary = document.getElementById("panel-library");
  const panelPhoto = document.getElementById("panel-photo");
  const panelAscii3d = document.getElementById("panel-ascii3d");

  const a3dGpuBadge = document.getElementById("a3d-gpu-badge");
  const a3dDropzone = document.getElementById("a3d-dropzone");
  const a3dFileInput = document.getElementById("a3d-file-input");
  const a3dPreviewImg = document.getElementById("a3d-preview-img");
  const a3dDropPrompt = document.getElementById("a3d-drop-prompt");
  const a3dStylePills = document.getElementById("a3d-style-pills");
  const a3dCameraPills = document.getElementById("a3d-camera-pills");
  const a3dStatusLine = document.getElementById("a3d-status-line");

  const scenePicker = document.getElementById("scene-picker");
  const sceneActiveSub = document.getElementById("scene-active-sub");
  const roseStyleRow = document.getElementById("rose-style-row");
  const roseStylePills = document.getElementById("rose-style-pills");

  const libActiveName = document.getElementById("lib-active-name");
  const libSearchInput = document.getElementById("lib-search");
  const libStyleBtn = document.getElementById("lib-style-btn");
  const libCatsEl = document.getElementById("lib-cats");
  const libGridEl = document.getElementById("lib-grid");

  const photoStatus = document.getElementById("photo-status");
  const photoDropzone = document.getElementById("photo-dropzone");
  const photoFileInput = document.getElementById("photo-file-input");
  const photoPreviewImg = document.getElementById("photo-preview-img");
  const photoDropPrompt = document.getElementById("photo-drop-prompt");
  const photoMotionPills = document.getElementById("photo-motion-pills");
  const photoSurfacePills = document.getElementById("photo-surface-pills");
  const photoWordInput = document.getElementById("photo-word-input");

  const nameInput = document.getElementById("name-input");
  const songInput = document.getElementById("song-input");
  const msgInput = document.getElementById("msg-input");
  const colorPicker = document.getElementById("color-picker");
  const generatedUrlInput = document.getElementById("generated-url");
  const genHint = document.getElementById("gen-hint");
  const btnCopy = document.getElementById("btn-copy");
  const btnPreview = document.getElementById("btn-preview");

  const gate = document.getElementById("gate");
  const gateEmblem = document.getElementById("gate-emblem");
  const gateEyebrow = document.getElementById("gate-eyebrow");
  const gateQuestion = document.getElementById("gate-question");
  const gateSub = document.getElementById("gate-sub");
  const btnOkay = document.getElementById("btn-okay");
  const btnNo = document.getElementById("btn-no");
  const stage = document.getElementById("stage");
  let canvas = document.getElementById("scene-canvas");
  const btnBackGen = document.getElementById("btn-back-gen");
  const stageCtrlBtn = document.getElementById("stage-ctrl-btn");
  const stageStyleBtn = document.getElementById("stage-style-btn");
  const exportWrap = document.getElementById("export-wrap");
  const exportBtn = document.getElementById("stage-export-btn");
  const exportMenu = document.getElementById("export-menu");
  const exportPngBtn = document.getElementById("export-png-btn");
  const exportRecBtn = document.getElementById("export-rec-btn");
  const exportStatus = document.getElementById("export-status");
  const hudName = document.getElementById("hud-name");
  const hudStats = document.getElementById("hud-stats");
  const hudLetters = document.getElementById("hud-letters");
  const musicDock = document.getElementById("music-dock");
  const musicToggle = document.getElementById("music-toggle");
  const musicLabel = document.getElementById("music-label");
  const spotifyWrap = document.getElementById("spotify-wrap");
  const spotifyToggle = document.getElementById("spotify-toggle");
  const spotifyToggleLabel = document.getElementById("spotify-toggle-label");
  const spotifyOpen = document.getElementById("spotify-open");
  const spotifyHost = document.getElementById("spotify-host");
  const ytHost = document.getElementById("yt-host");

  const activeSceneMeta = getActiveSceneMeta(rawScene);
  const activeLibInfo = isLibMode ? lookupCatalogPiece(rawLib) : null;

  const reduceMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  const prefersReducedMotion = () => Boolean(reduceMotionQuery && reduceMotionQuery.matches);
  const a11yLive = document.getElementById("a11y-live");
  let a11yLiveSeq = 0;
  function announce(message) {
    if (!a11yLive || !message) return;
    a11yLiveSeq += 1;
    // Toggle a trailing space to make repeated identical messages announce reliably.
    a11yLive.textContent = a11yLiveSeq % 2 ? `${message} ` : message;
  }

  let ctx2d = null;
  let sim = null;
  let simPromise = null;
  let animId = null;
  let startTime = 0;
  let noCount = 0;
  let running = false;
  let resizeTimer = null;
  let ytIframe = null;
  let musicState = "paused"; // "playing" | "paused" | "blocked"
  let ytReadyForMessages = false;
  let ytPlaybackCheckTimer = null;
  let ytTrackTitle = "";
  let ytConfirmedPlaying = false;
  let ytUserPaused = false;

  const RECORD_LOOP_MS = 8000;
  let recorder = null;
  let recordStream = null;
  let recordTimer = null;
  let recordTick = null;
  let recordChunks = [];
  let recordMime = "";
  let recordStart = 0;
  let exportStatusTimer = null;
  let isExporting = false;
  let exportCancelled = false;
  let lastExportResult = null;

  function parseSongUrl(raw) {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    let url;
    try {
      url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : "https://" + trimmed);
    } catch (_) {
      return null;
    }
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { type: "youtube", id, share: `https://youtu.be/${id}` };
      }
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const v = url.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return { type: "youtube", id: v, share: `https://youtu.be/${v}` };
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if ((parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") && parts[1] && /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])) {
        return { type: "youtube", id: parts[1], share: `https://youtu.be/${parts[1]}` };
      }
    }

    if (host === "open.spotify.com") {
      const parts = url.pathname.split("/").filter(Boolean);
      const offset = parts[0] && parts[0].startsWith("intl-") ? 1 : 0;
      const kind = parts[offset];
      const id = parts[offset + 1];
      if (["track", "album", "playlist", "episode"].includes(kind) && id && /^[a-zA-Z0-9]{10,40}$/.test(id)) {
        return { type: "spotify", kind, id, share: `https://open.spotify.com/${kind}/${id}` };
      }
    }
    return null;
  }

  function cleanBaseUrl() {
    const u = new URL(window.location.href);
    u.search = "";
    u.hash = "";
    return u;
  }

  function initGeneratorMode() {
    generator.classList.remove("hidden");
    gate.classList.add("hidden");

    const catalog = (window.ScenesData && window.ScenesData.SCENE_CATALOG) || [activeSceneMeta];
    const amaCat = window.ASCII_MAGIC_CATALOG || { cats: [], pieces: [] };

    let genMode = "scene"; // "scene" | "library" | "photo"
    let selectedScene = activeSceneMeta.id || "lilies";
    let selectedRoseStyle = ["stardust", "smoke", "velvet"].includes(rawRoseStyle) ? rawRoseStyle : "stardust";
    let selectedColor = rawColor && (rawColor === "auto" || PALETTES[rawColor]) ? rawColor : "auto";

    // Library state
    let selectedLibSlug = "aurora-curtains";
    let selectedLibCat = -1; // -1 = all
    let libGlowStyle = "glow";

    // Photo state
    let selectedSample = "aurora";
    let selectedPhotoHashData = ""; // #p=<compact dataUrl>
    let selectedPhotoKey = "";      // &pk=<localStorage key>
    let selectedMotion = "bloom";
    let selectedSurface = "glyphs";

    // ASCII 3D Studio state
    let selectedA3dSample = "alley";
    let selectedA3dStyle = "alley";
    let selectedA3dCam = "orbit";
    let selectedA3dPhotoHash = "";
    let selectedA3dPhotoKey = "";
    let localA3dSeq = null;
    let a3dBusy = false;
    let a3dWebGpuOk = false;

    // 1. Populate 13 Bouquet/Occasion chips
    if (scenePicker) {
      scenePicker.innerHTML = "";
      for (const sc of catalog) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "scene-chip" + (sc.id === selectedScene ? " is-active" : "");
        btn.dataset.scene = sc.id;
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", String(sc.id === selectedScene));
        btn.tabIndex = sc.id === selectedScene ? 0 : -1;
        btn.title = `${sc.name} — ${sc.subtitle}`;
        const svg = SCENE_ICONS[sc.icon] || SCENE_ICONS.lily;
        btn.innerHTML = `<span class="scene-chip-icon" aria-hidden="true">${svg}</span><span class="scene-chip-label">${sc.name}</span>`;
        scenePicker.appendChild(btn);
      }
    }

    // 2. Populate 734-Piece Categories + Searchable Grid
    function renderLibCategories() {
      if (!libCatsEl) return;
      libCatsEl.innerHTML = "";
      const cats = [{ idx: -1, label: `All (${amaCat.pieces.length})` }].concat(
        amaCat.cats.map((c, idx) => ({ idx, label: c[1] }))
      );
      cats.forEach((c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cat-pill" + (selectedLibCat === c.idx ? " is-active" : "");
        b.textContent = c.label;
        b.dataset.cat = String(c.idx);
        b.setAttribute("role", "tab");
        b.id = `libcat-${c.idx}`;
        b.setAttribute("aria-selected", String(selectedLibCat === c.idx));
        b.setAttribute("aria-controls", "lib-grid");
        b.tabIndex = selectedLibCat === c.idx ? 0 : -1;
        libCatsEl.appendChild(b);
      });
    }

    function renderLibGrid() {
      if (!libGridEl) return;
      const q = (libSearchInput ? libSearchInput.value : "").trim().toLowerCase();
      libGridEl.innerHTML = "";
      const matches = [];
      for (const row of amaCat.pieces) {
        if (selectedLibCat >= 0 && row[2] !== selectedLibCat) continue;
        if (q) {
          const hay = `${row[0]} ${row[1]} ${row[7] || ""}`.toLowerCase();
          if (!hay.includes(q)) continue;
        }
        matches.push(row);
      }

      const shown = matches.slice(0, 64);
      if (shown.length === 0) {
        libGridEl.innerHTML = `<div class="lib-item-meta" style="grid-column:1/-1;padding:10px">No matching pieces found.</div>`;
        return;
      }

      for (const row of shown) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lib-item" + (row[0] === selectedLibSlug ? " is-active" : "");
        btn.dataset.slug = row[0];
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", String(row[0] === selectedLibSlug));
        const catTitle = (amaCat.cats[row[2]] && amaCat.cats[row[2]][1]) || "";
        btn.title = row[7] ? `${row[1]} (${catTitle}) — ${row[7].replace(/,/g, ", ")}` : row[1];
        btn.innerHTML = `<span class="lib-item-title">${row[1]}</span><span class="lib-item-meta">${catTitle} · ${row[3]}×${row[4]}</span>`;
        libGridEl.appendChild(btn);
      }
      if (matches.length > 64) {
        const more = document.createElement("div");
        more.className = "lib-item-meta";
        more.style.cssText = "grid-column:1/-1;text-align:center;padding:6px 4px;";
        more.textContent = `Showing 64 of ${matches.length} — type in search to filter all 734`;
        libGridEl.appendChild(more);
      }
    }

    // 3. Handle Photo Intake (Drop / Browse / Ctrl+V / Starters)
    function applyStarter(kind, opts = {}) {
      if (!window.PhotoEngineGL) return;
      selectedSample = kind;
      selectedPhotoHashData = "";
      selectedPhotoKey = "";
      const sampleCv = window.PhotoEngineGL.generateSampleCanvas(kind);
      photoPreviewImg.src = sampleCv.toDataURL("image/png");
      photoPreviewImg.classList.remove("hidden");
      photoDropPrompt.innerHTML = `<span class="photo-drop-title">Starter: ${kind[0].toUpperCase() + kind.slice(1)}</span><span class="photo-drop-hint">Or drop/paste any Pinterest photo to replace</span>`;
      if (photoStatus) photoStatus.textContent = `Ready · Starter preset`;
      photoDropzone.parentElement.querySelectorAll(".starter-pill").forEach((b) => {
        const active = b.dataset.sample === kind;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      if (kind === "aurora" && selectedMotion !== "aurora") {
        setPhotoMotion("aurora");
      }
      syncUrl();
      if (opts.announce) announce(`Starter photo: ${kind}`);
    }

    const PHOTO_CACHE_PREFIX = "gl_photo_";
    const PHOTO_CACHE_ORDER_KEY = "gl_photos_order";
    const PHOTO_CACHE_MAX = 3;

    function cacheUploadedPhoto(pk, dataUrl) {
      try {
        // Track newest-first; keys are random, so storage order can't reveal recency.
        const order = [pk];
        let prevOrder = [];
        try {
          const parsed = JSON.parse(localStorage.getItem(PHOTO_CACHE_ORDER_KEY) || "[]");
          if (Array.isArray(parsed)) prevOrder = parsed;
        } catch (_) { }
        const addOld = (oldPk) => {
          if (order.length >= PHOTO_CACHE_MAX || typeof oldPk !== "string" || order.includes(oldPk)) return;
          if (localStorage.getItem(PHOTO_CACHE_PREFIX + oldPk) !== null) order.push(oldPk);
        };
        for (const oldPk of prevOrder) addOld(oldPk);
        // Adopt untracked gl_photo_* entries left by older builds into remaining slots.
        if (order.length < PHOTO_CACHE_MAX) {
          for (let i = 0; i < localStorage.length && order.length < PHOTO_CACHE_MAX; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(PHOTO_CACHE_PREFIX)) addOld(key.slice(PHOTO_CACHE_PREFIX.length));
          }
        }
        // Remove photos beyond the newest 3 BEFORE writing the new one, so full storage
        // is reclaimed first; if the new photo is larger than the freed slot, evict the
        // oldest kept photo too and retry.
        for (; ;) {
          const keep = new Set(order);
          for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (key && key.startsWith(PHOTO_CACHE_PREFIX) && !keep.has(key.slice(PHOTO_CACHE_PREFIX.length))) {
              localStorage.removeItem(key);
            }
          }
          try {
            localStorage.setItem(PHOTO_CACHE_PREFIX + pk, dataUrl);
            break;
          } catch (err) {
            if (order.length <= 1) throw err;
            order.pop();
          }
        }
        localStorage.setItem(PHOTO_CACHE_ORDER_KEY, JSON.stringify(order));
      } catch (_) { }
    }

    function handlePhotoSource(imgOrFile, sourceLabel) {
      if (!window.PhotoEngineGL) return;
      const processImg = (imgEl) => {
        const maxSide = 840;
        const sc = Math.min(1, maxSide / Math.max(imgEl.naturalWidth || imgEl.width, imgEl.naturalHeight || imgEl.height));
        const w = Math.max(32, Math.round((imgEl.naturalWidth || imgEl.width) * sc));
        const h = Math.max(32, Math.round((imgEl.naturalHeight || imgEl.height) * sc));
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        cv.getContext("2d").drawImage(imgEl, 0, 0, w, h);

        const compact = window.PhotoEngineGL.encodeCompactShareDataUrl(cv);
        const hdUrl = cv.toDataURL("image/webp", 0.85);
        const pk = Math.random().toString(36).slice(2, 10);
        // Keep up to 3 recent uploaded images locally so Open Link renders full HD on this browser
        cacheUploadedPhoto(pk, hdUrl);

        selectedSample = "";
        selectedPhotoHashData = compact;
        selectedPhotoKey = pk;
        photoPreviewImg.src = hdUrl;
        photoPreviewImg.classList.remove("hidden");
        photoDropPrompt.innerHTML = `<span class="photo-drop-title">Custom photo loaded (${w}×${h})</span><span class="photo-drop-hint">Embedded in share link (${Math.round(compact.length / 102) / 10} KB)</span>`;
        if (photoStatus) photoStatus.textContent = "Ready · Shareable anywhere!";
        photoDropzone.parentElement.querySelectorAll(".starter-pill").forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        syncUrl();
        announce(sourceLabel ? `${sourceLabel} photo loaded, ${w} by ${h}` : `Photo loaded, ${w} by ${h}`);
      };

      if (imgOrFile instanceof File || imgOrFile instanceof Blob) {
        const url = URL.createObjectURL(imgOrFile);
        window.PhotoEngineGL.loadImageFromBlobOrUrl(url)
          .then((img) => {
            processImg(img);
            URL.revokeObjectURL(url);
          })
          .catch(() => {
            URL.revokeObjectURL(url);
            if (genHint) genHint.textContent = "Could not read that image file.";
            announce("Could not read that image file");
          });
      }
    }

    function setPhotoMotion(m, opts = {}) {
      selectedMotion = m;
      if (photoMotionPills) {
        photoMotionPills.querySelectorAll(".mini-pill-btn").forEach((b) => {
          const active = b.dataset.motion === m;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
      }
      if (opts.announce) announce(`Motion: ${m}`);
    }

    function setPhotoSurface(s, opts = {}) {
      selectedSurface = s;
      if (photoSurfacePills) {
        photoSurfacePills.querySelectorAll(".mini-pill-btn").forEach((b) => {
          const active = b.dataset.surface === s;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
      }
      if (opts.announce) announce(`Surface: ${s}`);
    }

    function buildActiveShareUrl(forPreviewOrCopy) {
      const nameVal = nameInput.value.trim();
      const songVal = songInput.value.trim();
      const msgVal = msgInput ? msgInput.value.trim() : "";
      const u = cleanBaseUrl();

      if (genMode === "scene") {
        const finalName = nameVal || (forPreviewOrCopy ? "" : "Sarah");
        if (finalName) u.searchParams.set("name", finalName);
        if (selectedScene && selectedScene !== "lilies") u.searchParams.set("v", selectedScene);
        if (selectedScene === "love-rose" && selectedRoseStyle && selectedRoseStyle !== "stardust") {
          u.searchParams.set("rstyle", selectedRoseStyle);
        }
      } else if (genMode === "library") {
        if (nameVal) u.searchParams.set("name", nameVal);
        u.searchParams.set("lib", selectedLibSlug);
        if (libGlowStyle !== "glow") u.searchParams.set("style", libGlowStyle);
      } else if (genMode === "ascii3d") {
        u.searchParams.set("a3d", "1");
        if (nameVal) u.searchParams.set("name", nameVal);
        u.searchParams.set("a3dstyle", selectedA3dStyle);
        u.searchParams.set("cam", selectedA3dCam);
        if (selectedA3dPhotoHash) {
          if (selectedA3dPhotoKey) u.searchParams.set("pk", selectedA3dPhotoKey);
          u.hash = "p=" + encodeURIComponent(selectedA3dPhotoHash);
        } else {
          u.searchParams.set("sample", selectedA3dSample || "alley");
        }
      } else {
        if (nameVal) u.searchParams.set("name", nameVal);
        if (selectedPhotoHashData) {
          if (selectedPhotoKey) u.searchParams.set("pk", selectedPhotoKey);
          u.hash = "p=" + encodeURIComponent(selectedPhotoHashData);
        } else {
          u.searchParams.set("sample", selectedSample || "aurora");
        }
        if (selectedMotion !== "bloom") u.searchParams.set("mot", selectedMotion);
        if (selectedSurface !== "glyphs") u.searchParams.set("surf", selectedSurface);
        const wv = photoWordInput ? photoWordInput.value.trim() : "";
        if (wv) u.searchParams.set("w", wv);
      }

      const parsedSong = parseSongUrl(songVal);
      if (parsedSong) u.searchParams.set("song", parsedSong.share);
      if (msgVal) u.searchParams.set("msg", msgVal.slice(0, 120));
      if (selectedColor && selectedColor !== "auto" && PALETTES[selectedColor]) {
        u.searchParams.set("c", selectedColor);
      }
      return u.toString();
    }

    function syncCopyText() {
      if (genMode === "scene") {
        const meta = getActiveSceneMeta(selectedScene);
        if (sceneActiveSub) sceneActiveSub.textContent = meta.subtitle;
        if (roseStyleRow) roseStyleRow.classList.toggle("hidden", selectedScene !== "love-rose");
        if (msgInput) {
          const previewQ = meta.defaultQuestion.replace(/\{name\}/g, nameInput.value.trim() || "Sarah");
          msgInput.placeholder = `Optional question (Default: "${previewQ.slice(0, 38)}…")`;
        }
        applyTheme(selectedColor, selectedScene);
      } else if (genMode === "library") {
        const info = lookupCatalogPiece(selectedLibSlug);
        if (libActiveName && info) libActiveName.textContent = info.name;
        if (msgInput) msgInput.placeholder = "Optional: Custom gate question (use {name})";
        applyTheme(selectedColor, "lilies");
      } else if (genMode === "ascii3d") {
        if (msgInput) msgInput.placeholder = "Optional: Custom gate question (use {name})";
        applyTheme(selectedColor, "lilies");
      } else {
        if (msgInput) msgInput.placeholder = "Optional: Custom gate question (use {name})";
        applyTheme(selectedColor, "orchids");
      }
    }

    function getGridColumns(gridEl) {
      if (!gridEl) return 1;
      const children = Array.from(gridEl.children).filter(
        (el) => el.nodeType === 1 && !el.classList.contains("lib-item-meta")
      );
      if (children.length <= 1) return children.length || 1;
      const firstTop = children[0].offsetTop;
      let cols = 0;
      for (const child of children) {
        if (Math.abs(child.offsetTop - firstTop) > 2) break;
        cols += 1;
      }
      return Math.max(1, cols);
    }

    function setRovingTabindex(items, activeIndex) {
      items.forEach((el, i) => {
        el.tabIndex = i === activeIndex ? 0 : -1;
      });
    }

    function setupRovingRadioGroup(container, itemSelector, { onSelect, columns = () => 1 } = {}) {
      if (!container) return { refresh: () => { } };
      const getItems = () => Array.from(container.querySelectorAll(itemSelector));
      const getActiveIndex = (items) => {
        const selected = items.findIndex((el) => el.getAttribute("aria-checked") === "true");
        if (selected >= 0) return selected;
        const focusIdx = items.findIndex((el) => el === document.activeElement);
        return focusIdx >= 0 ? focusIdx : 0;
      };
      const selectItem = (items, index, moveFocus) => {
        if (!items[index]) return;
        setRovingTabindex(items, index);
        if (onSelect) onSelect(items[index], index, items);
        if (moveFocus) items[index].focus();
      };

      container.addEventListener("keydown", (e) => {
        const items = getItems();
        if (!items.length) return;
        const current = items.indexOf(document.activeElement);
        if (current < 0) return;
        const cols = Math.max(1, columns(items) || 1);
        let next = null;
        switch (e.key) {
          case "ArrowRight": next = (current + 1) % items.length; break;
          case "ArrowLeft": next = (current - 1 + items.length) % items.length; break;
          case "ArrowDown": next = (current + cols) % items.length; break;
          case "ArrowUp": next = (current - cols + items.length) % items.length; break;
          case "Home": next = 0; break;
          case "End": next = items.length - 1; break;
          case "Enter":
          case " ":
            e.preventDefault();
            selectItem(items, current, false);
            return;
          default:
            return;
        }
        e.preventDefault();
        selectItem(items, next, true);
      });

      container.addEventListener("click", (e) => {
        const items = getItems();
        const item = e.target.closest(itemSelector);
        if (!item || !container.contains(item)) return;
        const idx = items.indexOf(item);
        if (idx >= 0) setRovingTabindex(items, idx);
      });

      const refresh = () => {
        const items = getItems();
        if (!items.length) return;
        setRovingTabindex(items, getActiveIndex(items));
      };
      refresh();
      return { refresh };
    }

    function syncUrl() {
      generatedUrlInput.value = buildActiveShareUrl(false);
      const songVal = songInput.value.trim();
      if (songVal && !parseSongUrl(songVal)) {
        const msg = "Paste a valid YouTube or Spotify song link (or leave empty).";
        if (genHint.textContent !== msg) announce(msg);
        genHint.textContent = msg;
      } else {
        genHint.textContent = "";
      }
    }

    function switchMode(newMode) {
      genMode = newMode;
      const tabs = Array.from(modeTabs.querySelectorAll(".mode-tab"));
      tabs.forEach((t) => {
        const active = t.dataset.mode === newMode;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
        t.tabIndex = active ? 0 : -1;
      });
      panelScene.classList.toggle("hidden", newMode !== "scene");
      panelLibrary.classList.toggle("hidden", newMode !== "library");
      panelPhoto.classList.toggle("hidden", newMode !== "photo");
      if (panelAscii3d) panelAscii3d.classList.toggle("hidden", newMode !== "ascii3d");
      syncCopyText();
      syncUrl();
    }

    if (modeTabs) {
      modeTabs.addEventListener("click", (e) => {
        const tab = e.target.closest(".mode-tab");
        if (tab && tab.dataset.mode) switchMode(tab.dataset.mode);
      });
      modeTabs.addEventListener("keydown", (e) => {
        const tabs = Array.from(modeTabs.querySelectorAll(".mode-tab"));
        const current = tabs.indexOf(document.activeElement);
        if (current < 0) return;
        let next = null;
        if (e.key === "ArrowRight") next = (current + 1) % tabs.length;
        else if (e.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        if (next === null) return;
        e.preventDefault();
        switchMode(tabs[next].dataset.mode);
        tabs[next].focus();
      });
    }

    const selectColor = (btn) => {
      selectedColor = btn.dataset.theme || "auto";
      colorPicker.querySelectorAll(".swatch").forEach((s) => {
        const active = s === btn;
        s.classList.toggle("is-active", active);
        s.setAttribute("aria-checked", String(active));
        s.tabIndex = active ? 0 : -1;
      });
      syncCopyText();
      syncUrl();
      announce(`Color: ${btn.getAttribute("aria-label") || selectedColor}`);
    };

    if (colorPicker) {
      colorPicker.querySelectorAll(".swatch").forEach((s) => {
        s.setAttribute("role", "radio");
        s.setAttribute("aria-checked", String((s.dataset.theme || "auto") === selectedColor));
        s.tabIndex = (s.dataset.theme || "auto") === selectedColor ? 0 : -1;
      });
      const colorRoving = setupRovingRadioGroup(colorPicker, ".swatch", {
        columns: () => 1,
        onSelect: (btn) => selectColor(btn),
      });
      colorPicker.addEventListener("click", (e) => {
        const btn = e.target.closest(".swatch");
        if (!btn) return;
        selectColor(btn);
        colorRoving.refresh();
      });
    }

    const selectScene = (chip) => {
      selectedScene = chip.dataset.scene || "lilies";
      scenePicker.querySelectorAll(".scene-chip").forEach((c) => {
        const active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-checked", String(active));
        c.tabIndex = active ? 0 : -1;
      });
      syncCopyText();
      syncUrl();
    };

    if (scenePicker) {
      setupRovingRadioGroup(scenePicker, ".scene-chip", {
        columns: () => getGridColumns(scenePicker),
        onSelect: (chip) => selectScene(chip),
      });
      scenePicker.addEventListener("click", (e) => {
        const chip = e.target.closest(".scene-chip");
        if (chip) selectScene(chip);
      });
    }

    if (roseStylePills) {
      roseStylePills.querySelectorAll(".mini-pill-btn").forEach((b) => {
        const active = b.dataset.rstyle === selectedRoseStyle;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      roseStylePills.addEventListener("click", (e) => {
        const b = e.target.closest(".mini-pill-btn");
        if (!b || !b.dataset.rstyle) return;
        selectedRoseStyle = b.dataset.rstyle;
        roseStylePills.querySelectorAll(".mini-pill-btn").forEach((el) => {
          const active = el === b;
          el.classList.toggle("is-active", active);
          el.setAttribute("aria-pressed", String(active));
        });
        syncUrl();
        announce(`Rose style: ${b.textContent.trim()}`);
      });
    }

    if (libCatsEl) {
      libCatsEl.addEventListener("click", (e) => {
        const p = e.target.closest(".cat-pill");
        if (!p) return;
        selectedLibCat = parseInt(p.dataset.cat, 10);
        renderLibCategories();
        renderLibGrid();
        const active = libCatsEl.querySelector(".cat-pill.is-active");
        if (active) active.focus();
      });
      libCatsEl.addEventListener("keydown", (e) => {
        const pills = Array.from(libCatsEl.querySelectorAll(".cat-pill"));
        const current = pills.indexOf(document.activeElement);
        if (current < 0) return;
        let next = null;
        if (e.key === "ArrowRight") next = (current + 1) % pills.length;
        else if (e.key === "ArrowLeft") next = (current - 1 + pills.length) % pills.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = pills.length - 1;
        if (next === null) return;
        e.preventDefault();
        pills[next].click();
      });
    }

    if (libGridEl) {
      libGridEl.addEventListener("click", (e) => {
        const item = e.target.closest(".lib-item");
        if (!item) return;
        selectedLibSlug = item.dataset.slug;
        libGridEl.querySelectorAll(".lib-item").forEach((el) => {
          const active = el === item;
          el.classList.toggle("is-active", active);
          el.setAttribute("aria-selected", String(active));
        });
        syncCopyText();
        syncUrl();
      });
      libGridEl.addEventListener("keydown", (e) => {
        const items = Array.from(libGridEl.querySelectorAll(".lib-item"));
        const current = items.indexOf(document.activeElement);
        if (current < 0) return;
        const cols = getGridColumns(libGridEl);
        let next = null;
        if (e.key === "ArrowRight") next = current + 1;
        else if (e.key === "ArrowLeft") next = current - 1;
        else if (e.key === "ArrowDown") next = current + cols;
        else if (e.key === "ArrowUp") next = current - cols;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = items.length - 1;
        if (next === null) return;
        e.preventDefault();
        const idx = Math.max(0, Math.min(items.length - 1, next));
        items[idx].click();
        items[idx].focus();
      });
    }

    if (libSearchInput) {
      libSearchInput.addEventListener("input", renderLibGrid);
    }

    if (libStyleBtn) {
      libStyleBtn.setAttribute("aria-pressed", String(libGlowStyle === "glow"));
      libStyleBtn.addEventListener("click", () => {
        libGlowStyle = libGlowStyle === "glow" ? "native" : "glow";
        const glowing = libGlowStyle === "glow";
        libStyleBtn.classList.toggle("is-active", glowing);
        libStyleBtn.setAttribute("aria-pressed", String(glowing));
        libStyleBtn.textContent = glowing ? "Neon Glow" : "Native";
        syncUrl();
        announce(`ASCII style: ${glowing ? "Neon Glow" : "Native"}`);
      });
    }

    if (photoDropzone) {
      photoDropzone.addEventListener("click", () => photoFileInput.click());
      photoDropzone.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          photoFileInput.click();
        }
      });
      photoDropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        photoDropzone.classList.add("is-drag");
      });
      photoDropzone.addEventListener("dragleave", () => photoDropzone.classList.remove("is-drag"));
      photoDropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        photoDropzone.classList.remove("is-drag");
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f && f.type.startsWith("image/")) handlePhotoSource(f, "Dropped");
      });
    }

    if (photoFileInput) {
      photoFileInput.addEventListener("change", () => {
        const f = photoFileInput.files && photoFileInput.files[0];
        if (f) handlePhotoSource(f, "Uploaded");
      });
    }

    document.addEventListener("paste", (e) => {
      if (genMode !== "photo") return;
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) handlePhotoSource(blob, "Pasted");
          break;
        }
      }
    });

    panelPhoto.querySelectorAll(".starter-pill").forEach((b) => {
      b.addEventListener("click", () => applyStarter(b.dataset.sample, { announce: true }));
    });

    if (photoMotionPills) {
      photoMotionPills.addEventListener("click", (e) => {
        const b = e.target.closest(".mini-pill-btn");
        if (!b) return;
        setPhotoMotion(b.dataset.motion, { announce: true });
        syncUrl();
      });
    }

    if (photoSurfacePills) {
      photoSurfacePills.addEventListener("click", (e) => {
        const b = e.target.closest(".mini-pill-btn");
        if (!b) return;
        setPhotoSurface(b.dataset.surface, { announce: true });
        syncUrl();
      });
    }

    if (photoWordInput) photoWordInput.addEventListener("input", syncUrl);

    nameInput.addEventListener("input", () => {
      syncCopyText();
      syncUrl();
    });
    songInput.addEventListener("input", syncUrl);
    if (msgInput) msgInput.addEventListener("input", syncUrl);

    const onEnter = (e) => {
      if (e.key === "Enter" && document.activeElement !== libSearchInput) {
        e.preventDefault();
        btnPreview.click();
      }
    };
    nameInput.addEventListener("keydown", onEnter);
    songInput.addEventListener("keydown", onEnter);
    if (msgInput) msgInput.addEventListener("keydown", onEnter);

    function validateBeforeAction() {
      const val = nameInput.value.trim();
      if (genMode === "scene" && !val) {
        genHint.textContent = "Type a name first.";
        announce("Type a name first");
        nameInput.focus();
        return false;
      }
      const songVal = songInput.value.trim();
      if (songVal && !parseSongUrl(songVal)) {
        genHint.textContent = "That doesn't look like a YouTube or Spotify link.";
        announce("That doesn't look like a YouTube or Spotify link");
        songInput.focus();
        return false;
      }
      return true;
    }

    btnCopy.addEventListener("click", async () => {
      if (!validateBeforeAction()) return;
      const shareUrl = buildActiveShareUrl(true);
      generatedUrlInput.value = shareUrl;
      try {
        await navigator.clipboard.writeText(shareUrl);
        genHint.textContent = "Link copied! Ready to send.";
        announce("Link copied to clipboard");
      } catch (_) {
        generatedUrlInput.select();
        document.execCommand("copy");
        genHint.textContent = "Link selected and copied!";
        announce("Link copied to clipboard");
      }
    });

    btnPreview.addEventListener("click", () => {
      if (!validateBeforeAction()) return;
      if (genMode === "ascii3d" && localA3dSeq) {
        rawName = nameInput.value.trim().slice(0, 36);
        rawColor = selectedColor || "auto";
        rawA3dCam = selectedA3dCam;
        rawA3dStyle = selectedA3dStyle;
        isAscii3DMode = true;
        isPhotoMode = false;
        isSharedExperience = true;
        window.__LUMINOUS_LOCAL_A3D__ = localA3dSeq;
        initBouquetMode();
        return;
      }
      window.location.href = buildActiveShareUrl(true);
    });

    function applyA3dStarter(kind, opts = {}) {
      if (!window.Ascii3DWeb) return;
      selectedA3dSample = kind;
      selectedA3dPhotoHash = "";
      selectedA3dPhotoKey = "";
      localA3dSeq = null;
      const cv = kind === "alley"
        ? window.Ascii3DWeb.generateAlleySampleCanvas()
        : (window.PhotoEngineGL ? window.PhotoEngineGL.generateSampleCanvas(kind) : window.Ascii3DWeb.generateAlleySampleCanvas());
      if (a3dPreviewImg) {
        a3dPreviewImg.src = cv.toDataURL("image/png");
        a3dPreviewImg.classList.remove("hidden");
      }
      if (a3dDropPrompt) {
        a3dDropPrompt.innerHTML = `<span class="photo-drop-title">Starter: ${kind[0].toUpperCase() + kind.slice(1)}</span><span class="photo-drop-hint">Drop any photo or short video clip (≤10s) to replace</span>`;
      }
      if (a3dStatusLine) a3dStatusLine.textContent = `Ready · Starter ${kind} (${selectedA3dStyle} · ${selectedA3dCam})`;
      if (panelAscii3d) {
        panelAscii3d.querySelectorAll("[data-a3d-sample]").forEach((b) => {
          const active = b.dataset.a3dSample === kind;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
      }
      syncUrl();
      if (opts.announce) announce(`ASCII 3D starter: ${kind}`);
    }

    async function handleA3dFile(file) {
      if (!file || !window.Ascii3DWeb || a3dBusy) return;
      const isVid = file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name);
      const isImg = file.type.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(file.name);
      if (!isVid && !isImg) return;

      if (isVid) {
        if (!a3dWebGpuOk) {
          if (a3dStatusLine) a3dStatusLine.textContent = "Short-clip video to ASCII 3D requires WebGPU (available in Edge/Chrome 113+). Photo mode works on any browser.";
          announce("Short-clip video requires WebGPU");
          return;
        }
        a3dBusy = true;
        if (a3dStatusLine) a3dStatusLine.textContent = `Analyzing ${file.name} locally on WebGPU (Depth Anything V2 Small)...`;
        try {
          localA3dSeq = await window.Ascii3DWeb.analyzeVideoToAscii3D(file, {
            maxDurationSec: 10,
            sampleFps: 12,
            onProgress: (msg) => { if (a3dStatusLine) a3dStatusLine.textContent = msg; },
          });
          selectedA3dPhotoHash = "";
          selectedA3dPhotoKey = "";
          if (a3dDropPrompt) {
            a3dDropPrompt.innerHTML = `<span class="photo-drop-title">Local Video Ready (${localA3dSeq.width}×${localA3dSeq.height}, ${localA3dSeq.frames.length} depth frames)</span><span class="photo-drop-hint">Click Open link to launch locally — nothing uploaded</span>`;
          }
          if (a3dStatusLine) a3dStatusLine.textContent = `Video ready (${localA3dSeq.depthSource}) · Click Open link to preview & export`;
          announce("Local video analyzed on WebGPU");
        } catch (err) {
          localA3dSeq = null;
          if (a3dStatusLine) a3dStatusLine.textContent = err.message || "Could not analyze local video.";
        } finally {
          a3dBusy = false;
        }
        return;
      }

      if (window.PhotoEngineGL) {
        const objUrl = URL.createObjectURL(file);
        try {
          const img = await window.PhotoEngineGL.loadImageFromBlobOrUrl(objUrl);
          const maxSide = 840;
          const sc = Math.min(1, maxSide / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
          const w = Math.max(48, Math.round((img.naturalWidth || img.width) * sc));
          const h = Math.max(48, Math.round((img.naturalHeight || img.height) * sc));
          const cv = document.createElement("canvas");
          cv.width = w;
          cv.height = h;
          cv.getContext("2d").drawImage(img, 0, 0, w, h);

          const compact = window.PhotoEngineGL.encodeCompactShareDataUrl(cv);
          const hdUrl = cv.toDataURL("image/webp", 0.85);
          const pk = Math.random().toString(36).slice(2, 10);
          cacheUploadedPhoto(pk, hdUrl);
          selectedA3dPhotoHash = compact;
          selectedA3dPhotoKey = pk;
          selectedA3dSample = "";
          if (a3dPreviewImg) {
            a3dPreviewImg.src = hdUrl;
            a3dPreviewImg.classList.remove("hidden");
          }
          if (a3dDropPrompt) {
            a3dDropPrompt.innerHTML = `<span class="photo-drop-title">Photo loaded (${w}×${h})</span><span class="photo-drop-hint">Depth Anything V2 Small runs locally on open</span>`;
          }
          localA3dSeq = null;
          if (a3dStatusLine) a3dStatusLine.textContent = `Photo ready (${w}×${h}) · Depth estimated locally`;
          if (panelAscii3d) {
            panelAscii3d.querySelectorAll("[data-a3d-sample]").forEach((b) => {
              b.classList.remove("is-active");
              b.setAttribute("aria-pressed", "false");
            });
          }
          syncUrl();
        } catch (_) {
          if (a3dStatusLine) a3dStatusLine.textContent = "Could not read that image file.";
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      }
    }

    if (panelAscii3d) {
      if (window.Ascii3DWeb && window.Ascii3DWeb.checkWebGPU) {
        window.Ascii3DWeb.checkWebGPU().then((gpu) => {
          a3dWebGpuOk = gpu.available;
          if (a3dGpuBadge) {
            a3dGpuBadge.textContent = gpu.available ? "WebGPU Ready" : "Photo Only (No WebGPU)";
            a3dGpuBadge.classList.toggle("is-ready", gpu.available);
            a3dGpuBadge.title = gpu.name || "";
          }
        });
      }
      if (a3dDropzone && a3dFileInput) {
        a3dDropzone.addEventListener("click", () => a3dFileInput.click());
        a3dDropzone.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            a3dFileInput.click();
          }
        });
        a3dDropzone.addEventListener("dragover", (e) => {
          e.preventDefault();
          a3dDropzone.classList.add("is-drag");
        });
        a3dDropzone.addEventListener("dragleave", () => a3dDropzone.classList.remove("is-drag"));
        a3dDropzone.addEventListener("drop", (e) => {
          e.preventDefault();
          a3dDropzone.classList.remove("is-drag");
          const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (f) handleA3dFile(f);
        });
        a3dFileInput.addEventListener("change", () => {
          const f = a3dFileInput.files && a3dFileInput.files[0];
          if (f) handleA3dFile(f);
        });
      }
      panelAscii3d.querySelectorAll("[data-a3d-sample]").forEach((b) => {
        b.addEventListener("click", () => applyA3dStarter(b.dataset.a3dSample, { announce: true }));
      });
      if (a3dStylePills) {
        a3dStylePills.addEventListener("click", (e) => {
          const b = e.target.closest("[data-a3dstyle]");
          if (!b) return;
          selectedA3dStyle = b.dataset.a3dstyle;
          a3dStylePills.querySelectorAll("[data-a3dstyle]").forEach((el) => {
            const act = el === b;
            el.classList.toggle("is-active", act);
            el.setAttribute("aria-pressed", String(act));
          });
          syncUrl();
        });
      }
      if (a3dCameraPills) {
        a3dCameraPills.addEventListener("click", (e) => {
          const b = e.target.closest("[data-cam]");
          if (!b) return;
          selectedA3dCam = b.dataset.cam;
          a3dCameraPills.querySelectorAll("[data-cam]").forEach((el) => {
            const act = el === b;
            el.classList.toggle("is-active", act);
            el.setAttribute("aria-pressed", String(act));
          });
          syncUrl();
        });
      }
      applyA3dStarter("alley");
    }

    renderLibCategories();
    renderLibGrid();
    applyStarter("aurora");
    syncCopyText();
    syncUrl();
    nameInput.focus();
  }

  function dodgeNoButton() {
    noCount++;
    const lines = activeSceneMeta.noLines && activeSceneMeta.noLines.length
      ? activeSceneMeta.noLines
      : ["(Nice try, that button is just for decoration)"];
    gateSub.textContent = lines[Math.min(noCount - 1, lines.length - 1)];
    gateSub.style.color = "var(--pink-soft)";
    if (prefersReducedMotion()) {
      // Gentle: no jumpy movement or shrinking; just a small opacity cue.
      btnNo.style.transform = "none";
      btnNo.style.opacity = String(Math.max(0.55, 1 - noCount * 0.1));
      return;
    }
    const maxDx = Math.min(180, Math.max(70, window.innerWidth * 0.28));
    const dx = (Math.random() - 0.5) * maxDx;
    const dy = (Math.random() - 0.5) * 70;
    const scale = Math.max(0.55, 1 - noCount * 0.12);
    btnNo.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
    if (noCount >= 4) {
      btnNo.style.opacity = "0.25";
    }
  }

  function createNameCanvas(vw, vh, displayName, theme, sceneId) {
    const aspect = Math.max(0.35, Math.min(2.6, vw / Math.max(1, vh)));
    const w = aspect >= 1 ? 1440 : Math.round(1440 * aspect);
    const h = aspect >= 1 ? Math.round(1440 / aspect) : 1440;
    const mc = document.createElement("canvas");
    mc.width = w;
    mc.height = h;
    const mctx = mc.getContext("2d");

    mctx.fillStyle = "#000000";
    mctx.fillRect(0, 0, w, h);

    if (!displayName) {
      return mc;
    }

    const isArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(displayName);
    mctx.textAlign = "center";
    mctx.textBaseline = "middle";
    mctx.direction = isArabic ? "rtl" : "ltr";

    const isPortrait = aspect < 0.9;
    const isLiliesSide = (sceneId === "lilies" || sceneId === "love-rose") && aspect >= 1.15;
    const isCenteredKoinox = sceneId && (sceneId.startsWith("koinox-") || sceneId === "photo" || sceneId === "lib");
    const cx = isLiliesSide ? w * 0.72 : w * 0.5;
    const cy = isPortrait ? h * 0.15 : (isLiliesSide ? h * 0.45 : (isCenteredKoinox ? h * 0.16 : h * 0.45));
    const fontFamily = isArabic
      ? '"Amiri", Georgia, serif'
      : '"Cormorant Garamond", Georgia, serif';

    let fontSize = Math.round(
      isPortrait
        ? Math.min(w * 0.28, h * 0.115)
        : (isLiliesSide ? Math.min(w * 0.13, h * 0.22) : (isCenteredKoinox ? Math.min(w * 0.14, h * 0.18) : Math.min(w * 0.44, h * 0.24)))
    );
    mctx.font = `700 ${fontSize}px ${fontFamily}`;
    const maxWidth = isPortrait ? w * 0.74 : (isLiliesSide ? w * 0.21 : (isCenteredKoinox ? w * 0.54 : w * 0.76));
    const measured = mctx.measureText(displayName).width;
    if (measured > maxWidth && measured > 0) {
      fontSize = Math.max(42, Math.floor(fontSize * (maxWidth / measured)));
    }

    const bright = isPortrait || isLiliesSide || isCenteredKoinox;
    mctx.save();
    mctx.translate(cx, cy);
    if (isLiliesSide && isArabic) {
      mctx.scale(1.08, 1.0);
    }
    mctx.font = `700 ${fontSize}px ${fontFamily}`;
    mctx.lineJoin = "round";

    mctx.shadowColor = theme.glowOuter;
    mctx.shadowBlur = 46;
    mctx.fillStyle = `rgba(${theme.fillOuter.join(",")}, ${bright ? 0.42 : 0.20})`;
    mctx.fillText(displayName, 0, 0);

    mctx.shadowColor = theme.glowMid;
    mctx.shadowBlur = 18;
    mctx.fillStyle = `rgba(${theme.stroke.join(",")}, ${bright ? 0.90 : 0.52})`;
    mctx.fillText(displayName, 0, 0);

    mctx.shadowColor = theme.glowEdge;
    mctx.shadowBlur = 8;
    mctx.lineWidth = Math.max(1.5, fontSize * (bright ? 0.014 : 0.012));
    mctx.strokeStyle = `rgba(${theme.stroke.join(",")}, ${bright ? 0.94 : 0.68})`;
    mctx.strokeText(displayName, 0, 0);
    mctx.restore();

    return mc;
  }

  function resetCanvasElement() {
    if (recorder && recorder.state !== "inactive") stopRecording();
    const fresh = document.createElement("canvas");
    fresh.id = "scene-canvas";
    canvas.replaceWith(fresh);
    canvas = fresh;
    ctx2d = null;
  }

  function exportFileBase() {
    const who = rawName || (isPhotoMode ? "photo" : isLibMode ? rawLib : activeSceneMeta.id) || "scene";
    const clean = who.replace(/[^a-z0-9\u0600-\u06FF]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 24) || "scene";
    return `glowing-lilies-${clean}`;
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function setExportStatus(message, sticky) {
    if (!exportStatus) return;
    clearTimeout(exportStatusTimer);
    if (!message) {
      exportStatus.classList.add("hidden");
      exportStatus.textContent = "";
      return;
    }
    exportStatus.textContent = message;
    exportStatus.classList.remove("hidden");
    if (!sticky) exportStatusTimer = setTimeout(() => exportStatus.classList.add("hidden"), 3600);
  }

  function closeExportMenu() {
    if (!exportMenu || !exportBtn) return;
    exportMenu.classList.add("hidden");
    exportBtn.setAttribute("aria-expanded", "false");
  }

  function drawFallbackFrame(t) {
    const [br, bg, bb] = sim.background;
    ctx2d.globalCompositeOperation = "source-over";
    ctx2d.fillStyle = `rgb(${br},${bg},${bb})`;
    ctx2d.fillRect(0, 0, sim.width, sim.height);

    const pulse = (0.86 + 0.14 * Math.sin(t * 1.4)) * Math.min(1, t / 1.8);
    ctx2d.save();
    ctx2d.globalAlpha = pulse;
    ctx2d.drawImage(sim._nameCanvas, 0, 0, sim.width, sim.height);
    ctx2d.restore();

    ctx2d.save();
    ctx2d.globalCompositeOperation = "lighter";
    ctx2d.imageSmoothingEnabled = true;
    ctx2d.drawImage(sim.glowSmallCanvas, 0, 0, sim.width, sim.height);
    ctx2d.restore();

    ctx2d.globalCompositeOperation = "source-over";
    ctx2d.drawImage(sim.charCanvas, 0, 0);
  }

  function renderFrameAt(t) {
    if (!sim) return null;
    const info = typeof sim.renderFrame === "function" ? sim.renderFrame(t) : sim.stepFrame(t);
    if (sim.mode === undefined && ctx2d) drawFallbackFrame(t);
    return info;
  }

  function renderExportFrame() {
    if (!sim) return null;
    const t = startTime ? (performance.now() - startTime) * 0.001 : 0;
    // Render synchronously right before canvas.toBlob(): WebGL buffers with
    // preserveDrawingBuffer:false are cleared once the browser composites.
    renderFrameAt(t);
    return canvas;
  }

  function savePngSnapshot() {
    if (!sim) return;
    closeExportMenu();
    const target = renderExportFrame();
    if (!target || typeof target.toBlob !== "function") return;
    setExportStatus("Saving PNG…", true);
    target.toBlob((blob) => {
      if (!blob) {
        setExportStatus("Couldn't save PNG — try again.");
        return;
      }
      downloadBlob(blob, `${exportFileBase()}.png`);
      setExportStatus("Saved PNG");
    }, "image/png");
  }

  function setRecordingUI(active, pctText = "") {
    if (!exportBtn) return;
    exportBtn.classList.toggle("is-recording", active);
    if (active) {
      closeExportMenu();
      exportBtn.textContent = pctText || "● Export 0%";
      exportBtn.setAttribute("aria-label", "Cancel deterministic video export");
    } else {
      exportBtn.textContent = "Export ▾";
      exportBtn.removeAttribute("aria-label");
    }
  }

  function cleanupRecorder() {
    clearTimeout(recordTimer);
    clearInterval(recordTick);
    recordTimer = null;
    recordTick = null;
    if (recordStream) {
      try { recordStream.getTracks().forEach((track) => track.stop()); } catch (_) { }
      recordStream = null;
    }
    recorder = null;
  }

  function stopRecording() {
    if (isExporting) {
      exportCancelled = true;
      return;
    }
    if (!recorder || recorder.state === "inactive") return;
    clearTimeout(recordTimer);
    clearInterval(recordTick);
    recordTimer = null;
    recordTick = null;
    try { recorder.stop(); } catch (_) { }
  }

  async function startRecording(exportOpts = {}) {
    if (isExporting || recorder) return null;
    closeExportMenu();
    if (!sim || !canvas) return null;

    if (!window.StudioExport || typeof window.StudioExport.exportDeterministicVideo !== "function") {
      setExportStatus("Video export isn't supported in this browser — try Save PNG.");
      return null;
    }

    const durationSec = Math.max(0.5, Number(exportOpts.durationSec) || (RECORD_LOOP_MS / 1000));
    const fps = Math.max(10, Math.min(60, Number(exportOpts.fps) || 30));
    const wasRunning = running;

    isExporting = true;
    exportCancelled = false;
    if (wasRunning) {
      running = false;
      if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    }

    setRecordingUI(true, "● Export 0%");
    setExportStatus(`Rendering ${durationSec * fps} frames…`, true);

    try {
      const res = await window.StudioExport.exportDeterministicVideo({
        canvas,
        renderFrame: renderFrameAt,
        durationSec,
        fps,
        bitrate: 8000000,
        preferWebCodecs: exportOpts.preferWebCodecs !== false,
        isCancelled: () => exportCancelled,
        onProgress: ({ pct, frame, totalFrames, backend }) => {
          setRecordingUI(true, `● ${pct}%`);
          setExportStatus(`${backend === "webcodecs" ? "WebCodecs" : "Fallback"} ${frame}/${totalFrames}`, true);
        },
      });

      if (!res || res.cancelled) {
        setExportStatus("Export cancelled");
        lastExportResult = { cancelled: true };
        return lastExportResult;
      }

      lastExportResult = {
        ok: true,
        backend: res.backend,
        codec: res.codec,
        ext: res.ext,
        mime: res.mime,
        fps: res.fps,
        totalFrames: res.totalFrames,
        encodedFrames: res.encodedFrames,
        droppedFrames: res.droppedFrames,
        bytes: res.blob.size,
      };
      if (!exportOpts.skipDownload) {
        downloadBlob(res.blob, `${exportFileBase()}.${res.ext}`);
      }
      setExportStatus(`Saved ${res.ext.toUpperCase()} (${res.encodedFrames} frames, ${res.droppedFrames} dropped)`);
      return lastExportResult;
    } catch (err) {
      console.error("Deterministic export failed:", err);
      setExportStatus("Video export failed in this browser — try Save PNG.");
      lastExportResult = { ok: false, error: String(err && err.message ? err.message : err) };
      return lastExportResult;
    } finally {
      isExporting = false;
      exportCancelled = false;
      setRecordingUI(false);
      if (wasRunning && sim) {
        running = true;
        startTime = 0;
        lastDrawnMs = 0;
        animId = requestAnimationFrame(frame);
      }
    }
  }

  window.__LUMINOUS_EXPORT__ = {
    renderFrame: renderFrameAt,
    exportVideo: (opts) => startRecording(opts),
    getLastResult: () => lastExportResult,
  };

  function toggleExportMenu() {
    if (!exportMenu || !exportBtn) return;
    if (isExporting || (recorder && recorder.state !== "inactive")) {
      stopRecording();
      return;
    }
    const willOpen = exportMenu.classList.contains("hidden");
    if (willOpen) {
      setExportStatus("");
      exportMenu.classList.remove("hidden");
      exportBtn.setAttribute("aria-expanded", "true");
    } else {
      closeExportMenu();
    }
  }

  function updateStageControlPill(builtSim) {
    if (!stageCtrlBtn) return;
    if (stageStyleBtn) {
      stageStyleBtn.classList.add("hidden");
      stageStyleBtn.onclick = null;
    }
    if (builtSim && builtSim.mode === "webgl2-rose") {
      stageCtrlBtn.classList.remove("hidden");
      stageCtrlBtn.textContent = "Tour: Auto";
      stageCtrlBtn.setAttribute("aria-pressed", "true");
      stageCtrlBtn.onclick = () => {
        const isAuto = builtSim.toggleTour();
        stageCtrlBtn.textContent = isAuto ? "Tour: Auto" : "Resume Auto";
        stageCtrlBtn.setAttribute("aria-pressed", String(isAuto));
        announce(isAuto ? "Rose tour: auto" : "Rose tour paused");
      };
      if (stageStyleBtn && builtSim.toggleRoseStyle) {
        const labels = (window.LoveRoseGL && window.LoveRoseGL.ROSE_STYLE_LABELS) || {
          stardust: "Style: Stardust",
          smoke: "Style: Silk Smoke",
          velvet: "Style: Velvet SSS",
        };
        const cur = builtSim.getRoseStyle ? builtSim.getRoseStyle() : rawRoseStyle;
        stageStyleBtn.classList.remove("hidden");
        stageStyleBtn.textContent = labels[cur] || labels.stardust;
        stageStyleBtn.onclick = () => {
          const next = builtSim.toggleRoseStyle();
          stageStyleBtn.textContent = labels[next] || labels.stardust;
          announce(`Rose style: ${(labels[next] || labels.stardust).replace(/^Style:\s*/, "")}`);
        };
      }
    } else if (builtSim && builtSim.mode === "webgl2-library") {
      const initGlow = rawStyle !== "native";
      stageCtrlBtn.classList.remove("hidden");
      stageCtrlBtn.textContent = initGlow ? "Style: Neon Glow" : "Style: Native";
      stageCtrlBtn.setAttribute("aria-pressed", String(initGlow));
      stageCtrlBtn.onclick = () => {
        const st = builtSim.toggleGlowStyle();
        const label = st === "glow" ? "Style: Neon Glow" : "Style: Native";
        stageCtrlBtn.textContent = label;
        stageCtrlBtn.setAttribute("aria-pressed", String(st === "glow"));
        announce(label);
      };
    } else if (builtSim && builtSim.mode === "webgl2-ascii3d" && builtSim.toggleA3DStyle) {
      stageCtrlBtn.classList.remove("hidden");
      stageCtrlBtn.textContent = `Style: ${builtSim.getA3DStyle()}`;
      stageCtrlBtn.onclick = () => {
        const nextSt = builtSim.toggleA3DStyle();
        stageCtrlBtn.textContent = `Style: ${nextSt}`;
        announce(`ASCII 3D style: ${nextSt}`);
      };
      if (stageStyleBtn && builtSim.toggleA3DCamera) {
        stageStyleBtn.classList.remove("hidden");
        stageStyleBtn.textContent = `Cam: ${builtSim.getA3DCamera()}`;
        stageStyleBtn.onclick = () => {
          const nextCam = builtSim.toggleA3DCamera();
          stageStyleBtn.textContent = `Cam: ${nextCam}`;
          announce(`ASCII 3D camera: ${nextCam}`);
        };
      }
    } else if (builtSim && builtSim.mode === "webgl2-photo" && builtSim.toggleSurfaceStyle) {
      const surfLabel = (s) => (s === "stardust" ? "Style: Stardust" : s === "neon" ? "Style: Neon Silk" : "Style: Lilies Glyphs");
      const initSurf = builtSim.getSurfaceStyle ? builtSim.getSurfaceStyle() : rawSurface;
      stageCtrlBtn.classList.remove("hidden");
      stageCtrlBtn.textContent = surfLabel(initSurf);
      stageCtrlBtn.removeAttribute("aria-pressed");
      stageCtrlBtn.onclick = () => {
        const st = builtSim.toggleSurfaceStyle();
        stageCtrlBtn.textContent = surfLabel(st);
        announce(`Surface style: ${surfLabel(st)}`);
      };
    } else {
      stageCtrlBtn.classList.add("hidden");
      stageCtrlBtn.onclick = null;
      stageCtrlBtn.removeAttribute("aria-pressed");
    }
  }

  async function buildSimulationAsync() {
    if (sim && sim.destroy) {
      sim.destroy();
      sim = null;
    }
    const vw = Math.max(320, Math.round(window.innerWidth * desktopQuality));
    const vh = Math.max(240, Math.round(window.innerHeight * desktopQuality));
    const theme = resolveTheme(rawColor, activeSceneMeta.id);
    const themeSceneId = isAscii3DMode ? "photo" : (isPhotoMode ? "photo" : (isLibMode ? "lib" : activeSceneMeta.id));
    const nameCanvas = createNameCanvas(vw, vh, rawName, theme, themeSceneId);

    resetCanvasElement();

    if (isAscii3DMode && window.Ascii3DWeb) {
      let seqData = window.__LUMINOUS_LOCAL_A3D__ || null;
      if (!seqData) {
        let srcEl = null;
        if (rawPhotoKey) {
          try {
            const cached = localStorage.getItem(`gl_photo_${rawPhotoKey}`);
            if (cached && window.PhotoEngineGL) srcEl = await window.PhotoEngineGL.loadImageFromBlobOrUrl(cached);
          } catch (_) { }
        }
        if (!srcEl && hashPhotoUrl && window.PhotoEngineGL) {
          srcEl = await window.PhotoEngineGL.loadImageFromBlobOrUrl(hashPhotoUrl);
        }
        if (!srcEl) {
          srcEl = (!rawSample || rawSample === "alley")
            ? window.Ascii3DWeb.generateAlleySampleCanvas()
            : (window.PhotoEngineGL ? window.PhotoEngineGL.generateSampleCanvas(rawSample) : window.Ascii3DWeb.generateAlleySampleCanvas());
        }
        seqData = await window.Ascii3DWeb.analyzePhotoToAscii3D(srcEl);
      }
      const aSim = window.Ascii3DWeb.createAscii3DSimulation(canvas, vw, vh, nameCanvas, seqData, {
        camera: rawA3dCam,
        style: rawA3dStyle,
        hueShift: theme.hueShift,
      });
      if (aSim) {
        sim = aSim;
        updateStageControlPill(sim);
        return sim;
      }
    }

    if (isPhotoMode && window.PhotoEngineGL) {
      let srcEl = null;
      if (rawPhotoKey) {
        try {
          const cached = localStorage.getItem(`gl_photo_${rawPhotoKey}`);
          if (cached) srcEl = await window.PhotoEngineGL.loadImageFromBlobOrUrl(cached);
        } catch (_) { }
      }
      if (!srcEl && hashPhotoUrl) {
        srcEl = await window.PhotoEngineGL.loadImageFromBlobOrUrl(hashPhotoUrl);
      }
      if (!srcEl) {
        srcEl = window.PhotoEngineGL.generateSampleCanvas(rawSample || "aurora");
      }
      const feat = window.PhotoEngineGL.analyzePhotoFeatures(srcEl);
      const pSim = window.PhotoEngineGL.createPhotoSimulation(canvas, vw, vh, nameCanvas, feat, {
        motion: rawMotion,
        surface: rawSurface,
        word: rawWord || rawName || "auralove",
        hueShift: theme.hueShift,
      });
      if (pSim) {
        sim = pSim;
        updateStageControlPill(sim);
        return sim;
      }
    }

    if (isLibMode && window.AsciiLibraryGL) {
      const libSim = await window.AsciiLibraryGL.createAsciiLibrarySimulation(
        canvas,
        vw,
        vh,
        nameCanvas,
        rawLib,
        theme.hueShift,
        rawStyle,
        rawLook
      );
      if (libSim) {
        sim = libSim;
        updateStageControlPill(sim);
        return sim;
      }
    }

    if (window.KoinoxScenes && window.KoinoxScenes[activeSceneMeta.id]) {
      const kSim = await window.KoinoxScenes[activeSceneMeta.id].createSimulation(
        canvas,
        vw,
        vh,
        nameCanvas,
        theme.hueShift,
        activeSceneMeta
      );
      if (kSim) {
        sim = kSim;
        updateStageControlPill(sim);
        return sim;
      }
    }

    if (activeSceneMeta.id === "love-rose" && window.LoveRoseGL) {
      const rSim = window.LoveRoseGL.createLoveRoseSimulation(canvas, vw, vh, nameCanvas, theme.hueShift, rawRoseStyle);
      if (rSim) {
        sim = rSim;
        updateStageControlPill(sim);
        return sim;
      }
    }

    if (window.GlowingLiliesGL) {
      try {
        const glSim = window.GlowingLiliesGL.createWebGLLiliesSimulation(
          canvas,
          vw,
          vh,
          nameCanvas,
          theme.hueShift,
          activeSceneMeta.id
        );
        if (glSim) {
          sim = glSim;
          ctx2d = null;
          updateStageControlPill(sim);
          return sim;
        }
      } catch (err) {
        console.warn("WebGL2 renderer unavailable, falling back to 2D CPU:", err);
      }
    }

    resetCanvasElement();
    ctx2d = canvas.getContext("2d", { alpha: false });
    sim = window.GlowingLilies.createLiliesSimulation(vw, vh);
    canvas.width = sim.width;
    canvas.height = sim.height;
    sim._nameCanvas = nameCanvas;
    updateStageControlPill(sim);
    return sim;
  }

  function ensureSimulation() {
    if (!simPromise) {
      simPromise = buildSimulationAsync();
    }
    return simPromise;
  }

  let lastDrawnMs = 0;

  function frame(now) {
    if (!running || !sim) return;
    if (!startTime) startTime = now;
    if (desktopFpsCap > 0 && lastDrawnMs > 0) {
      const minDelta = 1000 / desktopFpsCap;
      if (now - lastDrawnMs < minDelta * 0.92) {
        animId = requestAnimationFrame(frame);
        return;
      }
    }
    lastDrawnMs = now;
    const t = (now - startTime) * 0.001;

    const info = sim.stepFrame(t);

    if (sim.mode === undefined && ctx2d) drawFallbackFrame(t);

    const pctStr = String(info.bloomPct).padStart(3, " ");
    hudStats.textContent = `bloom ${pctStr}%   glow 100%`;
    const unit = info.hudSecondLabel || "letters";
    hudLetters.textContent = `${unit} ${info.lettersCount.toLocaleString()}`;

    animId = requestAnimationFrame(frame);
  }

  function initBouquetMode() {
    generator.classList.add("hidden");
    gate.classList.remove("hidden");

    const themeSceneId = (isPhotoMode || isAscii3DMode) ? "orchids" : (isLibMode ? "lilies" : activeSceneMeta.id);
    applyTheme(rawColor, themeSceneId);

    if (btnBackGen) {
      btnBackGen.href = cleanBaseUrl().toString();
    }

    const who = rawName || "you";
    if (isAscii3DMode) {
      document.title = rawName ? `For ${rawName} — ASCII 3D Studio` : "Luminous ASCII 3D Studio";
      hudName.textContent = rawName ? `for ${rawName} · ASCII 3D` : "ascii 3d studio";
      if (gateEmblem) gateEmblem.innerHTML = SCENE_ICONS.photo;
      if (gateEyebrow) gateEyebrow.textContent = "Depth-Displaced 3D ASCII Space";
      if (gateQuestion) {
        gateQuestion.textContent = rawMsg
          ? rawMsg.replace(/\{name\}/gi, who)
          : `${rawName ? rawName + ", someone" : "Someone"} sculpted a glowing 3D ASCII scene for you\u2026 open it?`;
      }
      if (btnOkay) btnOkay.textContent = "Enter 3D";
    } else if (isPhotoMode) {
      document.title = rawName ? `For ${rawName} — Luminous Photo` : "Luminous Photo Animator";
      hudName.textContent = rawName ? `for ${rawName}` : "luminous photo";
      if (gateEmblem) gateEmblem.innerHTML = SCENE_ICONS.photo;
      if (gateEyebrow) gateEyebrow.textContent = "A living memory in glowing light";
      if (gateQuestion) {
        gateQuestion.textContent = rawMsg
          ? rawMsg.replace(/\{name\}/gi, who)
          : `${rawName ? rawName + ", someone" : "Someone"} turned a special picture into glowing stardust for you\u2026 open it?`;
      }
      if (btnOkay) btnOkay.textContent = "Illuminate it";
    } else if (isLibMode) {
      const pieceName = (activeLibInfo && activeLibInfo.name) || rawLib;
      document.title = rawName ? `For ${rawName} — ${pieceName}` : pieceName;
      hudName.textContent = rawName ? `for ${rawName} · ${pieceName}` : pieceName;
      if (gateEmblem) gateEmblem.innerHTML = SCENE_ICONS.sparkles;
      if (gateEyebrow) gateEyebrow.textContent = activeLibInfo ? `${activeLibInfo.catName} · Animated World` : "Animated ASCII World";
      if (gateQuestion) {
        gateQuestion.textContent = rawMsg
          ? rawMsg.replace(/\{name\}/gi, who)
          : `${rawName ? rawName + ", ready" : "Ready"} to watch "${pieceName}" glow to life?`;
      }
      if (btnOkay) btnOkay.textContent = "Reveal it";
    } else {
      document.title = `For ${rawName} — ${activeSceneMeta.name}`;
      hudName.textContent = `for ${rawName}`;
      if (gateEmblem) gateEmblem.innerHTML = SCENE_ICONS[activeSceneMeta.icon] || SCENE_ICONS.lily;
      if (gateEyebrow) gateEyebrow.textContent = activeSceneMeta.eyebrow;
      if (gateQuestion) {
        gateQuestion.textContent = rawMsg
          ? rawMsg.replace(/\{name\}/gi, rawName)
          : activeSceneMeta.defaultQuestion.replace(/\{name\}/g, rawName);
      }
      if (btnOkay && activeSceneMeta.okayLabel) btnOkay.textContent = activeSceneMeta.okayLabel;
    }

    if (hideHud) {
      document.body.classList.add("chromeless-wallpaper");
    }
    window.__LUMINOUS_WALLPAPER__ = {
      pause() {
        running = false;
        if (animId) {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      },
      resume() {
        if (!running) {
          running = true;
          lastDrawnMs = 0;
          animId = requestAnimationFrame(frame);
        }
      },
      setFpsCap(cap) {
        desktopFpsCap = Math.max(0, Number(cap) || 0);
      },
      isPaused() {
        return !running;
      },
    };

    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        simPromise = buildSimulationAsync();
        simPromise.catch((err) => console.error("Resize rebuild failed:", err));
      }, 150);
    });

    if (isChromeless) {
      gate.classList.add("hidden");
      stage.classList.remove("hidden");
      stage.classList.add("visible");
      ensureSimulation()
        .then(() => {
          if (!running) {
            running = true;
            startTime = 0;
            lastDrawnMs = 0;
            animId = requestAnimationFrame(frame);
          }
        })
        .catch((err) => console.error("Chromeless scene init failed:", err));
      return;
    }

    btnNo.addEventListener("mouseenter", dodgeNoButton);
    btnNo.addEventListener("click", (e) => {
      e.preventDefault();
      dodgeNoButton();
    });

    // Do NOT block the gate screen on load with heavy WebGL2/CPU simulation setup;
    // only preload lightweight 2D/WebGL lilies so "No" & "Okay" stay 60fps responsive.
    window.addEventListener("load", () => {
      if (!isLibMode && !isPhotoMode && activeSceneMeta.id === "lilies") {
        setTimeout(() => {
          ensureSimulation().catch((err) => console.error("Failed to preload scene:", err));
        }, 120);
      }
    });

    const parsedSong = parseSongUrl(rawSong);

    const isEditableTarget = (el) => {
      if (!el || !(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      if (el.isContentEditable) return true;
      return false;
    };

    const getMusicTitle = () => {
      const t = (ytTrackTitle || "").trim();
      if (musicState === "blocked") return "Tap to play music";
      if (musicState === "paused") return t ? `Paused \u00b7 ${t}` : "Paused";
      return t || "Playing";
    };

    const syncMusicToggleUI = () => {
      if (!musicToggle) return;
      musicLabel.textContent = getMusicTitle();
      musicToggle.classList.toggle("is-paused", musicState === "paused");
      musicToggle.classList.toggle("is-blocked", musicState === "blocked");
      musicToggle.setAttribute("aria-pressed", String(musicState === "playing"));
      musicToggle.title = musicState === "blocked"
        ? "Tap to play music (M) · Check device volume if muted"
        : "Toggle music (M) · Check device volume if muted";
      const aria = musicState === "blocked"
        ? "Tap to play music"
        : (musicState === "paused"
          ? `Play music${ytTrackTitle ? `: ${ytTrackTitle}` : ""}`
          : `Pause music${ytTrackTitle ? `: ${ytTrackTitle}` : ""}`);
      musicToggle.setAttribute("aria-label", aria);
    };

    const postToYouTube = (func, args = "") => {
      if (!ytIframe || !ytIframe.contentWindow) return;
      ytIframe.contentWindow.postMessage(JSON.stringify({
        event: "command",
        func,
        args,
      }), "*");
    };

    const requestYouTubePlay = () => {
      // Unmute first to satisfy autoplay policies on user gesture, then play.
      ytUserPaused = false;
      postToYouTube("unMute");
      postToYouTube("playVideo");
      musicState = "playing";
      syncMusicToggleUI();
    };

    const requestYouTubePause = () => {
      ytUserPaused = true;
      clearYtPlaybackCheck();
      postToYouTube("pauseVideo");
      musicState = "paused";
      syncMusicToggleUI();
    };

    const toggleYouTubePlayback = () => {
      if (!ytIframe) return;
      if (musicState === "playing") {
        requestYouTubePause();
      } else {
        // blocked or paused => attempt to play/unblock
        requestYouTubePlay();
      }
    };

    const markYouTubeBlocked = () => {
      if (ytConfirmedPlaying || ytUserPaused) return;
      musicState = "blocked";
      syncMusicToggleUI();
    };

    const clearYtPlaybackCheck = () => {
      if (ytPlaybackCheckTimer) {
        clearTimeout(ytPlaybackCheckTimer);
        ytPlaybackCheckTimer = null;
      }
    };

    const scheduleYtPlaybackCheck = () => {
      clearYtPlaybackCheck();
      ytPlaybackCheckTimer = setTimeout(() => {
        if (!ytConfirmedPlaying && !ytUserPaused) {
          markYouTubeBlocked();
        }
      }, 2200);
    };

    const handleYouTubePlayerState = (state) => {
      // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
      if (state === 1) {
        ytConfirmedPlaying = true;
        ytUserPaused = false;
        clearYtPlaybackCheck();
        musicState = "playing";
        return;
      }
      if (state === 3) {
        // buffering: keep waiting, don't mark blocked yet
        return;
      }
      if (state === 0) {
        // ended (loop should handle this) - nudge restart
        ytConfirmedPlaying = false;
        postToYouTube("playVideo");
        return;
      }
      if (state === -1 || state === 5) {
        if (!ytUserPaused) {
          ytConfirmedPlaying = false;
          markYouTubeBlocked();
        }
        return;
      }
      if (state === 2) {
        if (ytUserPaused || ytConfirmedPlaying) {
          musicState = "paused";
        } else {
          markYouTubeBlocked();
        }
      }
    };

    const handleYouTubeMessage = (event) => {
      if (!ytIframe || event.source !== ytIframe.contentWindow) return;
      const origin = String(event.origin || "");
      const host = origin.replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase();
      if (!(host === "www.youtube.com" || host === "youtube.com" || host === "www.youtube-nocookie.com" || host === "youtube-nocookie.com" || host === "m.youtube.com")) {
        return;
      }
      let data = event.data;
      if (typeof data === "string") {
        try { data = JSON.parse(data); } catch (_) { return; }
      }
      if (!data || typeof data !== "object") return;

      if (data.event === "onReady") {
        ytReadyForMessages = true;
        try {
          ytIframe.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
        } catch (_) { /* ignore */ }
        return;
      }

      if (data.event === "infoDelivery" && data.info && typeof data.info === "object") {
        const info = data.info;
        if (info.videoData && typeof info.videoData.title === "string" && info.videoData.title.trim()) {
          ytTrackTitle = info.videoData.title.trim();
        }
        if (typeof info.playerState === "number") {
          handleYouTubePlayerState(info.playerState);
        }
        syncMusicToggleUI();
        return;
      }

      if (data.event === "onStateChange" && typeof data.info === "number") {
        handleYouTubePlayerState(data.info);
        syncMusicToggleUI();
      }
    };

    window.addEventListener("message", handleYouTubeMessage);

    const startMusicOnGesture = () => {
      if (!parsedSong || ytIframe || spotifyHost.childElementCount > 0) return;
      musicDock.classList.remove("hidden");

      if (parsedSong.type === "youtube") {
        musicToggle.classList.remove("hidden");
        musicToggle.setAttribute("aria-pressed", "true");
        const iframe = document.createElement("iframe");
        const origin = (typeof window.location.origin === "string" && window.location.origin && window.location.origin !== "null")
          ? `&origin=${encodeURIComponent(window.location.origin)}`
          : "";
        iframe.src = `https://www.youtube.com/embed/${parsedSong.id}?autoplay=1&playsinline=1&enablejsapi=1&loop=1&playlist=${parsedSong.id}&rel=0${origin}`;
        iframe.allow = "autoplay; encrypted-media; picture-in-picture";
        iframe.setAttribute("playsinline", "1");
        iframe.title = "Song";
        ytHost.appendChild(iframe);
        ytIframe = iframe;
        ytConfirmedPlaying = false;
        ytUserPaused = false;
        musicState = "playing"; // optimistic; playback check will correct if blocked
        syncMusicToggleUI();

        iframe.addEventListener("load", () => {
          try {
            iframe.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
            iframe.contentWindow.postMessage('{"event":"listening"}', "*");
          } catch (_) { /* ignore */ }
          scheduleYtPlaybackCheck();
        });

        // Fallback in case load event behaves oddly
        scheduleYtPlaybackCheck();

        musicToggle.addEventListener("click", () => {
          toggleYouTubePlayback();
          musicToggle.setAttribute("aria-pressed", String(musicState === "playing"));
          announce(musicState === "playing" ? "Music playing" : "Music paused");
        });
      } else if (parsedSong.type === "spotify") {
        musicDock.classList.add("music-dock--spotify");
        spotifyWrap.classList.remove("hidden");
        spotifyOpen.href = parsedSong.share;
        spotifyWrap.title = "Tap play in the Spotify player. Check your device volume if muted.";

        const iframe = document.createElement("iframe");
        iframe.src = `https://open.spotify.com/embed/${parsedSong.kind}/${parsedSong.id}?utm_source=generator&theme=0`;
        iframe.width = "100%";
        iframe.height = "80";
        iframe.frameBorder = "0";
        iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
        iframe.loading = "eager";
        iframe.title = "Spotify player";
        spotifyHost.appendChild(iframe);

        const setCollapsed = (collapsed) => {
          spotifyWrap.classList.toggle("is-collapsed", collapsed);
          spotifyToggle.setAttribute("aria-expanded", String(!collapsed));
          spotifyToggleLabel.textContent = collapsed ? "Spotify" : "Hide";
        };
        spotifyToggle.addEventListener("click", () => {
          setCollapsed(!spotifyWrap.classList.contains("is-collapsed"));
        });
        let autoCollapsedOnce = false;
        window.addEventListener("blur", () => {
          if (!autoCollapsedOnce && document.activeElement === iframe) {
            autoCollapsedOnce = true;
            setTimeout(() => setCollapsed(true), 1200);
          }
        });
      }
    };

    if (exportBtn) {
      exportBtn.addEventListener("click", toggleExportMenu);
      exportPngBtn.addEventListener("click", savePngSnapshot);
      exportRecBtn.addEventListener("click", () => { startRecording(); });
      document.addEventListener("click", (e) => {
        if (exportWrap && !exportWrap.contains(e.target)) closeExportMenu();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && exportMenu && !exportMenu.classList.contains("hidden")) {
          closeExportMenu();
          exportBtn.focus();
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.defaultPrevented) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== "m" && e.key !== "M") return;
      if (isEditableTarget(document.activeElement)) return;
      if (!stage.classList.contains("visible")) return;
      if (!musicDock || musicDock.classList.contains("hidden")) return;
      e.preventDefault();
      if (parsedSong && parsedSong.type === "youtube") {
        toggleYouTubePlayback();
      } else if (parsedSong && parsedSong.type === "spotify") {
        if (spotifyToggle) spotifyToggle.click();
      }
    });

    window.addEventListener("pagehide", () => {
      running = false;
      if (animId) cancelAnimationFrame(animId);
      if (sim && typeof sim.destroy === "function") {
        try { sim.destroy(); } catch (_) { }
      }
      try {
        const gl = canvas.getContext("webgl2");
        const lose = gl && gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
      } catch (_) { }
    });

    btnOkay.addEventListener("click", async () => {
      startMusicOnGesture();
      const origLabel = btnOkay.textContent;
      btnOkay.disabled = true;
      if (!sim) btnOkay.textContent = "Blooming…";
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 16)));
      try {
        await ensureSimulation();
      } catch (err) {
        console.error("Failed to start scene:", err);
        gateSub.textContent = "Could not load this animation — try another or refresh.";
        btnOkay.disabled = false;
        btnOkay.textContent = origLabel;
        return;
      }
      gate.classList.add("fade-out");
      stage.classList.remove("hidden");
      stage.classList.add("visible");
      gate.setAttribute("aria-hidden", "true");
      setTimeout(() => { gate.classList.add("hidden"); }, 800);
      if (btnBackGen) btnBackGen.focus();
      if (!running) {
        running = true;
        startTime = 0;
        animId = requestAnimationFrame(frame);
      }
    });
  }

  function onReducedMotionChange() {
    if (btnNo) {
      btnNo.style.transform = "";
      btnNo.style.opacity = "";
    }
    if (simPromise) {
      simPromise = buildSimulationAsync();
      simPromise.catch((err) => console.error("Rebuild for motion preference failed:", err));
    }
  }
  if (reduceMotionQuery) {
    if (reduceMotionQuery.addEventListener) reduceMotionQuery.addEventListener("change", onReducedMotionChange);
    else if (reduceMotionQuery.addListener) reduceMotionQuery.addListener(onReducedMotionChange);
  }

  if (isSharedExperience) {
    initBouquetMode();
  } else {
    initGeneratorMode();
  }
})();
