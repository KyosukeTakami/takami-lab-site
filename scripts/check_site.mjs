/**
 * Link checker for the static site (no dependencies; Node >= 18).
 *
 *   node scripts/check_site.mjs             # internal links, anchors and local files (fails on errors)
 *   node scripts/check_site.mjs --external  # additionally checks external URLs (network; reports only)
 *
 * Internal checks work on the pre-rendered HTML (run scripts/build_static.mjs first).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXTERNAL = process.argv.includes("--external");
const SKIP_FILES = new Set(["test-data.html"]);

const pages = [
  ...fs.readdirSync(ROOT).filter((f) => f.endsWith(".html") && !SKIP_FILES.has(f)),
  ...(fs.existsSync(path.join(ROOT, "projects"))
    ? fs.readdirSync(path.join(ROOT, "projects")).filter((f) => f.endsWith(".html")).map((f) => `projects/${f}`)
    : []),
];

const htmlCache = new Map();
const readPage = (p) => {
  if (!htmlCache.has(p)) htmlCache.set(p, fs.readFileSync(path.join(ROOT, p), "utf8"));
  return htmlCache.get(p);
};
const idsOf = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"');

const errors = [];
const external = new Map(); // url -> [pages]

for (const page of pages) {
  const html = readPage(page)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "") // JSON-LD / inline scripts
    .replace(/<!--[\s\S]*?-->/g, "");
  const dir = path.posix.dirname(page);
  for (const m of html.matchAll(/\s(href|src)="([^"]*)"/g)) {
    const raw = decode(m[2]).trim();
    if (!raw || raw === "#" || /^(mailto:|tel:|javascript:|data:)/.test(raw)) continue;
    if (/^https?:\/\//.test(raw)) {
      if (!external.has(raw)) external.set(raw, new Set());
      external.get(raw).add(page);
      continue;
    }
    const [pathPart, frag = ""] = raw.split("#");
    const clean = pathPart.split("?")[0];
    const target = clean ? path.posix.normalize(path.posix.join(dir, clean)) : page;
    if (target.startsWith("..")) { errors.push(`${page}: link outside the site: ${raw}`); continue; }
    if (!fs.existsSync(path.join(ROOT, target))) { errors.push(`${page}: missing file ${target} (${raw})`); continue; }
    if (frag && target.endsWith(".html")) {
      const ids = idsOf(readPage(target));
      if (!ids.has(decodeURIComponent(frag))) errors.push(`${page}: anchor #${frag} not found in ${target}`);
    }
  }
}

console.log(`Checked ${pages.length} pages: ${pages.join(", ")}`);
if (errors.length) {
  console.error(`Internal link errors (${errors.length}):\n  - ${errors.join("\n  - ")}`);
} else {
  console.log("Internal links, anchors and local files: OK");
}

if (EXTERNAL) {
  const urls = [...external.keys()].sort();
  console.log(`\nChecking ${urls.length} external URLs…`);
  const results = [];
  const check = async (url) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: ctrl.signal,
        headers: { "user-agent": "Mozilla/5.0 (compatible; site-link-check/1.0)", accept: "text/html,application/xhtml+xml,application/pdf,*/*" },
      });
      return { url, status: res.status, final: res.url };
    } catch (e) {
      return { url, status: 0, error: e.name === "AbortError" ? "timeout" : (e.cause?.code || e.message) };
    } finally {
      clearTimeout(timer);
    }
  };
  for (let i = 0; i < urls.length; i += 6) results.push(...await Promise.all(urls.slice(i, i + 6).map(check)));
  const blocked = (s) => [401, 403, 429, 999].includes(s);
  for (const r of results) {
    const tag = r.status >= 200 && r.status < 400 ? "OK     " : blocked(r.status) ? "BLOCKED" : "BROKEN ";
    console.log(`${tag} ${r.status || r.error}  ${r.url}${r.final && r.final !== r.url ? `  → ${r.final}` : ""}`);
  }
  const broken = results.filter((r) => !(r.status >= 200 && r.status < 400) && !blocked(r.status));
  console.log(`\nExternal: ${results.length - broken.length}/${results.length} reachable or bot-blocked; ${broken.length} broken.`);
  if (broken.length) process.exitCode = 1;
}

if (errors.length) process.exit(1);
