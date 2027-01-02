/*
 * Deterministic Frame-by-Frame Exporter for Luminous Studio
 * Copyright (c) 2026-2027 Soulaimane Ben Louaret — MIT License
 *
 * Renders frames cleanly at fixed timestamps via `renderFrame(t)` and encodes
 * through WebCodecs via unmodified `mediabunny` (`MPL-2.0`, vendored at
 * `./vendor/mediabunny/mediabunny.min.mjs`). Automatically falls back to
 * `MediaRecorder` when WebCodecs or a compatible hardware/software encoder is
 * unavailable.
 */
(() => {
  "use strict";

  const MEDIABUNNY_MODULE_PATH = "./vendor/mediabunny/mediabunny.min.mjs";
  let mediabunnyPromise = null;

  async function loadMediabunny() {
    if (!mediabunnyPromise) {
      mediabunnyPromise = import(MEDIABUNNY_MODULE_PATH);
    }
    return mediabunnyPromise;
  }

  function hasWebCodecsApi() {
    return typeof window.VideoEncoder === "function" && typeof window.VideoFrame === "function";
  }

  function ensureEvenDimensions(canvas) {
    const origW = canvas.width;
    const origH = canvas.height;
    const evenW = Math.max(2, origW - (origW % 2));
    const evenH = Math.max(2, origH - (origH % 2));
    if (evenW === origW && evenH === origH) {
      return { width: origW, height: origH, restore: () => {} };
    }
    canvas.width = evenW;
    canvas.height = evenH;
    return {
      width: evenW,
      height: evenH,
      restore: () => {
        canvas.width = origW;
        canvas.height = origH;
      },
    };
  }

  function pickMediaRecorderMime() {
    if (typeof window.MediaRecorder !== "function" || typeof MediaRecorder.isTypeSupported !== "function") {
      return "";
    }
    const candidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
      "video/mp4",
    ];
    for (const m of candidates) {
      if (MediaRecorder.isTypeSupported(m)) return m;
    }
    return "";
  }

  async function exportViaMediaRecorder({
    canvas,
    renderFrame,
    durationSec,
    fps,
    bitrate,
    onProgress,
    isCancelled,
  }) {
    const mime = pickMediaRecorderMime();
    if (!mime || typeof canvas.captureStream !== "function") {
      throw new Error("Neither WebCodecs nor MediaRecorder is supported in this browser.");
    }

    const totalFrames = Math.max(1, Math.round(durationSec * fps));
    const frameIntervalMs = 1000 / fps;
    const stream = canvas.captureStream(fps);
    const chunks = [];
    const recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: bitrate,
    });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size) chunks.push(ev.data);
    };

    const stoppedPromise = new Promise((resolve) => {
      recorder.onstop = resolve;
    });

    recorder.start(200);
    let encodedFrames = 0;

    try {
      for (let i = 0; i < totalFrames; i++) {
        if (isCancelled && isCancelled()) {
          try { recorder.stop(); } catch (_) {}
          await stoppedPromise;
          stream.getTracks().forEach((tr) => tr.stop());
          return { cancelled: true };
        }
        const t = i / fps;
        renderFrame(t);
        encodedFrames = i + 1;
        if (onProgress) {
          onProgress({
            frame: encodedFrames,
            totalFrames,
            pct: Math.round((encodedFrames / totalFrames) * 100),
            backend: "mediarecorder",
            codec: mime,
          });
        }
        await new Promise((r) => setTimeout(r, frameIntervalMs));
      }
    } finally {
      if (recorder.state !== "inactive") {
        try { recorder.stop(); } catch (_) {}
      }
    }

    await stoppedPromise;
    stream.getTracks().forEach((tr) => tr.stop());
    const cleanMime = mime.split(";")[0];
    const ext = cleanMime === "video/mp4" ? "mp4" : "webm";
    const blob = new Blob(chunks, { type: cleanMime });
    if (!blob.size) {
      throw new Error("MediaRecorder produced an empty video.");
    }
    return {
      ok: true,
      cancelled: false,
      blob,
      ext,
      mime: cleanMime,
      backend: "mediarecorder",
      codec: mime,
      fps,
      durationSec,
      totalFrames,
      encodedFrames,
      droppedFrames: 0,
    };
  }

  /**
   * Export deterministic frames `[0 .. durationSec)` via `renderFrame(t)` into WebCodecs/mediabunny,
   * cleanly falling back to `MediaRecorder` if WebCodecs is unsupported or blocked.
   */
  async function exportDeterministicVideo({
    canvas,
    renderFrame,
    durationSec = 8,
    fps = 30,
    bitrate = 8000000,
    preferWebCodecs = true,
    onProgress = null,
    isCancelled = null,
  }) {
    if (!canvas || typeof renderFrame !== "function") {
      throw new Error("Canvas and deterministic renderFrame(t) callback are required.");
    }

    const totalFrames = Math.max(1, Math.round(durationSec * fps));
    const evenGuard = ensureEvenDimensions(canvas);
    const width = evenGuard.width;
    const height = evenGuard.height;

    try {
      if (preferWebCodecs && hasWebCodecsApi()) {
        try {
          const mb = await loadMediabunny();
          const codec = await mb.getFirstEncodableVideoCodec(
            ["avc", "hevc", "vp9", "vp8"],
            { width, height, bitrate, frameRate: fps }
          );

          if (codec) {
            const useMp4 = codec === "avc" || codec === "hevc";
            const format = useMp4
              ? new mb.Mp4OutputFormat({ fastStart: "in-memory" })
              : new mb.WebMOutputFormat();
            const target = new mb.BufferTarget();
            const output = new mb.Output({ format, target });
            const source = new mb.CanvasSource(canvas, {
              codec,
              bitrate,
              keyFrameInterval: 2,
            });
            output.addVideoTrack(source, { frameRate: fps });
            await output.start();

            let encodedFrames = 0;
            try {
              for (let i = 0; i < totalFrames; i++) {
                if (isCancelled && isCancelled()) {
                  await output.cancel();
                  return { cancelled: true, ok: false };
                }
                const t = i / fps;
                renderFrame(t);
                // Sample canvas synchronously inside CanvasSource.add before yielding
                await source.add(t, 1 / fps);
                encodedFrames = i + 1;
                if (onProgress) {
                  onProgress({
                    frame: encodedFrames,
                    totalFrames,
                    pct: Math.round((encodedFrames / totalFrames) * 100),
                    backend: "webcodecs",
                    codec,
                  });
                }
                if ((i & 3) === 3) {
                  await new Promise((r) => setTimeout(r, 0));
                }
              }
              source.close();
              await output.finalize();
            } catch (err) {
              try { await output.cancel(); } catch (_) {}
              throw err;
            }

            const ext = useMp4 ? "mp4" : "webm";
            const mime = useMp4 ? "video/mp4" : "video/webm";
            const blob = new Blob([target.buffer], { type: mime });
            if (blob.size > 0) {
              return {
                ok: true,
                cancelled: false,
                blob,
                ext,
                mime,
                backend: "webcodecs-mediabunny",
                codec,
                width,
                height,
                fps,
                durationSec,
                totalFrames,
                encodedFrames,
                droppedFrames: totalFrames - encodedFrames,
              };
            }
          }
        } catch (wcErr) {
          console.warn("WebCodecs deterministic export unavailable/failed, falling back to MediaRecorder:", wcErr);
        }
      }

      return await exportViaMediaRecorder({
        canvas,
        renderFrame,
        durationSec,
        fps,
        bitrate,
        onProgress,
        isCancelled,
      });
    } finally {
      evenGuard.restore();
    }
  }

  window.StudioExport = {
    hasWebCodecsApi,
    loadMediabunny,
    exportDeterministicVideo,
  };
})();
