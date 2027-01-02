#!/usr/bin/env node
/**
 * Builds a staged release web bundle into dist/release-web/ excluding all
 * PolyForm Noncommercial 1.0.0 ports (koinox/blue-lily.js, koinox/two-worlds.js,
 * koinox/assets/two-worlds/**, koinox/LICENSE-POLYFORM-NC-1.0.0.txt), stripping
 * their <script> tags from index.html, and removing the 2 Unsplash-exception
 * entries (ocean-sunset, starry-ridge) from staged ascii-catalog.js.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const MANIFEST_PATH = path.join(ROOT, "licenses-manifest.json");
const OUT_DIR = path.join(ROOT, "dist", "release-web");

function globToRegex(glob) {
  const norm = glob.replace(/\\/g, "/");
  let re = "^";
  for (let i = 0; i < norm.length; i++) {
    const ch = norm[i];
    if (ch === "*") {
      if (norm[i + 1] === "*") {
        if (norm[i + 2] === "/") {
          re += "(?:.*/)?";
          i += 2;
        } else {
          re += ".*";
          i += 1;
        }
      } else {
        re += "[^/]*";
      }
    } else if (".+?^${}()|[]\\".includes(ch)) {
      re += "\\" + ch;
    } else {
      re += ch;
    }
  }
  re += "$";
  return new RegExp(re);
}

function findEntry(relPath, compiled) {
  for (const item of compiled) {
    if (!item.pattern.includes("*") && item.pattern === relPath) return item;
  }
  const matches = compiled.filter((item) => item.regex.test(relPath));
  if (matches.length === 0) return null;
  matches.sort((a, b) => b.pattern.replace(/\*/g, "").length - a.pattern.replace(/\*/g, "").length);
  return matches[0];
}

function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const compiled = (manifest.files || []).map((f) => ({ ...f, regex: globToRegex(f.pattern) }));

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const shipFiles = [];
  const skippedNC = [];

  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (
        ent.name === ".git" ||
        ent.name === "node_modules" ||
        ent.name === "dist" ||
        ent.name === "resources" ||
        ent.name === ".venv" ||
        ent.name === ".vercel" ||
        ent.name === "__pycache__" ||
        ent.name === "target"
      ) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full);
        continue;
      }
      const rel = path.relative(ROOT, full).replace(/\\/g, "/");
      const entry = findEntry(rel, compiled);
      if (!entry) {
        throw new Error(`Unrecorded file cannot be staged: ${rel}`);
      }
      if (entry.license === "PolyForm-Noncommercial-1.0.0") {
        skippedNC.push(rel);
        continue;
      }
      if (!entry.releaseEligible) {
        continue;
      }
      shipFiles.push(rel);
    }
  }
  walk(ROOT);

  const removedScripts = new Set(skippedNC);

  for (const rel of shipFiles) {
    const src = path.join(ROOT, rel);
    const dst = path.join(OUT_DIR, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (rel === "index.html") {
      let html = fs.readFileSync(src, "utf8");
      for (const s of removedScripts) {
        const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        html = html.replace(new RegExp(`\\s*<script\\s+src="${escaped}"\\s*><\\/script>`, "g"), "");
      }
      fs.writeFileSync(dst, html, "utf8");
    } else if (rel === "ascii-catalog.js") {
      let cat = fs.readFileSync(src, "utf8");
      cat = cat
        .replace(/,\["ocean-sunset",[^\]]+\]/g, "")
        .replace(/\["ocean-sunset",[^\]]+\],?/g, "")
        .replace(/,\["starry-ridge",[^\]]+\]/g, "")
        .replace(/\["starry-ridge",[^\]]+\],?/g, "");
      fs.writeFileSync(dst, cat, "utf8");
    } else {
      fs.copyFileSync(src, dst);
    }
  }

  console.log(
    `[build-release] Staged ${path.relative(ROOT, OUT_DIR)} with ${shipFiles.length} file(s).` +
      ` Excluded ${skippedNC.length} PolyForm-NC file(s).`
  );
}

main();
