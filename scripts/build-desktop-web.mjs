#!/usr/bin/env node
/**
 * Stages the offline Tauri desktop frontend bundle into apps/desktop/dist/:
 * - Runs scripts/build-release.mjs so release policy (excluding PolyForm-NC & Unsplash) stays enforced
 * - Copies dist/release-web/* into apps/desktop/dist/scenes/
 * - Strips Google Fonts network <link> tags in scenes/index.html so Tauri runs 100% offline with zero hangs
 * - Copies apps/desktop/src/* into apps/desktop/dist/
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const RELEASE_DIR = path.join(ROOT, "dist", "release-web");
const DESKTOP_SRC = path.join(ROOT, "apps", "desktop", "src");
const DESKTOP_DIST = path.join(ROOT, "apps", "desktop", "dist");
const SCENES_DST = path.join(DESKTOP_DIST, "scenes");

function copyDirRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDirRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

function main() {
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "build-release.mjs")], {
    cwd: ROOT,
    stdio: "inherit",
  });

  fs.rmSync(DESKTOP_DIST, { recursive: true, force: true });
  fs.mkdirSync(DESKTOP_DIST, { recursive: true });

  if (fs.existsSync(DESKTOP_SRC)) {
    copyDirRecursive(DESKTOP_SRC, DESKTOP_DIST);
  }

  copyDirRecursive(RELEASE_DIR, SCENES_DST);

  // Strip external Google Fonts <link> elements so desktop webview never stalls offline
  const scenesHtmlPath = path.join(SCENES_DST, "index.html");
  if (fs.existsSync(scenesHtmlPath)) {
    let html = fs.readFileSync(scenesHtmlPath, "utf8");
    html = html.replace(/\s*<link[^>]+fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/gi, "\n  ");
    fs.writeFileSync(scenesHtmlPath, html, "utf8");
  }

  console.log(`[build-desktop-web] Staged offline desktop bundle at ${path.relative(ROOT, DESKTOP_DIST)}`);
}

main();
