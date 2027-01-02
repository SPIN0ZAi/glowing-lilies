(() => {
  "use strict";

  const tauri = window.__TAURI__;
  const invoke = tauri?.core?.invoke;
  const listen = tauri?.event?.listen;
  const winMod = tauri?.window;

  let desktopState = {
    config: {
      sourceType: "scene",
      sceneId: "lilies",
      name: "Sarah",
      palette: "auto",
      message: "",
      roseStyle: "stardust",
      libSlug: "",
      videoPath: "",
      videoUrl: "",
      monitorMode: "primary",
      monitorName: null,
      fpsCap: 60,
      quality: 1.0,
      pauseFullscreen: true,
      pauseBattery: true,
      pauseLock: true,
      pauseOcclusion: true,
      autostart: false,
    },
    attached: false,
    manuallyPaused: false,
    occluded: false,
    powerPaused: false,
    appearance: {},
    env: {},
  };

  let selectedPyScript = "";
  let studioInputPath = "";
  let studioOutputPath = "";

  const $ = (id) => document.getElementById(id);

  function buildSceneUrl(cfg, isPreview = true) {
    const q = new URLSearchParams();
    q.set(isPreview ? "preview" : "wallpaper", "1");
    q.set("name", cfg.name || "Sarah");
    q.set("c", cfg.palette || "auto");
    if (cfg.message) q.set("msg", cfg.message);
    if (cfg.sourceType === "ascii" && cfg.libSlug) {
      q.set("lib", cfg.libSlug);
    } else {
      q.set("v", cfg.sceneId || "lilies");
      if (cfg.sceneId === "love-rose" && cfg.roseStyle) q.set("rstyle", cfg.roseStyle);
    }
    if (isPreview) {
      q.set("fps", "24");
      q.set("q", "0.50");
    } else {
      q.set("fps", String(cfg.fpsCap ?? 60));
      q.set("q", String(cfg.quality ?? 1.0));
    }
    return `./scenes/index.html?${q.toString()}`;
  }

  let hoverTimer = null;
  let lastPreviewUrl = "";
  let currentTab = "gallery";

  function syncPreviewPlayback() {
    const frame = $("preview-frame");
    const vid = $("preview-video");
    const shouldRun = currentTab === "gallery" && !document.hidden;
    if (!vid.classList.contains("hidden")) {
      if (shouldRun) vid.play().catch(() => {});
      else vid.pause();
      return;
    }
    try {
      const api = frame.contentWindow && frame.contentWindow.__LUMINOUS_WALLPAPER__;
      if (api) {
        if (shouldRun) api.resume();
        else api.pause();
      }
    } catch (_) {}
  }

  function updatePreview(overrideSceneId = null, overrideLibSlug = null) {
    const cfg = desktopState.config;
    const effective = overrideSceneId || overrideLibSlug
      ? {
          ...cfg,
          sourceType: overrideLibSlug ? "ascii" : "scene",
          sceneId: overrideSceneId || cfg.sceneId,
          libSlug: overrideLibSlug || cfg.libSlug,
        }
      : cfg;
    const frame = $("preview-frame");
    const vid = $("preview-video");
    const lbl = $("preview-label");

    $("rose-style-field").classList.toggle("hidden", effective.sourceType !== "scene" || effective.sceneId !== "love-rose");

    if (effective.sourceType === "video" && effective.videoUrl) {
      frame.classList.add("hidden");
      if (lastPreviewUrl !== "about:blank") {
        lastPreviewUrl = "about:blank";
        frame.src = "about:blank";
      }
      vid.classList.remove("hidden");
      if (vid.src !== effective.videoUrl) vid.src = effective.videoUrl;
      lbl.textContent = effective.videoPath.split(/[/\\]/).pop() || "Video Wallpaper";
    } else {
      vid.classList.add("hidden");
      vid.pause();
      frame.classList.remove("hidden");
      const nextUrl = buildSceneUrl(effective, true);
      if (nextUrl !== lastPreviewUrl) {
        lastPreviewUrl = nextUrl;
        frame.src = nextUrl;
      }
      if (effective.sourceType === "ascii") {
        lbl.textContent = `ASCII World · ${effective.libSlug || "aurora-curtains"}`;
      } else {
        const meta = window.ScenesData?.getSceneMeta?.(effective.sceneId);
        lbl.textContent = meta ? meta.name : effective.sceneId;
      }
    }
    syncPreviewPlayback();
  }

  function syncSidebarStatus() {
    const dot = $("status-dot");
    const text = $("status-text");
    const pauseBtn = $("btn-pause-toggle");
    const detachBtn = $("btn-detach");
    const paused = desktopState.manuallyPaused || desktopState.occluded || desktopState.powerPaused;

    dot.classList.remove("is-live", "is-paused");
    if (!desktopState.attached) {
      text.textContent = "Wallpaper Idle";
      pauseBtn.disabled = true;
      detachBtn.disabled = true;
      pauseBtn.textContent = "Pause";
    } else if (paused) {
      dot.classList.add("is-paused");
      text.textContent = desktopState.occluded
        ? "Paused (Occluded)"
        : desktopState.powerPaused
          ? "Paused (Power/Lock)"
          : "Paused";
      pauseBtn.disabled = false;
      detachBtn.disabled = false;
      pauseBtn.textContent = desktopState.manuallyPaused ? "Resume" : "Pause";
    } else {
      dot.classList.add("is-live");
      text.textContent = "Active Behind Icons";
      pauseBtn.disabled = false;
      detachBtn.disabled = false;
      pauseBtn.textContent = "Pause";
    }
  }

  function syncInputsFromState() {
    const cfg = desktopState.config;
    $("cfg-name").value = cfg.name || "";
    $("cfg-message").value = cfg.message || "";
    $("cfg-rose-style").value = cfg.roseStyle || "stardust";
    document.querySelectorAll("#palette-swatches .swatch").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.palette === cfg.palette);
    });
    $("set-monitor-mode").value = cfg.monitorMode || "primary";
    if (cfg.monitorName) $("set-monitor-name").value = cfg.monitorName;
    $("set-fps").value = String(cfg.fpsCap ?? 60);
    $("set-quality").value = String(cfg.quality ?? 1.0);
    $("set-quality-val").textContent = `${Number(cfg.quality ?? 1.0).toFixed(2)}x`;
    $("chk-fullscreen").checked = !!cfg.pauseFullscreen;
    $("chk-battery").checked = !!cfg.pauseBattery;
    $("chk-lock").checked = !!cfg.pauseLock;
    $("chk-occlusion").checked = !!cfg.pauseOcclusion;
    $("chk-autostart").checked = !!cfg.autostart;

    if (desktopState.appearance?.highContrast || desktopState.appearance?.transparencyEnabled === false) {
      document.body.classList.add("solid-fallback");
    } else {
      document.body.classList.remove("solid-fallback");
    }

    const env = desktopState.env || {};
    const runtimeOk = !!(env.studioEngineReady && env.pythonPath && env.ffmpegPath);
    $("studio-engine-status").textContent = runtimeOk
      ? `Sidecar ready (${env.gpuName || "CPU fallback"})`
      : `Setup needed: ${!env.pythonPath ? "Python runtime" : ""}${!env.pythonPath && !env.ffmpegPath ? " + " : ""}${!env.ffmpegPath ? "FFmpeg (LGPL or own)" : ""}`;
    $("sys-diag").textContent = [
      `Win11 22H2+ Backdrop: ${desktopState.appearance?.isWindows1122h2OrGreater ? "Yes" : "Win10/Fallback"}`,
      `DWM Transparency: ${desktopState.appearance?.transparencyEnabled ? "Acrylic Active" : "Solid Fallback"}`,
      `Reduced Motion: ${desktopState.appearance?.reducedMotion ? "Enabled" : "Off"}`,
      `Python: ${env.pythonPath || "Missing"} (${env.pythonVersion || "-"})`,
      `FFmpeg: ${env.ffmpegPath || "Missing"}`,
      `GPU: ${env.gpuName || "None detected"}`,
    ].join("\n");
    syncSidebarStatus();
  }

  function syncActiveCards() {
    document.querySelectorAll("#scenes-grid .scene-card").forEach((el) => {
      el.classList.toggle(
        "is-active",
        desktopState.config.sourceType === "scene" && el.dataset.sceneId === desktopState.config.sceneId
      );
    });
    document.querySelectorAll("#ascii-grid .scene-card").forEach((el) => {
      el.classList.toggle(
        "is-active",
        desktopState.config.sourceType === "ascii" && el.dataset.libSlug === desktopState.config.libSlug
      );
    });
  }

  function renderScenesGrid() {
    const grid = $("scenes-grid");
    const list = window.ScenesData?.SCENE_CATALOG || [];
    grid.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (const s of list) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "scene-card";
      btn.dataset.sceneId = s.id;
      if (desktopState.config.sourceType === "scene" && desktopState.config.sceneId === s.id) {
        btn.classList.add("is-active");
      }
      const rgb = s.neonGlow ? s.neonGlow.join(",") : "255,105,170";
      btn.innerHTML = `
        <div class="card-thumb" style="background:radial-gradient(circle at 50% 45%, rgba(${rgb},0.36), rgba(8,4,10,0.96))">
          <span>${s.icon || "lily"}</span>
        </div>
        <div class="card-title">${s.name}</div>
        <div class="card-meta">${s.eyebrow || "3D Procedural"}</div>
      `;
      btn.addEventListener("mouseenter", () => {
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          if (desktopState.config.sceneId !== s.id || desktopState.config.sourceType !== "scene") {
            updatePreview(s.id, null);
          }
        }, 380);
      });
      btn.addEventListener("click", () => {
        clearTimeout(hoverTimer);
        desktopState.config.sourceType = "scene";
        desktopState.config.sceneId = s.id;
        syncActiveCards();
        updatePreview();
      });
      frag.appendChild(btn);
    }
    grid.appendChild(frag);
    if (!grid.dataset.hoverBound) {
      grid.dataset.hoverBound = "1";
      grid.addEventListener("mouseleave", () => {
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => updatePreview(), 240);
      });
    }
  }

  function renderAsciiGrid(filter = "") {
    const grid = $("ascii-grid");
    const pieces = (window.ASCII_MAGIC_CATALOG && window.ASCII_MAGIC_CATALOG.pieces) || [];
    const term = filter.trim().toLowerCase();
    const matches = pieces
      .filter(([slug, title, , , , , , tags]) => {
        if (slug === "ocean-sunset" || slug === "starry-ridge") return false;
        if (!term) return true;
        return title.toLowerCase().includes(term) || slug.includes(term) || (tags || "").toLowerCase().includes(term);
      })
      .slice(0, 60);

    grid.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (const [slug, title] of matches) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "scene-card";
      btn.dataset.libSlug = slug;
      if (desktopState.config.sourceType === "ascii" && desktopState.config.libSlug === slug) {
        btn.classList.add("is-active");
      }
      btn.innerHTML = `
        <div class="card-thumb"><span>[:: ${slug} ::]</span></div>
        <div class="card-title">${title}</div>
        <div class="card-meta">Offline MIT ASCII World</div>
      `;
      btn.addEventListener("mouseenter", () => {
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => updatePreview(null, slug), 380);
      });
      btn.addEventListener("click", () => {
        clearTimeout(hoverTimer);
        desktopState.config.sourceType = "ascii";
        desktopState.config.libSlug = slug;
        syncActiveCards();
        updatePreview();
      });
      frag.appendChild(btn);
    }
    grid.appendChild(frag);
    if (!grid.dataset.hoverBound) {
      grid.dataset.hoverBound = "1";
      grid.addEventListener("mouseleave", () => {
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => updatePreview(), 240);
      });
    }
  }

  async function populateMonitors() {
    const sel = $("set-monitor-name");
    sel.innerHTML = "";
    if (!winMod?.availableMonitors) {
      sel.innerHTML = `<option value="">Default Monitor</option>`;
      return;
    }
    try {
      const mons = await winMod.availableMonitors();
      for (const m of mons) {
        const opt = document.createElement("option");
        opt.value = m.name || "";
        opt.textContent = `${m.name || "Monitor"} (${m.size.width}x${m.size.height})`;
        sel.appendChild(opt);
      }
    } catch {
      sel.innerHTML = `<option value="">Primary Monitor</option>`;
    }
  }

  function collectFormConfig() {
    const c = desktopState.config;
    c.name = $("cfg-name").value.trim() || "Sarah";
    c.message = $("cfg-message").value.trim();
    c.roseStyle = $("cfg-rose-style").value;
    c.monitorMode = $("set-monitor-mode").value;
    c.monitorName = $("set-monitor-name").value || null;
    c.fpsCap = Number($("set-fps").value) || 0;
    c.quality = Number($("set-quality").value) || 1.0;
    c.pauseFullscreen = $("chk-fullscreen").checked;
    c.pauseBattery = $("chk-battery").checked;
    c.pauseLock = $("chk-lock").checked;
    c.pauseOcclusion = $("chk-occlusion").checked;
    c.autostart = $("chk-autostart").checked;
    return c;
  }

  function bindEvents() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const view = btn.dataset.view;
        currentTab = view;
        document.querySelectorAll(".nav-btn").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-selected", String(b === btn));
        });
        document.querySelectorAll(".view-panel").forEach((p) => {
          p.classList.toggle("hidden", p.id !== `view-${view}`);
        });
        syncPreviewPlayback();
      });
    });

    $("preview-frame")?.addEventListener("load", syncPreviewPlayback);
    document.addEventListener("visibilitychange", syncPreviewPlayback);

    document.querySelectorAll(".subtab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.dataset.sourceTab;
        document.querySelectorAll(".subtab").forEach((t) => t.classList.toggle("is-active", t === tab));
        ["scenes", "ascii", "video", "python"].forEach((p) => {
          $(`pane-${p}`).classList.toggle("hidden", p !== key);
        });
      });
    });

    document.querySelectorAll("#palette-swatches .swatch").forEach((sw) => {
      sw.addEventListener("click", () => {
        desktopState.config.palette = sw.dataset.palette;
        syncInputsFromState();
        updatePreview();
      });
    });

    ["cfg-name", "cfg-message", "cfg-rose-style"].forEach((id) => {
      $(id).addEventListener("change", () => {
        collectFormConfig();
        updatePreview();
      });
    });

    $("ascii-search").addEventListener("input", (e) => renderAsciiGrid(e.target.value));
    $("set-quality").addEventListener("input", (e) => {
      $("set-quality-val").textContent = `${Number(e.target.value).toFixed(2)}x`;
    });

    $("btn-apply-wallpaper").addEventListener("click", async () => {
      const btn = $("btn-apply-wallpaper");
      const cfg = collectFormConfig();
      if (!invoke) return;
      btn.disabled = true;
      btn.textContent = "Applying...";
      try {
        desktopState = await invoke("apply_wallpaper", { config: cfg });
        syncInputsFromState();
      } finally {
        btn.disabled = false;
        btn.textContent = "Set as Wallpaper";
      }
    });

    $("btn-save-settings").addEventListener("click", async () => {
      const cfg = collectFormConfig();
      if (invoke) {
        desktopState = await invoke("save_settings", { config: cfg });
        syncInputsFromState();
      }
    });

    $("btn-pause-toggle").addEventListener("click", async () => {
      if (invoke) {
        desktopState.manuallyPaused = await invoke("toggle_pause", { paused: null });
        syncSidebarStatus();
      }
    });

    const handleDetach = async () => {
      if (invoke) {
        desktopState = await invoke("detach_wallpaper_cmd");
        syncInputsFromState();
      }
    };
    $("btn-detach").addEventListener("click", handleDetach);
    $("btn-reset-desktop").addEventListener("click", handleDetach);

    $("btn-browse-video").addEventListener("click", async () => {
      if (!invoke) return;
      const res = await invoke("pick_media_file");
      if (!res) return;
      const [filePath, url] = res;
      desktopState.config.sourceType = "video";
      desktopState.config.videoPath = filePath;
      desktopState.config.videoUrl = url;
      $("selected-video-path").textContent = filePath;
      updatePreview();
    });

    $("btn-browse-py").addEventListener("click", async () => {
      if (!invoke) return;
      const p = await invoke("pick_python_script");
      if (!p) return;
      selectedPyScript = p;
      $("btn-run-py").disabled = false;
      $("py-log").textContent = `Selected: ${p}\nClick "Render MP4 Loop" to execute with --video.`;
    });

    $("btn-run-py").addEventListener("click", async () => {
      if (!invoke || !selectedPyScript) return;
      $("py-log").textContent = `Starting python-engine/run.py on ${selectedPyScript}...\n`;
      await invoke("run_python_script_video", { scriptPath: selectedPyScript });
    });

    $("studio-pick-input").addEventListener("click", async () => {
      if (!invoke) return;
      const res = await invoke("pick_media_file");
      if (!res) return;
      studioInputPath = res[0];
      studioOutputPath = "";
      $("studio-input-label").textContent = studioInputPath;
      $("btn-studio-use-wallpaper").classList.add("hidden");
      $("studio-progress-bar").style.width = "0%";
      $("studio-progress-text").textContent = `Ready to render ${studioInputPath.split(/[/\\]/).pop()}`;
    });

    $("btn-studio-render").addEventListener("click", async () => {
      if (!invoke) return;
      if (!desktopState.env?.studioEngineReady) {
        $("studio-progress-text").textContent =
          "Python sidecar not detected in repository engine/ folder.";
        return;
      }
      if (!studioInputPath) {
        $("studio-progress-text").textContent = "Please choose an input MP4/WebM clip or image first.";
        return;
      }
      $("btn-studio-render").disabled = true;
      $("btn-studio-cancel").disabled = false;
      $("btn-studio-use-wallpaper").classList.add("hidden");
      $("studio-progress-bar").style.width = "4%";
      $("studio-progress-text").textContent = "Starting ASCII 3D Studio pipeline...";
      try {
        await invoke("run_studio_render", {
          inputPath: studioInputPath,
          style: $("studio-style").value,
          camera: $("studio-camera").value,
          preset: $("studio-preset").value,
          title: $("studio-title").value.trim(),
          loopVideo: $("studio-loop").checked,
        });
      } catch (err) {
        $("btn-studio-render").disabled = false;
        $("btn-studio-cancel").disabled = true;
        $("studio-progress-text").textContent = `Error: ${err}`;
      }
    });

    $("btn-studio-cancel").addEventListener("click", async () => {
      if (!invoke) return;
      $("btn-studio-cancel").disabled = true;
      $("studio-progress-text").textContent = "Cancelling render (completed chunks stay saved for resume)...";
      await invoke("cancel_python_task");
    });

    $("btn-studio-use-wallpaper").addEventListener("click", async () => {
      if (!invoke || !studioOutputPath) return;
      const url = await invoke("register_media_file", { path: studioOutputPath });
      desktopState.config.sourceType = "video";
      desktopState.config.videoPath = studioOutputPath;
      desktopState.config.videoUrl = url;
      $("selected-video-path").textContent = studioOutputPath;
      updatePreview();
      desktopState = await invoke("apply_wallpaper", { config: desktopState.config });
      syncSidebarStatus();
    });

    $("btn-setup-refresh")?.addEventListener("click", async () => {
      if (invoke) {
        try {
          await invoke("refresh_environment");
        } catch (_) {}
      }
      await refreshRuntimeSetup();
    });
    $("btn-setup-ffmpeg-browse")?.addEventListener("click", async () => {
      if (!invoke) return;
      const chosen = await invoke("pick_custom_ffmpeg");
      if (chosen) {
        $("setup-progress-text").textContent = `Using custom FFmpeg: ${chosen}`;
        desktopState = await invoke("get_desktop_state");
        syncInputsFromState();
        await refreshRuntimeSetup();
      }
    });
  }

  let setupBusy = false;

  async function refreshRuntimeSetup() {
    if (!invoke) return;
    const box = $("setup-list");
    if (!box) return;
    try {
      const snap = await invoke("get_runtime_setup_status");
      box.innerHTML = "";
      for (const comp of snap.components || []) {
        const row = document.createElement("div");
        row.className = "setup-row";
        const meta = document.createElement("div");
        meta.className = "setup-meta";
        const title = document.createElement("div");
        title.className = "setup-title";
        title.textContent = `${comp.label} · ${comp.sizeLabel}`;
        const sub = document.createElement("div");
        sub.className = "setup-sub";
        sub.title = `SHA-256: ${comp.expectedSha256}`;
        sub.textContent = `${comp.license} · SHA-256 ${comp.expectedSha256.slice(0, 12)}… · ${comp.sourceNote}`;
        meta.appendChild(title);
        meta.appendChild(sub);
        row.appendChild(meta);

        if (comp.installed) {
          const badge = document.createElement("span");
          badge.className = "setup-badge-ok";
          badge.textContent = "Verified Ready";
          badge.title = comp.localPath || "";
          row.appendChild(badge);
        } else {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn-ghost";
          btn.textContent = `Download (${comp.sizeLabel.split(" ")[0]} MB)`;
          btn.disabled = setupBusy;
          btn.addEventListener("click", async () => {
            if (setupBusy) return;
            setupBusy = true;
            btn.disabled = true;
            $("setup-progress-bar").style.width = "3%";
            $("setup-progress-text").textContent = `Starting download for ${comp.label} (${comp.sizeLabel})...`;
            try {
              await invoke("install_runtime_component", { componentId: comp.id });
            } catch (err) {
              setupBusy = false;
              btn.disabled = false;
              $("setup-progress-text").textContent = `Setup error: ${err}`;
            }
          });
          row.appendChild(btn);
        }
        box.appendChild(row);
      }
    } catch (err) {
      box.textContent = `Could not query runtime status: ${err}`;
    }
  }

  async function init() {
    bindEvents();
    await populateMonitors();
    if (invoke) {
      desktopState = await invoke("get_desktop_state");
    }
    if (listen) {
      await listen("desktop://pause-changed", (ev) => {
        const p = ev.payload;
        if (p && typeof p === "object") {
          if (typeof p.attached === "boolean") desktopState.attached = p.attached;
          if (typeof p.manuallyPaused === "boolean") desktopState.manuallyPaused = p.manuallyPaused;
          if (typeof p.occluded === "boolean") desktopState.occluded = p.occluded;
          if (typeof p.powerPaused === "boolean") desktopState.powerPaused = p.powerPaused;
        } else if (typeof p === "boolean") {
          desktopState.manuallyPaused = p;
        }
        syncSidebarStatus();
      });
      await listen("desktop://env-updated", (ev) => {
        if (ev.payload) {
          desktopState.env = ev.payload;
          syncInputsFromState();
          refreshRuntimeSetup();
        }
      });
      await listen("desktop://config-updated", (ev) => {
        if (ev.payload) {
          desktopState.config = ev.payload;
          syncInputsFromState();
          syncActiveCards();
          updatePreview();
        }
      });
      await listen("desktop://studio-progress", async (ev) => {
        const p = ev.payload;
        if (!p) return;
        const pct = Math.max(0, Math.min(100, Number(p.percent ?? 0)));
        if (pct > 0 || p.done) {
          $("studio-progress-bar").style.width = `${p.done && p.ok ? 100 : pct}%`;
        }
        const meta = p.fps ? ` · ${p.fps.toFixed(1)} fps` : "";
        const eta = p.etaSec != null ? ` · ETA ${p.etaSec.toFixed(1)}s` : "";
        $("studio-progress-text").textContent = `${p.message}${meta}${eta}`;

        if (p.previewPath && invoke) {
          try {
            const pUrl = await invoke("register_media_file", { path: p.previewPath });
            $("studio-preview-wrap").classList.remove("hidden");
            $("studio-preview-img").src = `${pUrl}?t=${Date.now()}`;
          } catch {}
        }

        if (p.done) {
          $("btn-studio-render").disabled = false;
          $("btn-studio-cancel").disabled = true;
          if (p.ok && p.outputPath) {
            studioOutputPath = p.outputPath;
            $("btn-studio-use-wallpaper").classList.remove("hidden");
          }
        }
      });

      await listen("desktop://setup-progress", async (ev) => {
        const p = ev.payload;
        if (!p) return;
        const pct = Math.max(0, Math.min(100, Number(p.percent ?? 0)));
        if (pct > 0 || p.done) {
          $("setup-progress-bar").style.width = `${p.done && p.ok ? 100 : pct}%`;
        }
        $("setup-progress-text").textContent = p.message || "";
        if (p.done) {
          setupBusy = false;
          if (invoke) {
            try {
              await invoke("refresh_environment");
            } catch (_) {}
            desktopState = await invoke("get_desktop_state");
            syncInputsFromState();
            await refreshRuntimeSetup();
          }
        }
      });

      await listen("desktop://python-task", async (ev) => {
        const p = ev.payload;
        if (!p) return;
        const box = $("py-log");
        box.textContent += `${p.message}\n`;
        box.scrollTop = box.scrollHeight;
        if (p.done && p.ok && p.outputPath && invoke) {
          const url = await invoke("register_media_file", { path: p.outputPath });
          desktopState.config.sourceType = "video";
          desktopState.config.videoPath = p.outputPath;
          desktopState.config.videoUrl = url;
          $("selected-video-path").textContent = p.outputPath;
          updatePreview();
        }
      });
    }
    syncInputsFromState();
    await refreshRuntimeSetup();
    renderScenesGrid();
    renderAsciiGrid("");
    updatePreview();
  }

  window.addEventListener("DOMContentLoaded", init);
})();
