/**
 * Static pre-renderer for the Takami Lab site (no dependencies; Node >= 18).
 *
 *   node scripts/build_static.mjs
 *
 * 1. Validates the manually maintained content in data/*.json and data/project-pages/*.json
 *    (fails with a list of problems instead of publishing questionable content).
 * 2. Pre-renders important content (selected publications, PI profile, news, themes, projects,
 *    resources, publication lists, ...) into index.html / ja.html / publications(-ja).html
 *    between <!-- static:NAME --> ... <!-- /static:NAME --> markers, so the pages are readable
 *    without JavaScript and when researchmap / JSON fetches fail. app.js re-renders the same
 *    sections in the browser with the latest data.
 * 3. Generates project pages projects/<slug>.html and projects/<slug>-ja.html from
 *    templates/project-page.html + data/project-pages/<slug>.json.
 * 4. Regenerates sitemap.xml and applies site.config.json meta.assetVersion to ?v= cache-busting queries.
 *
 * Output is deterministic (no timestamps), so re-running without data changes produces no diff.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createContext, pick, newsHtml, themesHtml, selectedPubsHtml, scholarlyArticles, featuredProjectsHtml,
  allProjectsHtml, resourcesHtml, piHtml, memberGroupsHtml, infrastructureHtml, infrastructureSummaryHtml, awardsHtml, serviceHtml,
  pubListHtml, talksHtml, yearOptionsHtml, projectMainHtml, themeLabelMap,
} from "../assets/render.js";
import { multiscaleFigureHtml, conceptFigureHtml } from "../assets/figure.js";
import { normalizeItems } from "../assets/researchmap.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = (...p) => path.join(ROOT, ...p);
const readJson = (p, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(rel(p), "utf8"));
  } catch (e) {
    if (fallback !== undefined) return fallback;
    throw new Error(`${p}: ${e.message}`);
  }
};

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

// ---------------------------------------------------------------------------
// Load
// ---------------------------------------------------------------------------
const config = readJson("site.config.json");
const SITE = (config.meta?.siteUrl || "").replace(/\/$/, "");
const VERSION = config.meta?.assetVersion || "1";
const content = {};
for (const n of ["research-themes", "selected-publications", "news", "people", "infrastructure", "resources", "featured-projects", "academic-service"]) {
  content[n] = readJson(`data/${n}.json`);
}
const rm = {};
for (const t of ["published_papers", "presentations", "research_projects", "awards"]) {
  rm[t] = readJson(`data/researchmap/${t}.json`, []);
}
const projectPages = fs.existsSync(rel("data/project-pages"))
  ? fs.readdirSync(rel("data/project-pages"))
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
    .sort()
    .map((f) => ({ file: `data/project-pages/${f}`, data: readJson(`data/project-pages/${f}`) }))
  : [];
const publishedPages = projectPages.filter((p) => p.data.status === "published");

// ---------------------------------------------------------------------------
// Validate
// ---------------------------------------------------------------------------
const isUrl = (u) => /^https?:\/\/\S+$/.test(u || "");
const localExists = (p) => fs.existsSync(rel(p));
const hasBoth = (f) => f && typeof f === "object" && f.en && f.ja;

function checkFigure(fig, where) {
  if (!fig || !fig.src) return;
  if (isUrl(fig.src)) warn(`${where}: figure uses an external URL (${fig.src}); prefer assets/figures/`);
  else if (!localExists(fig.src)) err(`${where}: figure file not found: ${fig.src}`);
  const alt = fig.alt || { en: fig.alt_en, ja: fig.alt_ja };
  if (!alt?.en) err(`${where}: figure needs alt text (alt.en)`);
}

function checkClaims(item, where, fields) {
  const has = fields.some((f) => {
    const v = item[f];
    return Array.isArray(v) ? v.some((x) => pick(x, "en")) : pick(v, "en");
  });
  if (has && !item.evidence?.source) err(`${where}: ${fields.join("/")} require evidence.source (where the result is verified)`);
}

const pageSlugs = new Set(projectPages.map((p) => p.data.slug));
const sel = content["selected-publications"].items || [];
const selIds = new Set();
const featuredIds = new Set((content["featured-projects"].items || []).map((f) => f.id));
for (const p of sel) {
  const w = `selected-publications[${p.id}]`;
  if (!p.id) err(`${w}: missing id`);
  if (selIds.has(p.id)) err(`${w}: duplicate id`);
  selIds.add(p.id);
  for (const k of ["title", "venue", "year"]) if (!p[k]) err(`${w}: missing ${k}`);
  if (!Array.isArray(p.authors) || !p.authors.length) err(`${w}: authors must be a non-empty array`);
  if (!["published", "accepted", "preprint"].includes(p.status)) err(`${w}: status must be published | accepted | preprint`);
  if (p.status === "preprint" && p.peerReviewed !== false) err(`${w}: preprints must set peerReviewed: false`);
  const lk = p.links || {};
  for (const k of ["paper", "code", "dataset"]) if (lk[k] && !isUrl(lk[k])) err(`${w}: links.${k} must be an http(s) URL`);
  if (lk.doi && /^https?:/.test(lk.doi)) err(`${w}: links.doi must be a bare DOI (10.xxxx/...)`);
  if (lk.funding && !featuredIds.has(String(lk.funding).replace(/^#project-/, ""))) err(`${w}: links.funding ${lk.funding} does not match a featured project`);
  if (p.projectPage && !pageSlugs.has(p.projectPage)) err(`${w}: projectPage '${p.projectPage}' not found in data/project-pages/`);
  if (p.projectPage && !publishedPages.some((x) => x.data.slug === p.projectPage)) err(`${w}: projectPage '${p.projectPage}' is not published`);
  checkClaims(p, w, ["keyFinding", "contribution"]);
  for (const f of ["keyFinding", "contribution", "summary"]) if (p[f] && !hasBoth(p[f])) warn(`${w}: ${f} should have both en and ja`);
  checkFigure(p.figure, w);
  if (p.bibtex && !/^@\w+\{[^,]+,[\s\S]*\}\s*$/.test(p.bibtex.trim())) err(`${w}: bibtex does not look like a BibTeX entry`);
}

for (const n of content.news.items || []) {
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(n.date || "")) err(`news: invalid date '${n.date}' (use YYYY-MM or YYYY-MM-DD)`);
  if (!hasBoth(n.text)) err(`news[${n.date}]: text needs en and ja`);
}

const st = content.infrastructure?.computing?.status;
if (st && !["planned", "operational"].includes(st)) err(`infrastructure.computing.status must be 'planned' or 'operational' (got '${st}')`);
const infraPhoto = content.infrastructure?.computing?.photo;
if (infraPhoto) {
  for (const k of ["src", "srcSmall"]) if (infraPhoto[k] && !localExists(infraPhoto[k])) err(`infrastructure.computing.photo.${k} not found: ${infraPhoto[k]}`);
  if (!infraPhoto.alt?.en || !infraPhoto.alt?.ja) err("infrastructure.computing.photo needs alt text (alt.en and alt.ja)");
}

for (const c of content.people?.pi?.concurrent || []) {
  if (!c.en || !c.ja) err("people.pi.concurrent: each entry needs en and ja");
}
for (const cat of content.people?.categories || []) {
  for (const m of cat.members || []) if (!m.name_en && !m.name_ja) err(`people.${cat.id}: member without a name`);
}

const resIds = new Set();
for (const r of content.resources.items || []) {
  resIds.add(r.id);
  if (r.projectPage && !pageSlugs.has(r.projectPage)) err(`resources[${r.id}]: projectPage '${r.projectPage}' not found`);
  if (r.repo && !isUrl(r.repo)) err(`resources[${r.id}]: repo must be an http(s) URL`);
}

const rmPaperIds = new Set(rm.published_papers.map((x) => String(x["rm:id"])));
for (const { file, data: pg } of projectPages) {
  const w = file;
  if (pg.slug !== path.basename(file, ".json")) err(`${w}: slug '${pg.slug}' must match the file name`);
  if (!/^[a-z0-9-]+$/.test(pg.slug || "")) err(`${w}: slug must be lowercase letters, digits and hyphens`);
  if (!["published", "draft"].includes(pg.status)) err(`${w}: status must be 'published' or 'draft'`);
  if (pg.status !== "published") continue;
  if (!hasBoth(pg.title)) err(`${w}: title needs en and ja`);
  if (!pick(pg.description, "en")) warn(`${w}: description (meta description) is empty`);
  if (pg.mainPaper && !selIds.has(pg.mainPaper)) err(`${w}: mainPaper '${pg.mainPaper}' not found in selected-publications.json`);
  checkClaims(pg, w, ["contributions", "keyResults"]);
  for (const [i, f] of (pg.figures || []).entries()) checkFigure(f, `${w} figures[${i}]`);
  if (pg.dataset?.url && !isUrl(pg.dataset.url)) err(`${w}: dataset.url must be an http(s) URL`);
  for (const c of pg.code || []) if (c.url && !isUrl(c.url)) err(`${w}: code url must be an http(s) URL`);
  for (const r of pg.related || []) {
    const [kind, id] = String(r).split(":");
    const ok = (kind === "selected" && selIds.has(id)) || (kind === "rm" && rmPaperIds.has(id)) || (kind === "resource" && resIds.has(id));
    if (!ok) warn(`${w}: related '${r}' could not be resolved (it will be omitted)`);
  }
}

if (warnings.length) console.warn(`Warnings:\n  - ${warnings.join("\n  - ")}`);
if (errors.length) {
  console.error(`Content validation failed:\n  - ${errors.join("\n  - ")}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Render helpers
// ---------------------------------------------------------------------------
const written = [];
function writeIfChanged(file, text) {
  const abs = rel(file);
  const prev = fs.existsSync(abs) ? fs.readFileSync(abs, "utf8") : null;
  if (prev !== text) {
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
    written.push(file);
  }
}

function inject(html, name, fragment, file) {
  const re = new RegExp(`(<!-- static:${name} -->)[\\s\\S]*?(<!-- /static:${name} -->)`);
  if (!re.test(html)) {
    errors.push(`${file}: marker <!-- static:${name} --> not found`);
    return html;
  }
  return html.replace(re, (_, a, b) => `${a}${fragment}${b}`);
}

function setHidden(html, id, hidden) {
  const re = new RegExp(`(<[a-z]+[^>]*\\bid="${id}")([^>]*)>`);
  return html.replace(re, (_, a, rest) => {
    const clean = rest.replace(/\s+hidden(?=[\s>]|$)/, "");
    return `${a}${clean}${hidden ? " hidden" : ""}>`;
  });
}

const applyVersion = (s) => s.replace(/\?v=[A-Za-z0-9._-]+/g, `?v=${VERSION}`);
const jsonLd = (obj) => JSON.stringify(obj, null, 2).replace(/</g, "\\u003c");

function rmFor(lang) {
  return {
    pubs: normalizeItems(rm.published_papers, "published_papers", lang),
    talks: normalizeItems(rm.presentations, "presentations", lang),
    projects: normalizeItems(rm.research_projects, "research_projects", lang),
    awards: normalizeItems(rm.awards, "awards", lang),
  };
}

const nameVariants = config.professor?.name_variants;
const max = config.ui?.maxItemsPerSection ?? 50;

// ---------------------------------------------------------------------------
// Home pages
// ---------------------------------------------------------------------------
for (const [lang, file] of [["en", "index.html"], ["ja", "ja.html"]]) {
  const ctx = createContext({ lang, root: "", onHome: true, nameVariants });
  const d = rmFor(lang);
  let html = fs.readFileSync(rel(file), "utf8");
  const sp = content["selected-publications"];
  const members = memberGroupsHtml(content.people, ctx);
  const parts = {
    "stat-papers": String(d.pubs.length),
    "stat-talks": String(d.talks.length),
    "stat-projects": String(d.projects.length),
    news: newsHtml(content.news, ctx, config.ui?.newsOnHome ?? 5),
    themes: themesHtml(content["research-themes"], ctx),
    figure: multiscaleFigureHtml(lang),
    "concept-figure": conceptFigureHtml(lang),
    "selected-publications": selectedPubsHtml(sp, content["research-themes"], ctx),
    "featured-projects": featuredProjectsHtml(content["featured-projects"], d.projects, d.pubs, ctx),
    "all-projects": allProjectsHtml(d.projects, ctx, max),
    resources: resourcesHtml(content.resources, sp, ctx),
    pi: piHtml(content.people, config, ctx),
    members,
    awards: awardsHtml(d.awards),
    service: serviceHtml(content["academic-service"], ctx),
    "infrastructure-summary": infrastructureSummaryHtml(content.infrastructure, ctx),
    "jsonld-articles": `<script type="application/ld+json">${jsonLd({ "@context": "https://schema.org", "@graph": scholarlyArticles(sp.items, ctx) })}</script>`,
  };
  for (const [name, frag] of Object.entries(parts)) html = inject(html, name, frag, file);
  html = setHidden(html, "memberGroups", !members);
  writeIfChanged(file, applyVersion(html));
}

// ---------------------------------------------------------------------------
// Publications pages
// ---------------------------------------------------------------------------
for (const [lang, file] of [["en", "publications.html"], ["ja", "publications-ja.html"]]) {
  const ctx = createContext({ lang, root: "", onHome: false, nameVariants });
  const d = rmFor(lang);
  let html = fs.readFileSync(rel(file), "utf8");
  const parts = {
    "stat-papers": String(d.pubs.length),
    "stat-talks": String(d.talks.length),
    "stat-projects": String(d.projects.length),
    "year-options": yearOptionsHtml(d.pubs, ctx),
    "pub-count": ctx.t.items(d.pubs.length),
    "pub-list": pubListHtml(d.pubs.slice(0, Math.max(max, 200)), { view: "year" }, ctx),
    talks: talksHtml(d.talks, ctx, max),
    awards: awardsHtml(d.awards),
  };
  for (const [name, frag] of Object.entries(parts)) html = inject(html, name, frag, file);
  writeIfChanged(file, applyVersion(html));
}

// join.html (Japanese guide): full research-environment details + asset version
{
  const ctx = createContext({ lang: "ja", root: "", onHome: false, nameVariants });
  const html = inject(fs.readFileSync(rel("join.html"), "utf8"), "infrastructure", infrastructureHtml(content.infrastructure, ctx), "join.html");
  writeIfChanged("join.html", applyVersion(html));
}

// ---------------------------------------------------------------------------
// Project pages
// ---------------------------------------------------------------------------
const CHROME = {
  en: {
    T_SKIP: "Skip to content", T_BRAND_LABEL: "Takami Lab — home", T_BRAND: "Takami Lab", T_NAV_LABEL: "Main navigation",
    T_HOME: "Home", T_RESEARCH: "Research", T_PUBS: "Publications", T_PEOPLE: "People", T_PROJECTS: "Projects",
    T_RESOURCES: "Resources", T_JOIN: "Join Us", T_COLLAB: "Collaborate", T_CONTACT: "Contact",
    T_ALT_LABEL: "日本語", ALT_LANG: "ja", T_THEME: "Toggle dark mode", T_MENU: "Menu", T_SUBNAV: "Secondary navigation",
    T_SELECTED: "Selected Publications", T_ALLPUBS: "All Publications",
    T_FOOTER: "Takami Lab · Human–AI Learning Systems · Osaka Kyoiku University",
    HOME: "index.html", PUBS: "publications.html", OG_LOCALE: "en_US", SUFFIX: "Takami Lab",
    OG_IMAGE_ALT: "Takami Lab — Human–AI Learning Systems, Osaka Kyoiku University",
  },
  ja: {
    T_SKIP: "本文へスキップ", T_BRAND_LABEL: "高見研究室 トップ", T_BRAND: "高見研究室 <span class=\"muted note\">Takami Lab</span>", T_NAV_LABEL: "メインナビゲーション",
    T_HOME: "ホーム", T_RESEARCH: "研究", T_PUBS: "業績", T_PEOPLE: "メンバー", T_PROJECTS: "プロジェクト",
    T_RESOURCES: "研究資源", T_JOIN: "参加希望の方へ", T_COLLAB: "共同研究", T_CONTACT: "お問い合わせ",
    T_ALT_LABEL: "English", ALT_LANG: "en", T_THEME: "ダークモード切替", T_MENU: "メニュー", T_SUBNAV: "サブナビゲーション",
    T_SELECTED: "代表論文", T_ALLPUBS: "全業績",
    T_FOOTER: "高見研究室（Takami Lab）· 大阪教育大学",
    HOME: "ja.html", PUBS: "publications-ja.html", OG_LOCALE: "ja_JP", SUFFIX: "高見研究室",
    OG_IMAGE_ALT: "高見研究室（Takami Lab）｜学校とともに、AI時代の学びを探究する｜大阪教育大学",
  },
};
const escAttr = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const template = fs.readFileSync(rel("templates/project-page.html"), "utf8");
const selectedById = new Map(sel.map((p) => [p.id, p]));
const resourcesById = new Map((content.resources.items || []).map((r) => [r.id, r]));
const generatedProjectFiles = new Set();

for (const { data: pg } of publishedPages) {
  for (const lang of ["en", "ja"]) {
    const ctx = createContext({ lang, root: "../", onHome: false, nameVariants });
    const d = rmFor(lang);
    const lookups = {
      selectedById, resourcesById,
      rmPubsById: new Map(d.pubs.map((p) => [p.id, p])),
      themeLabels: themeLabelMap(content["research-themes"], ctx),
    };
    const ch = CHROME[lang];
    const fileEn = `projects/${pg.slug}.html`;
    const fileJa = `projects/${pg.slug}-ja.html`;
    const out = lang === "ja" ? fileJa : fileEn;
    const url = `${SITE}/${out}`;
    const title = pick(pg.title, lang);
    const paper = selectedById.get(pg.mainPaper);

    const graph = [
      {
        "@type": "WebPage", "@id": `${url}#page`, url, name: title, inLanguage: lang,
        description: pick(pg.description, lang) || undefined,
        isPartOf: { "@type": "WebSite", name: "Takami Lab", url: `${SITE}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: ch.T_HOME, item: `${SITE}/${ch.HOME === "index.html" ? "" : ch.HOME}` },
          { "@type": "ListItem", position: 2, name: ch.T_RESEARCH, item: `${SITE}/${ch.HOME === "index.html" ? "" : ch.HOME}#research` },
          { "@type": "ListItem", position: 3, name: pick(pg.shortTitle, lang) || title },
        ],
      },
      ...(paper ? scholarlyArticles([paper], ctx) : []),
    ];
    if (pg.dataset?.url) {
      const dsLicense = pg.license?.dataset?.url;
      graph.push({
        "@type": "Dataset",
        name: pick(pg.shortTitle, "en") || pick(pg.title, "en"),
        alternateName: pg.dataset.name || undefined,
        description: pick(pg.dataset.description, "en") || pick(pg.description, "en"),
        url,
        sameAs: pg.dataset.url,
        creator: (paper?.authors || []).map((a) => ({ "@type": "Person", name: a })),
        citation: paper ? (paper.links?.paper || (paper.links?.doi ? `https://doi.org/${paper.links.doi}` : paper.title)) : undefined,
        license: dsLicense || undefined,
        isAccessibleForFree: true,
        inLanguage: "ja",
      });
    }
    const vars = {
      ...ch,
      SLUG: pg.slug,
      LANG: lang,
      PAGE_TITLE: escAttr(`${pick(pg.shortTitle, lang) || title} | ${ch.SUFFIX}`),
      DESCRIPTION: escAttr(pick(pg.description, lang) || pick(pg.tagline, lang)),
      CANONICAL: url,
      URL_EN: `${SITE}/${fileEn}`,
      URL_JA: `${SITE}/${fileJa}`,
      OG_IMAGE: `${SITE}/${config.meta?.ogImage || "assets/og-image.png"}`,
      ALT_HREF: path.basename(lang === "ja" ? fileEn : fileJa),
      JSONLD: jsonLd({ "@context": "https://schema.org", "@graph": JSON.parse(JSON.stringify(graph)) }),
      MAIN: projectMainHtml(pg, ctx, lookups),
      V: VERSION,
      YEAR: String(new Date().getFullYear()),
    };
    const html = template.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vars ? vars[k] : (errors.push(`template: unknown placeholder ${m}`), m)));
    writeIfChanged(out, html);
    generatedProjectFiles.add(out);
  }
}

// remove pages whose data file was deleted or set to draft
if (fs.existsSync(rel("projects"))) {
  for (const f of fs.readdirSync(rel("projects"))) {
    const p = `projects/${f}`;
    if (f.endsWith(".html") && !generatedProjectFiles.has(p)) {
      fs.unlinkSync(rel(p));
      written.push(`${p} (removed)`);
    }
  }
}

// ---------------------------------------------------------------------------
// Asset version in app.js imports
// ---------------------------------------------------------------------------
writeIfChanged("assets/app.js", applyVersion(fs.readFileSync(rel("assets/app.js"), "utf8")));

// ---------------------------------------------------------------------------
// Sitemap
// ---------------------------------------------------------------------------
const pairs = [
  { en: "", ja: "ja.html", priority: ["1.0", "0.9"], freq: "weekly" },
  { en: "publications.html", ja: "publications-ja.html", priority: ["0.8", "0.7"], freq: "weekly" },
  ...publishedPages.map(({ data: pg }) => ({ en: `projects/${pg.slug}.html`, ja: `projects/${pg.slug}-ja.html`, priority: ["0.8", "0.7"], freq: "monthly" })),
];
const urlEntry = (loc, alts, freq, priority) => `  <url>
    <loc>${SITE}/${loc}</loc>
${alts.map(([l, h]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${SITE}/${h}"/>`).join("\n")}
    <changefreq>${freq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pairs.flatMap((p) => {
  const alts = [["en", p.en], ["ja", p.ja], ["x-default", p.en]];
  return [urlEntry(p.en, alts, p.freq, p.priority[0]), urlEntry(p.ja, alts, p.freq, p.priority[1])];
}).join("\n")}
  <url>
    <loc>${SITE}/join.html</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
</urlset>
`;
writeIfChanged("sitemap.xml", sitemap);

if (errors.length) {
  console.error(`Build failed:\n  - ${errors.join("\n  - ")}`);
  process.exit(1);
}
console.log(written.length ? `Updated:\n  ${written.join("\n  ")}` : "No changes (static output is up to date).");
console.log(`Project pages: ${publishedPages.map((p) => p.data.slug).join(", ") || "(none)"}`);
