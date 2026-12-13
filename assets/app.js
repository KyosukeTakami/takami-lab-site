import { loadConfig, loadCachedData, fetchLiveData, normalizeItems, loadContent } from "./researchmap.js?v=20261213d";
import { renderMultiscaleFigure } from "./figure.js?v=20261213d";
import {
  createContext, newsHtml, themesHtml, selectedPubsHtml, featuredProjectsHtml, allProjectsHtml,
  resourcesHtml, piHtml, memberGroupsHtml, infrastructureHtml, awardsHtml, serviceHtml,
  filterPubs, pubListHtml, talksHtml, yearOptionsHtml,
} from "./render.js?v=20261213d";

// The HTML already contains pre-rendered content (scripts/build_static.mjs), so the
// page is fully readable without JavaScript. This script re-renders from the latest
// JSON (manual content + researchmap cache/live data) and adds interactivity.

const LANG = (document.documentElement.lang || "en").toLowerCase().startsWith("ja") ? "ja" : "en";
const ROOT = document.documentElement.dataset.root || "";
const $ = (id) => document.getElementById(id);
const setHtml = (id, html) => { const el = $(id); if (el && html != null) el.innerHTML = html; };

// ---------------------------------------------------------------------------
// Theme + navigation
// ---------------------------------------------------------------------------
function safeStorage(op, key, value) {
  try {
    return op === "get" ? localStorage.getItem(key) : localStorage.setItem(key, value);
  } catch {
    return null;
  }
}

function setTheme(theme) {
  document.documentElement.classList.toggle("light", theme === "light");
  safeStorage("set", "theme", theme);
  $("toggleTheme")?.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
}

function initTheme() {
  const saved = safeStorage("get", "theme");
  if (saved) return setTheme(saved);
  const prefersLight = window.matchMedia?.("(prefers-color-scheme: light)")?.matches;
  setTheme(prefersLight ? "light" : "dark");
}

function initNav() {
  const btn = $("navToggle");
  const nav = $("siteNav");
  if (!btn || !nav) return;
  const close = () => { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", () => {
    const open = !nav.classList.contains("open");
    nav.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.addEventListener("click", (ev) => { if (ev.target.closest("a")) close(); });
  window.addEventListener("keydown", (ev) => { if (ev.key === "Escape") close(); });
}

// Old anchors from the previous site layout keep working
function handleLegacyAnchors() {
  if (!$("homePage")) return;
  const pubPage = LANG === "ja" ? "publications-ja.html" : "publications.html";
  const alias = { "#datasets": "#resources", "#about": "#people", "#visiting": "#collaborate" };
  const h = location.hash;
  if (h === "#talks") return location.replace(`${pubPage}#talks`);
  if (alias[h]) {
    history.replaceState(null, "", alias[h]);
    document.querySelector(alias[h])?.scrollIntoView();
  }
}

// Open a collapsed <details> when the URL hash points at it (or into it), e.g. #framework
function openDetailsForHash() {
  const id = decodeURIComponent(location.hash || "").slice(1);
  const el = id && document.getElementById(id);
  const d = el?.closest?.("details");
  if (d && !d.open) {
    d.open = true;
    el.scrollIntoView();
  }
}

// BibTeX copy buttons (delegated, so it also works after re-rendering)
function initCopyButtons() {
  const reveal = () => document.querySelectorAll(".copy-btn[hidden]").forEach((b) => { b.hidden = false; });
  reveal();
  document.addEventListener("click", async (ev) => {
    const btn = ev.target.closest(".copy-btn");
    if (!btn) return;
    const pre = document.getElementById(btn.dataset.copy);
    if (!pre) return;
    try {
      await navigator.clipboard.writeText(pre.textContent);
      const label = btn.textContent;
      btn.textContent = btn.dataset.copied || "Copied";
      setTimeout(() => { btn.textContent = label; }, 1600);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(pre);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  });
  return reveal;
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
async function boot() {
  initTheme();
  initNav();
  handleLegacyAnchors();
  openDetailsForHash();
  window.addEventListener("hashchange", () => { handleLegacyAnchors(); openDetailsForHash(); });
  const revealCopy = initCopyButtons();
  $("toggleTheme")?.addEventListener("click", () => {
    setTheme(document.documentElement.classList.contains("light") ? "dark" : "light");
  });
  if ($("yearNow")) $("yearNow").textContent = String(new Date().getFullYear());

  const isHome = !!$("homePage");
  const hashTarget = decodeURIComponent(location.hash || "").slice(1);
  const hashWasPresent = !hashTarget || !!document.getElementById(hashTarget);
  if ($("multiscaleFigure")) renderMultiscaleFigure($("multiscaleFigure"), LANG);

  let config = {};
  try {
    config = await loadConfig();
  } catch (e) {
    console.warn(e);
  }
  const ctx = createContext({ lang: LANG, root: ROOT, onHome: isHome, nameVariants: config?.professor?.name_variants });
  const max = config?.ui?.maxItemsPerSection ?? 50;

  // Manual content (independent of researchmap). On failure, the pre-rendered HTML stays.
  const names = isHome
    ? ["research-themes", "selected-publications", "news", "people", "infrastructure", "resources", "featured-projects", "academic-service"]
    : [];
  const content = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await loadContent(n)])));

  if (isHome) {
    if (content.news) setHtml("newsList", newsHtml(content.news, ctx, config?.ui?.newsOnHome ?? 5));
    if (content["research-themes"]) setHtml("themeCards", themesHtml(content["research-themes"], ctx));
    if (content["selected-publications"]) setHtml("selectedPubs", selectedPubsHtml(content["selected-publications"], content["research-themes"], ctx));
    if (content.resources) setHtml("resourceCards", resourcesHtml(content.resources, content["selected-publications"], ctx));
    if (content.people) {
      setHtml("piCard", piHtml(content.people, config, ctx));
      const groups = memberGroupsHtml(content.people, ctx);
      setHtml("memberGroups", groups);
      if ($("memberGroups")) $("memberGroups").hidden = !groups;
    }
    if (content.infrastructure) setHtml("infraCards", infrastructureHtml(content.infrastructure, ctx));
    if (content["academic-service"]) setHtml("serviceList", serviceHtml(content["academic-service"], ctx));
    revealCopy();
  }

  if (hashTarget && !hashWasPresent) document.getElementById(hashTarget)?.scrollIntoView();

  // researchmap data is only needed on pages that display it
  const needsRm = ["mPapers", "pubList", "talkList", "projectList", "awardList", "featuredProjects"].some((id) => $(id));
  if (!needsRm) return;

  const currentOpts = () => ({
    query: $("searchInput")?.value || "",
    year: $("yearFilter")?.value || "",
    view: $("viewMode")?.value || "year",
  });

  let pubs = [];
  let exportUrl = null;
  const renderPublications = () => {
    if (!$("pubList")) return;
    const opts = currentOpts();
    const filtered = filterPubs(pubs, opts);
    if ($("pubCount")) $("pubCount").textContent = ctx.t.items(filtered.length);
    setHtml("pubList", pubListHtml(filtered.slice(0, Math.max(max, 200)), opts, ctx));
    const exp = $("pubExport");
    if (exp) {
      if (exportUrl) URL.revokeObjectURL(exportUrl);
      exportUrl = URL.createObjectURL(new Blob([JSON.stringify(filtered, null, 2)], { type: "application/json" }));
      exp.href = exportUrl;
    }
  };

  const renderRm = (data) => {
    pubs = normalizeItems(data?.published_papers ?? [], "published_papers", LANG);
    const talks = normalizeItems(data?.presentations ?? [], "presentations", LANG);
    const projects = normalizeItems(data?.research_projects ?? [], "research_projects", LANG);
    const awards = normalizeItems(data?.awards ?? [], "awards", LANG);
    if (!pubs.length && !talks.length && !projects.length) return false; // keep pre-rendered HTML
    if ($("mPapers")) $("mPapers").textContent = String(pubs.length);
    if ($("mTalks")) $("mTalks").textContent = String(talks.length);
    if ($("mProjects")) $("mProjects").textContent = String(projects.length);
    if (isHome && content["featured-projects"]) setHtml("featuredProjects", featuredProjectsHtml(content["featured-projects"], projects, pubs, ctx));
    setHtml("projectList", $("projectList") ? allProjectsHtml(projects, ctx, max) : null);
    setHtml("awardList", $("awardList") ? awardsHtml(awards) : null);
    if ($("yearFilter")) {
      const current = $("yearFilter").value;
      $("yearFilter").innerHTML = yearOptionsHtml(pubs, ctx);
      if ([...$("yearFilter").options].some((o) => o.value === current)) $("yearFilter").value = current;
    }
    renderPublications();
    setHtml("talkList", $("talkList") ? talksHtml(talks, ctx, max) : null);
    return true;
  };

  const setStatus = (msg) => { if ($("dataStatus")) $("dataStatus").textContent = msg; };

  const cached = await loadCachedData();
  renderRm(cached);
  setStatus(cached?.meta?.fetchedAt ? `cache: ${cached.meta.fetchedAt}` : "cache: (none)");

  $("searchInput")?.addEventListener("input", renderPublications);
  $("yearFilter")?.addEventListener("change", renderPublications);
  $("viewMode")?.addEventListener("change", renderPublications);

  // best-effort live fetch (may fail due to CORS/network) — cache stays on failure
  const tryLive = async (force) => {
    const live = await fetchLiveData(config, { force });
    if (!live?.meta?.itemsTotal || !renderRm(live)) throw new Error("empty live result");
    setStatus(`live: ${live.meta.fetchedAt}`);
  };
  tryLive(false).catch(() => { /* keep cache */ });

  $("refreshBtn")?.addEventListener("click", async () => {
    setStatus(ctx.t.fetching);
    try {
      await tryLive(true);
    } catch (e) {
      console.error(e);
      setStatus(ctx.t.liveFailed);
    }
  });

  // Ctrl/Cmd+K focuses search
  window.addEventListener("keydown", (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && (ev.key || "").toLowerCase() === "k" && $("searchInput")) {
      ev.preventDefault();
      $("searchInput").focus();
    }
  });
}

boot();
