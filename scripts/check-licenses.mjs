#!/usr/bin/env node
/**
 * License & Third-Party Notice Guard for Luminous Studio (SPIN0ZAi/glowing-lilies).
 * Ensures every tracked file, staged release file, and external/package dependency has
 * a recorded approved license in licenses-manifest.json and THIRD_PARTY_NOTICES.md.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const MANIFEST_PATH = path.join(ROOT, "licenses-manifest.json");
const NOTICES_PATH = path.join(ROOT, "THIRD_PARTY_NOTICES.md");

// All repository files must carry an approved open-source license; zero pending exceptions remain after Phase 0 clean-room rewrites.
const FROZEN_PENDING_PERMISSION_FILES = new Set();

function fail(msg) {
  console.error(`[check-licenses] FAIL: ${msg}`);
  process.exitCode = 1;
}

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

function findManifestEntry(relPath, compiledEntries) {
  // Exact match preferred over wildcard glob
  for (const item of compiledEntries) {
    if (!item.pattern.includes("*") && item.pattern === relPath) return item;
  }
  // Most specific glob match (longest literal prefix)
  const matches = compiledEntries.filter((item) => item.regex.test(relPath));
  if (matches.length === 0) return null;
  matches.sort((a, b) => b.pattern.replace(/\*/g, "").length - a.pattern.replace(/\*/g, "").length);
  return matches[0];
}

function listRepoFiles() {
  try {
    const out = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    return out
      .split(/\r?\n/)
      .map((s) => s.trim().replace(/\\/g, "/"))
      .filter((s) => s && fs.existsSync(path.join(ROOT, s)));
  } catch {
    const out = [];
    function walk(dir) {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (ent.name === ".git" || ent.name === "node_modules" || ent.name === "dist") continue;
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(full);
        else out.push(path.relative(ROOT, full).replace(/\\/g, "/"));
      }
    }
    walk(ROOT);
    return out;
  }
}

function listDirFiles(baseDir) {
  const out = [];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else out.push(path.relative(baseDir, full).replace(/\\/g, "/"));
    }
  }
  walk(baseDir);
  return out;
}

function extractNpmPackageFromCdn(url) {
  // jsdelivr /npm/pkg@ver/... or unpkg.com/pkg@ver/... or esm.sh/pkg@ver...
  const jsd = url.match(/cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^/@]+(?:@[^/"'\s)]+)?)/);
  if (jsd) return jsd[1];
  const unpkg = url.match(/unpkg\.com\/((?:@[^/]+\/)?[^/@]+(?:@[^/"'\s)]+)?)/);
  if (unpkg) return unpkg[1];
  const esm = url.match(/esm\.sh\/((?:@[^/]+\/)?[^/@]+(?:@[^/"'\s?)]+)?)/);
  if (esm) return esm[1];
  return null;
}

function extractCodeDependencies(repoFiles) {
  const found = []; // { sourceFile, kind, identifier, matchKey }
  for (const rel of repoFiles) {
    if (rel === "THIRD_PARTY_NOTICES.md" || rel === "licenses-manifest.json" || rel.startsWith("docs/licensing/") || rel.startsWith("docs/agent/") || rel.startsWith("scripts/")) {
      continue;
    }
    const full = path.join(ROOT, rel);
    const base = path.basename(rel);

    // 1. package.json dependencies
    if (base === "package.json") {
      const pkg = JSON.parse(fs.readFileSync(full, "utf8"));
      for (const sec of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
        if (!pkg[sec]) continue;
        for (const name of Object.keys(pkg[sec])) {
          found.push({ sourceFile: rel, kind: `npm:${sec}`, identifier: name, matchKey: name });
        }
      }
      continue;
    }

    // 2. Python requirements*.txt
    if (/^requirements.*\.txt$/i.test(base)) {
      const lines = fs.readFileSync(full, "utf8").split(/\r?\n/);
      for (const line of lines) {
        const clean = line.replace(/#.*/, "").trim();
        if (!clean || clean.startsWith("-")) continue;
        const pkgName = clean.split(/[<>=!~;\[\s]/)[0].trim();
        if (pkgName) found.push({ sourceFile: rel, kind: "pip", identifier: pkgName, matchKey: pkgName });
      }
      continue;
    }

    // 3. Cargo.toml dependencies
    if (base === "Cargo.toml") {
      const txt = fs.readFileSync(full, "utf8");
      const secMatch = txt.matchAll(/\[(?:target\.[^\]]+\.)?(?:dev-|build-)?dependencies\]([\s\S]*?)(?=\n\[|$)/g);
      for (const m of secMatch) {
        let bracketDepth = 0;
        for (const line of m[1].split(/\r?\n/)) {
          const clean = line.replace(/#.*/, "").trim();
          if (!clean) continue;
          if (bracketDepth === 0) {
            const eqMatch = clean.match(/^([A-Za-z0-9_-]+)\s*=/);
            if (eqMatch) {
              found.push({ sourceFile: rel, kind: "cargo", identifier: eqMatch[1], matchKey: eqMatch[1] });
            }
          }
          for (const ch of clean) {
            if (ch === "[" || ch === "{") bracketDepth++;
            else if ((ch === "]" || ch === "}") && bracketDepth > 0) bracketDepth--;
          }
        }
      }
      continue;
    }

    // 4. Scan HTML/JS/CSS for CDN URLs, remote <script>/<link>, ES imports
    if (/\.(html|js|mjs|css)$/i.test(rel)) {
      const content = fs.readFileSync(full, "utf8");

      // Google Fonts family links
      const gfRe = /https:\/\/fonts\.googleapis\.com\/css2\?[^"'`>\s]+/g;
      for (const m of content.matchAll(gfRe)) {
        const famMatches = [...m[0].matchAll(/family=([^:&]+)/g)];
        for (const fm of famMatches) {
          const fam = decodeURIComponent(fm[1].replace(/\+/g, " "));
          found.push({
            sourceFile: rel,
            kind: "google-fonts",
            identifier: `fonts.googleapis.com:${fam}`,
            matchKey: `fonts.googleapis.com:${fam}`,
          });
        }
      }

      // Remote script/stylesheet/CDN imports
      const cdnHosts = /(cdn\.jsdelivr\.net|unpkg\.com|esm\.sh|cdnjs\.cloudflare\.com|fonts\.gstatic\.com|huggingface\.co|pypi\.org)/;
      const urlRe = /https:\/\/[^\s"'`<>\\)]+/g;
      for (const m of content.matchAll(urlRe)) {
        const u = m[0];
        if (!cdnHosts.test(u)) continue;
        if (u.startsWith("https://fonts.googleapis.com/css2?")) continue;
        const npmPkg = extractNpmPackageFromCdn(u);
        if (npmPkg) {
          const pkgBase = npmPkg.replace(/@([^@/]+)$/, "");
          found.push({ sourceFile: rel, kind: "cdn-pkg", identifier: npmPkg, matchKey: pkgBase });
        } else {
          const host = new URL(u).hostname;
          found.push({ sourceFile: rel, kind: "cdn-host", identifier: u, matchKey: host });
        }
      }
    }
  }
  return found;
}

function main() {
  const args = process.argv.slice(2);
  const strictRelease = args.includes("--strict-release");
  const releaseArgIdx = args.indexOf("--release-dir");
  const releaseDir = releaseArgIdx >= 0 ? path.resolve(ROOT, args[releaseArgIdx + 1]) : null;

  if (!fs.existsSync(MANIFEST_PATH)) {
    fail("Missing licenses-manifest.json");
    return;
  }
  if (!fs.existsSync(NOTICES_PATH)) {
    fail("Missing THIRD_PARTY_NOTICES.md");
    return;
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const noticesText = fs.readFileSync(NOTICES_PATH, "utf8");
  const allowedBundled = new Set(manifest.allowedBundledLicenses || []);
  const allowedDepOnly = new Set(manifest.allowedUnmodifiedDependencyLicenses || []);
  const excludedLicenses = new Set(manifest.excludedFromReleaseLicenses || []);
  const forbiddenLicenses = new Set(manifest.forbiddenLicenses || []);

  const compiledFiles = (manifest.files || []).map((f) => ({
    ...f,
    regex: globToRegex(f.pattern),
  }));

  // Verify PolyForm NC Required Notice files exist next to ports
  for (const ncFile of [
    "koinox/LICENSE-POLYFORM-NC-1.0.0.txt",
    "koinox/assets/two-worlds/LICENSE",
  ]) {
    const p = path.join(ROOT, ncFile);
    if (!fs.existsSync(p)) {
      fail(`Missing required PolyForm license file: ${ncFile}`);
    } else {
      const txt = fs.readFileSync(p, "utf8");
      if (!txt.includes("Required Notice: Copyright (c) 2026 koinoxlovesentropy")) {
        fail(`${ncFile} is missing the Required Notice line.`);
      }
    }
  }

  // Verify all repo files have a recorded license entry and valid policy status
  const repoFiles = listRepoFiles();
  let pendingCount = 0;

  for (const rel of repoFiles) {
    const entry = findManifestEntry(rel, compiledFiles);
    if (!entry) {
      fail(`Unrecorded file has no license entry in licenses-manifest.json: ${rel}`);
      continue;
    }
    if (!entry.noticeSection || !noticesText.includes(entry.noticeSection)) {
      fail(`File "${rel}" noticeSection "${entry.noticeSection}" not found in THIRD_PARTY_NOTICES.md`);
    }
    if (forbiddenLicenses.has(entry.license)) {
      fail(`File "${rel}" uses forbidden license "${entry.license}"`);
    }
    if (entry.pendingOwnerDecision) {
      if (!FROZEN_PENDING_PERMISSION_FILES.has(rel)) {
        fail(`New unlicensed/pending file "${rel}" is not permitted; only pre-existing Phase 0 files are frozen.`);
      }
      pendingCount++;
      if (strictRelease) {
        fail(`Strict release blocked: "${rel}" still has pendingOwnerDecision (${entry.license})`);
      }
      continue;
    }
    const isApprovedUnmodVendor = Boolean(entry.unmodifiedThirdParty && allowedDepOnly.has(entry.license));
    if (entry.releaseEligible) {
      if (!allowedBundled.has(entry.license) && !isApprovedUnmodVendor) {
        fail(`Release-eligible file "${rel}" has non-approved license "${entry.license}"`);
      }
    } else {
      if (!allowedBundled.has(entry.license) && !excludedLicenses.has(entry.license) && !isApprovedUnmodVendor) {
        fail(`File "${rel}" has unapproved license "${entry.license}"`);
      }
    }
  }

  // Verify all code/manifest external dependencies are recorded & approved
  const deps = extractCodeDependencies(repoFiles);
  const extEntries = manifest.externalDependencies || [];
  const seenDeps = new Set();
  for (const dep of deps) {
    const key = `${dep.kind}:${dep.matchKey}`;
    if (seenDeps.has(key)) continue;
    seenDeps.add(key);

    const entry = extEntries.find(
      (e) => e.matchHostOrPkg === dep.matchKey || e.id === dep.matchKey || dep.matchKey.startsWith(e.matchHostOrPkg)
    );
    if (!entry) {
      fail(`Unrecorded dependency "${dep.identifier}" (${dep.kind}) referenced in ${dep.sourceFile}. Record its license in licenses-manifest.json and THIRD_PARTY_NOTICES.md.`);
      continue;
    }
    if (!entry.noticeSection || !noticesText.includes(entry.noticeSection)) {
      fail(`Dependency "${entry.id}" noticeSection "${entry.noticeSection}" missing from THIRD_PARTY_NOTICES.md`);
    }
    if (forbiddenLicenses.has(entry.license) || excludedLicenses.has(entry.license)) {
      fail(`Dependency "${entry.id}" uses disallowed license "${entry.license}"`);
    }
    if (
      !allowedBundled.has(entry.license) &&
      !allowedDepOnly.has(entry.license) &&
      entry.license !== "External-Runtime-Embed" &&
      entry.license !== "External-Docs-Link"
    ) {
      fail(`Dependency "${entry.id}" has unapproved license "${entry.license}"`);
    }
  }

  // If verifying a staged release directory, enforce zero NC/unlicensed leaks
  if (releaseDir) {
    if (!fs.existsSync(releaseDir)) {
      fail(`Release directory does not exist: ${releaseDir}`);
    } else {
      const staged = listDirFiles(releaseDir);
      if (!staged.includes("LICENSE")) fail("Staged release is missing LICENSE");
      if (!staged.includes("THIRD_PARTY_NOTICES.md")) fail("Staged release is missing THIRD_PARTY_NOTICES.md");
      for (const rel of staged) {
        const entry = findManifestEntry(rel, compiledFiles);
        if (!entry) {
          fail(`Staged release contains unrecorded file: ${rel}`);
          continue;
        }
        if (excludedLicenses.has(entry.license) || entry.license === "PolyForm-Noncommercial-1.0.0") {
          fail(`Staged release leaked PolyForm Noncommercial file: ${rel}`);
          continue;
        }
        if (entry.pendingOwnerDecision) {
          if (strictRelease) {
            fail(`Strict release blocked by pending-permission file: ${rel} (${entry.license})`);
          } else {
            console.warn(`[check-licenses] WARN: staged preview includes pending-permission file ${rel} (${entry.license}); resolve or exclude before final release.`);
          }
          continue;
        }
        if (!entry.releaseEligible) {
          fail(`Staged release contains file marked releaseEligible=false: ${rel} (${entry.license})`);
        }
      }
      const relHtml = path.join(releaseDir, "index.html");
      const stagedCatalog = path.join(releaseDir, "ascii-catalog.js");
      if (fs.existsSync(stagedCatalog)) {
        const catSrc = fs.readFileSync(stagedCatalog, "utf8");
        if (catSrc.includes('"ocean-sunset"') || catSrc.includes('"starry-ridge"')) {
          fail("Staged ascii-catalog.js still contains Unsplash-exception pieces (ocean-sunset / starry-ridge)");
        }
      }
      if (fs.existsSync(relHtml)) {
        const html = fs.readFileSync(relHtml, "utf8");
        const scriptMatches = [...html.matchAll(/<script\s+src="([^"]+)"/gi)];
        for (const sm of scriptMatches) {
          const src = sm[1];
          if (/^https?:\/\//i.test(src)) continue;
          if (!fs.existsSync(path.join(releaseDir, src))) {
            fail(`Staged index.html references missing script: ${src}`);
          }
          const e = findManifestEntry(src, compiledFiles);
          if (e && !e.releaseEligible && !(e.pendingOwnerDecision && !strictRelease)) {
            fail(`Staged index.html loads release-excluded script: ${src}`);
          }
        }
      }
    }
  }

  if (process.exitCode) {
    process.exit(1);
  }
  console.log(
    `[check-licenses] PASS: ${repoFiles.length} repo files audited, ${seenDeps.size} external dependencies verified` +
      (releaseDir ? `, staged release verified at ${path.relative(ROOT, releaseDir)}` : "") +
      (pendingCount ? ` (${pendingCount} Phase 0 Halil Colak blocker file(s) awaiting permission or replacement)` : "") +
      "."
  );
}

main();
