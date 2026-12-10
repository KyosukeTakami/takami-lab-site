import { loadConfig, loadCachedData, fetchLiveData, normalizeItems, loadContent } from "./researchmap.js?v=20261210";
import { renderMultiscaleFigure } from "./figure.js?v=20261210";

// Page language: <html lang="en"> (default) or <html lang="ja">
const LANG = (document.documentElement.lang || "en").toLowerCase().startsWith("ja") ? "ja" : "en";
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------------
// UI strings
// ---------------------------------------------------------------------------
const UI = {
  en: {
    items: (n) => `${n} items`,
    allYears: "All years",
    noTitle: "(no title)",
    tentative: "tentative translation",
    status: { accepted: "Accepted · Forthcoming", preprint: "Preprint · not peer-reviewed", published: "Peer-reviewed" },
    olderNews: (n) => `Show older news (${n})`,
    role: { pi: "Principal Investigator", co: "Co-Investigator" },
    funding: "Funding", period: "Period", roleL: "Role",
    objectives: "Objectives", outcomes: "Expected outcomes", partners: "Partner institutions",
    relatedPubs: "Related publications (linked on researchmap)",
    infra: { planned: "Planned — not yet in operation", operational: "Operational" },
    specs: "Specifications", uses: "Intended uses",
    modalities: "Data modalities", license: "License", assocPubs: "Associated publications",
    citation: "Citation", repo: "GitHub", docs: "Documentation", purpose: "Research purpose",
    awards: "Awards", service: "Academic service",
    career: "Career", interests: "Research interests",
    fetching: "fetching…", liveFailed: "live fetch failed (using cache)",
    rep: "Representative work", topics: "Research topics", coreQ: "Core research question",
    themeNames: { individual: "Individual", collective: "Collective", societal: "Societal" },
    other: "Other",
    noPeople: "",
    links: { paper: "Paper", doi: "DOI", project: "Project", code: "Code", dataset: "Dataset" },
  },
  ja: {
    items: (n) => `${n} 件`,
    allYears: "全ての年",
    noTitle: "（タイトルなし）",
    tentative: "参考訳",
    status: { accepted: "採択済み・未刊行", preprint: "プレプリント（査読前）", published: "査読付き" },
    olderNews: (n) => `過去のニュースを表示（${n}件）`,
    role: { pi: "研究代表者", co: "研究分担者" },
    funding: "資金制度", period: "研究期間", roleL: "役割",
    objectives: "研究目的", outcomes: "期待される成果", partners: "連携機関",
    relatedPubs: "関連業績（researchmap上の紐づけ）",
    infra: { planned: "導入予定（未稼働）", operational: "稼働中" },
    specs: "構成", uses: "用途",
    modalities: "データ形式", license: "ライセンス", assocPubs: "関連論文",
    citation: "引用", repo: "GitHub", docs: "ドキュメント", purpose: "研究目的",
    awards: "受賞", service: "学術コミュニティへの貢献",
    career: "経歴", interests: "研究関心",
    fetching: "取得中…", liveFailed: "再取得に失敗しました（キャッシュを表示中）",
    rep: "代表的な研究", topics: "研究トピック", coreQ: "中心となる問い",
    themeNames: { individual: "個人", collective: "集団", societal: "社会" },
    other: "その他",
    noPeople: "",
    links: { paper: "Paper", doi: "DOI", project: "Project", code: "Code", dataset: "Dataset" },
  },
}[LANG];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// bilingual field picker: {en, ja} | string | array
function L(field) {
  if (field == null) return "";
  if (typeof field === "string" || Array.isArray(field)) return field;
  const v = field[LANG];
  if (v && (typeof v === "string" ? v.trim() : v.length)) return v;
  return field.en || field.ja || "";
}

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function fmtMonth(date) {
  const m = String(date || "").match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return "";
  const [, y, mo] = m;
  if (!mo) return y;
  return LANG === "ja" ? `${y}年${Number(mo)}月` : `${MONTHS_EN[Number(mo) - 1]} ${y}`;
}

function extLink(url, label, cls = "link") {
  if (!url) return "";
  const internal = url.startsWith("#");
  return `<a class="${cls}" href="${escapeHtml(url)}"${internal ? "" : ' target="_blank" rel="noreferrer"'}>${escapeHtml(label)}</a>`;
}

let NAME_VARIANTS = ["Kyosuke Takami", "Kyousuke Takami", "高見 享佑", "高見享佑"];
function highlightPI(authors) {
  const list = Array.isArray(authors) ? authors : String(authors || "").split(/,\s*|\s+and\s+/).filter(Boolean);
  return list.map((a) => {
    const isPI = NAME_VARIANTS.some((v) => a.trim().toLowerCase() === v.toLowerCase());
    return isPI ? `<strong class="author-pi">${escapeHtml(a)}</strong>` : escapeHtml(a);
  }).join(", ");
}

function sectionHidden(id, hidden) {
  const el = $(id);
  if (el) el.hidden = hidden;
}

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
  const root = document.documentElement;
  if (theme === "light") root.classList.add("light");
  else root.classList.remove("light");
  safeStorage("set", "theme", theme);
  const btn = $("toggleTheme");
  if (btn) btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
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
  const pubPage = LANG === "ja" ? "publications-ja.html" : "publications.html";
  const alias = { "#datasets": "#resources", "#about": "#people", "#visiting": "#collaborate" };
  const h = location.hash;
  if (!$("homePage")) return;
  if (h === "#talks") return location.replace(`${pubPage}#talks`);
  if (alias[h]) history.replaceState(null, "", alias[h]);
}

function scrollToHash() {
  const h = decodeURIComponent(location.hash || "").slice(1);
  if (!h) return;
  const el = document.getElementById(h);
  if (el) el.scrollIntoView();
}

// ---------------------------------------------------------------------------
// Home: manual content
// ---------------------------------------------------------------------------
function renderNews(news, limit) {
  const el = $("newsList");
  if (!el) return;
  const items = [...(news?.items || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!items.length) return sectionHidden("news", true);

  const li = (n) => {
    const text = escapeHtml(L(n.text));
    const body = n.link ? `<a class="link" href="${escapeHtml(n.link)}">${text}</a>` : text;
    return `<li class="news-item"><time datetime="${escapeHtml(n.date)}">${escapeHtml(fmtMonth(n.date))}</time><span>${body}</span></li>`;
  };
  const head = items.slice(0, limit);
  const rest = items.slice(limit);
  el.innerHTML = `<ol class="news-list">${head.map(li).join("")}</ol>` +
    (rest.length
      ? `<details class="more"><summary>${escapeHtml(UI.olderNews(rest.length))}</summary><ol class="news-list">${rest.map(li).join("")}</ol></details>`
      : "");
}

function refHref(ref) {
  if (!ref) return "";
  const [kind, id] = String(ref).split(":");
  return { pub: `#pub-${id}`, project: `#project-${id}`, resource: `#resource-${id}` }[kind] || "";
}

function renderThemes(data) {
  const el = $("themeCards");
  if (!el) return;
  const themes = data?.themes || [];
  if (!themes.length) return;
  el.innerHTML = themes.map((t) => {
    const topics = L(t.topics) || [];
    const reps = (t.representative || []).map((r) => {
      const href = refHref(r.ref);
      const label = escapeHtml(L(r.label));
      return href ? `<li><a class="link" href="${href}">${label}</a></li>` : `<li>${label}</li>`;
    }).join("");
    return `
    <article class="theme-card scale-${escapeHtml(t.scale)}" id="theme-${escapeHtml(t.id)}">
      <div class="eyebrow">Theme ${String(t.number).padStart(2, "0")} · ${escapeHtml(L(t.label))}</div>
      <h3>${escapeHtml(L(t.title))}</h3>
      <p class="core-q"><span class="visually-hidden">${escapeHtml(UI.coreQ)}: </span>${escapeHtml(L(t.question))}</p>
      <p>${escapeHtml(L(t.summary))}</p>
      <h4>${escapeHtml(UI.topics)}</h4>
      <ul class="topic-list">${topics.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
      ${reps ? `<h4>${escapeHtml(UI.rep)}</h4><ul class="rep-list">${reps}</ul>` : ""}
    </article>`;
  }).join("");
}

function statusBadge(it) {
  const s = it.status === "accepted" ? "accepted" : it.status === "preprint" || it.peerReviewed === false ? "preprint" : "published";
  return `<span class="badge badge-${s}">${escapeHtml(UI.status[s])}</span>`;
}

function renderSelectedPubs(data, themes) {
  const el = $("selectedPubs");
  if (!el) return;
  const items = data?.items || [];
  if (!items.length) return;
  const themeLabel = Object.fromEntries((themes?.themes || []).map((t) => [t.id, L(t.label)]));

  el.innerHTML = items.map((p) => {
    const lk = p.links || {};
    const links = [
      lk.paper && extLink(lk.paper, UI.links.paper),
      lk.doi && extLink(`https://doi.org/${lk.doi}`, UI.links.doi),
      lk.project && extLink(lk.project, UI.links.project),
      lk.code && extLink(lk.code, UI.links.code),
      lk.dataset && extLink(lk.dataset, UI.links.dataset),
    ].filter(Boolean).join("");
    const chips = (p.themes || []).map((t) =>
      `<a class="chip chip-${escapeHtml(t)}" href="#theme-${escapeHtml(t)}">${escapeHtml(themeLabel[t] || t)}</a>`).join("");
    const fig = p.figure?.src
      ? `<figure class="pub-figure"><img src="${escapeHtml(p.figure.src)}" alt="${escapeHtml(LANG === "ja" ? (p.figure.alt_ja || p.figure.alt_en || "") : (p.figure.alt_en || ""))}" loading="lazy" /></figure>`
      : "";
    return `
    <article class="pub-card" id="pub-${escapeHtml(p.id)}">
      ${fig}
      <div class="pub-venue">
        <span class="venue">${escapeHtml(p.venue)}</span>
        ${p.track ? `<span class="badge">${escapeHtml(p.track)}</span>` : ""}
        ${statusBadge(p)}
      </div>
      <h3 class="pub-title">${escapeHtml(p.title)}</h3>
      <p class="pub-authors">${highlightPI(p.authors)}</p>
      ${p.venueFull && p.venueFull !== p.venue ? `<p class="pub-venue-full muted">${escapeHtml(p.venueFull)}</p>` : ""}
      <p class="pub-summary">${escapeHtml(L(p.summary))}</p>
      <div class="pub-foot">
        <div class="chips">${chips}</div>
        ${links ? `<div class="pub-links">${links}</div>` : ""}
      </div>
    </article>`;
  }).join("");

  injectScholarlyJsonLd(items);
}

function injectScholarlyJsonLd(items) {
  try {
    const graph = items.map((p) => {
      const o = {
        "@type": "ScholarlyArticle",
        headline: p.title,
        name: p.title,
        author: (p.authors || []).map((a) => ({ "@type": "Person", name: a })),
        datePublished: p.status === "published" || p.status === "preprint" ? p.year : undefined,
        isPartOf: p.venueFull ? { "@type": "PublicationEvent", name: p.venueFull } : undefined,
        creativeWorkStatus: p.status === "accepted" ? "Accepted" : p.status === "preprint" ? "Preprint" : "Published",
        sameAs: [p.links?.doi ? `https://doi.org/${p.links.doi}` : null, p.links?.paper || null].filter(Boolean),
      };
      if (!o.sameAs.length) delete o.sameAs;
      return o;
    });
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
    document.head.appendChild(s);
  } catch {
    /* non-critical */
  }
}

function roleKeyOf(role) {
  if (role === "pi" || role === "principal_investigator") return "pi";
  if (role === "co" || role === "coinvestigator") return "co";
  return "";
}

function relatedPubsHtml(rmProject, pubsById) {
  if (!rmProject?.paperIds?.length) return "";
  const list = rmProject.paperIds.map((id) => pubsById.get(id)).filter(Boolean)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 6);
  if (!list.length) return "";
  return `<details class="more"><summary>${escapeHtml(UI.relatedPubs)} (${list.length})</summary><ul class="compact-list">${list.map((p) =>
    `<li>${escapeHtml(p.title)} <span class="muted">— ${escapeHtml([p.venue, p.year].filter(Boolean).join(", "))}</span></li>`).join("")}</ul></details>`;
}

function renderFeaturedProjects(featured, projects, pubs) {
  const el = $("featuredProjects");
  if (!el) return;
  const items = featured?.items || [];
  const rmById = new Map(projects.map((p) => [p.id, p]));
  const pubsById = new Map(pubs.map((p) => [p.id, p]));
  if (!items.length) { el.hidden = true; return; }

  el.innerHTML = items.map((f) => {
    const rk = roleKeyOf(f.role);
    const title = L(f.title);
    const showJaOriginal = LANG === "en" && f.title_en_note && f.title?.ja;
    const optional = [["objectives", UI.objectives], ["outcomes", UI.outcomes], ["partners", UI.partners]]
      .map(([k, label]) => (L(f[k]) ? `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(L(f[k]))}</dd>` : "")).join("");
    const links = (f.links || []).map((l) => extLink(l.url, l.label)).join(" · ");
    return `
    <article class="project-card" id="project-${escapeHtml(f.id)}">
      <div class="pub-venue">${rk ? `<span class="badge badge-role-${rk}">${escapeHtml(UI.role[rk])}</span>` : ""}<span class="muted">${escapeHtml(f.period || "")}</span></div>
      <h3>${escapeHtml(title)}${showJaOriginal ? ` <span class="muted note">(${escapeHtml(UI.tentative)})</span>` : ""}</h3>
      ${showJaOriginal ? `<p class="muted" lang="ja">${escapeHtml(f.title.ja)}</p>` : ""}
      <dl class="meta-list">
        <dt>${escapeHtml(UI.funding)}</dt><dd>${escapeHtml(L(f.funding))}</dd>
        ${optional}
      </dl>
      ${links ? `<p class="small">${links}</p>` : ""}
      ${relatedPubsHtml(rmById.get(String(f.rmId)), pubsById)}
    </article>`;
  }).join("");
}

function renderAllProjects(projects) {
  const el = $("projectList");
  if (!el) return;
  el.innerHTML = projects.slice(0, window.__UI_MAX || 50).map((p) => {
    const rk = roleKeyOf(p.roleKey);
    const period = [p.from, p.to === "9999" ? "" : p.to].filter(Boolean).join(" – ");
    const meta = [p.funder, p.grantNumber, period, rk ? UI.role[rk] : ""].filter(Boolean).join(" · ");
    return `<li><strong>${escapeHtml(p.title || UI.noTitle)}</strong><div class="muted">${escapeHtml(meta)}${p.url ? ` · ${extLink(p.url, "details")}` : ""}</div></li>`;
  }).join("");
}

function renderResources(data, selected) {
  const el = $("resourceCards");
  if (!el) return;
  const items = (data?.items || []).filter((r) => r.status === "public");
  if (!items.length) return;
  const pubTitle = Object.fromEntries((selected?.items || []).map((p) => [p.id, `${p.venue} — ${p.title}`]));

  el.innerHTML = items.map((r) => {
    const dl = [
      [UI.purpose, L(r.purpose)],
      [UI.modalities, L(r.modalities)],
      [LANG === "ja" ? "規模" : "Dataset size", L(r.size)],
      [UI.license, L(r.license)],
    ].filter(([, v]) => v).map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`).join("");
    const pubs = (r.publications || []).filter((id) => pubTitle[id])
      .map((id) => `<li><a class="link" href="#pub-${escapeHtml(id)}">${escapeHtml(pubTitle[id])}</a></li>`).join("");
    const citation = r.citation
      ? `<details class="more"><summary>${escapeHtml(UI.citation)}</summary><p class="citation">${escapeHtml(r.citation)}</p></details>` : "";
    const links = [
      extLink(r.repo, UI.repo),
      extLink(r.docs, UI.docs),
      r.doi ? extLink(`https://doi.org/${r.doi}`, "DOI") : "",
    ].filter(Boolean).join("");
    return `
    <article class="resource-card" id="resource-${escapeHtml(r.id)}">
      <div class="pub-venue"><span class="badge">${escapeHtml(r.type || "resource")}</span></div>
      <h3>${escapeHtml(r.name)}</h3>
      <p>${escapeHtml(L(r.overview))}</p>
      ${dl ? `<dl class="meta-list">${dl}</dl>` : ""}
      ${pubs ? `<h4>${escapeHtml(UI.assocPubs)}</h4><ul class="compact-list">${pubs}</ul>` : ""}
      ${r.note ? `<p class="muted small">${escapeHtml(L(r.note))}</p>` : ""}
      ${citation}
      <div class="pub-links">${links}</div>
    </article>`;
  }).join("");
}

function renderPeople(data, config) {
  const piEl = $("piCard");
  if (piEl && data?.pi) {
    const pi = data.pi;
    const social = config?.lab?.social || {};
    const email = config?.lab?.email;
    const links = [
      social.scholar && extLink(social.scholar, "Google Scholar"),
      social.orcid && extLink(social.orcid, "ORCID"),
      social.researchmap && extLink(social.researchmap, "researchmap"),
      social.github && extLink(social.github, "GitHub"),
      email && `<a class="link" href="mailto:${escapeHtml(email)}">Email</a>`,
    ].filter(Boolean).join("");
    const name = LANG === "ja" ? pi.name_ja : pi.name_en;
    piEl.innerHTML = `
      <img src="${escapeHtml(pi.image)}" alt="${escapeHtml(name)}" class="professor-image" width="120" height="120" loading="lazy" />
      <div class="professor-info">
        <div class="eyebrow">Principal Investigator</div>
        <h3>${escapeHtml(name)}${LANG === "ja" ? ` <span class="muted note">${escapeHtml(pi.name_en)}</span>` : ""}</h3>
        <ul class="plain-list">${(pi.positions || []).map((p) => `<li>${escapeHtml(L(p))}</li>`).join("")}</ul>
        <h4>${escapeHtml(UI.interests)}</h4>
        <ul class="research-interests">${(L(pi.interests) || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
        <h4>${escapeHtml(UI.career)}</h4>
        <ul class="career-list">${(pi.career || []).map((c) =>
          `<li><span class="period">${escapeHtml(c.period || "")}</span><span>${escapeHtml(L(c))}</span></li>`).join("")}</ul>
        <div class="professor-links">${links}</div>
      </div>`;
  }

  const groupsEl = $("memberGroups");
  if (groupsEl) {
    const cats = (data?.categories || []).filter((c) => Array.isArray(c.members) && c.members.length);
    groupsEl.innerHTML = cats.map((c) => `
      <div class="member-group">
        <h3>${escapeHtml(L(c.label))}</h3>
        <ul class="member-list">${c.members.map((m) => {
          const nm = LANG === "ja" ? (m.name_ja || m.name_en) : (m.name_en || m.name_ja);
          const ml = Object.entries(m.links || {}).filter(([, u]) => u).map(([k, u]) => extLink(u, k)).join(" · ");
          return `<li class="member">
            ${m.image ? `<img src="${escapeHtml(m.image)}" alt="" width="56" height="56" loading="lazy" />` : ""}
            <div><strong>${escapeHtml(nm)}</strong>
            ${L(m.role) ? `<div class="muted">${escapeHtml(L(m.role))}${m.years ? ` · ${escapeHtml(m.years)}` : ""}</div>` : ""}
            ${L(m.topic) ? `<div class="small">${escapeHtml(L(m.topic))}</div>` : ""}
            ${ml ? `<div class="small">${ml}</div>` : ""}</div></li>`;
        }).join("")}</ul>
      </div>`).join("");
    groupsEl.hidden = !cats.length;
  }
}

function renderInfrastructure(data) {
  const el = $("infraCards");
  if (!el || !data) return;
  const c = data.computing;
  const e = data.educational;
  const blocks = [];
  if (c) {
    const st = c.status === "operational" ? "operational" : "planned";
    blocks.push(`
    <article class="card">
      <div class="pub-venue"><span class="badge badge-${st}">${escapeHtml(UI.infra[st])}</span></div>
      <h3>${escapeHtml(L(c.title))}</h3>
      <h4>${escapeHtml(UI.specs)}</h4>
      <ul class="bullets">${(L(c.specs) || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
      <h4>${escapeHtml(UI.uses)}</h4>
      <ul class="bullets">${(L(c.uses) || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
    </article>`);
  }
  if (e) {
    blocks.push(`
    <article class="card">
      <h3>${escapeHtml(L(e.title))}</h3>
      <ul class="bullets">${(L(e.items) || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
      ${L(e.governance) ? `<p class="note-box">${escapeHtml(L(e.governance))}</p>` : ""}
    </article>`);
  }
  el.innerHTML = blocks.join("");
}

function renderService(data, awards) {
  const awEl = $("awardList");
  if (awEl) {
    awEl.innerHTML = awards.length
      ? awards.map((a) => `<li><strong>${escapeHtml(a.title)}</strong>
          <div class="muted">${escapeHtml([a.subject ? `“${a.subject}”` : "", a.venue, a.year].filter(Boolean).join(" · "))}</div></li>`).join("")
      : "";
  }
  const svEl = $("serviceList");
  if (svEl) {
    const items = data?.items || [];
    svEl.innerHTML = items.map((s) =>
      `<li><strong>${escapeHtml(L(s.role))}</strong>, ${escapeHtml(s.venue)}${s.period ? ` <span class="muted">(${escapeHtml(s.period)})</span>` : ""}</li>`).join("");
  }
}

function renderStats(pubs, talks, projects) {
  if ($("mPapers")) $("mPapers").textContent = String(pubs.length);
  if ($("mTalks")) $("mTalks").textContent = String(talks.length);
  if ($("mProjects")) $("mProjects").textContent = String(projects.length);
}

// ---------------------------------------------------------------------------
// Publications page (all items from researchmap)
// ---------------------------------------------------------------------------
const PUB_THEMES = [
  {
    key: "collective",
    keywords: [
      "social network", "social emotional", "social and emotional", "bullying", "bystander",
      "interpersonal", "conforming", "peer", "classroom relationship", "multi-agent", "agent-based",
      "llm-based agents", "collaborat", "いじめ",
    ],
  },
  {
    key: "societal",
    keywords: [
      "national assessment", "public educational data", "policy", "municipal", "dashboard",
      "privacy", "computer-based testing", "cbt", "large-scale", "at scale", "teacher workshop",
      "infrastructure", "well-being", "教育データ",
    ],
  },
  {
    key: "individual",
    keywords: [
      "llm", "language model", "chatgpt", "gpt", "feedback", "learner", "student", "knowledge tracing",
      "personality", "recommend", "self-explanation", "self- explanation", "stuck point", "benchmark",
      "examination", "hypothes", "cognit", "motivat", "explainable", "programming", "scoring",
      "e-learning", "pen stroke", "kanji", "neural",
    ],
  },
];

function classifyPub(it) {
  const hay = `${it.title} ${it.venue}`.toLowerCase();
  for (const theme of PUB_THEMES) {
    if (theme.keywords.some((k) => hay.includes(k))) return theme.key;
  }
  return "other";
}

function pubItemHtml(it) {
  const doiLink = it.doi ? `https://doi.org/${encodeURI(it.doi)}` : "";
  const links = [
    it.url ? `<a href="${escapeHtml(it.url)}" target="_blank" rel="noreferrer">link</a>` : "",
    doiLink ? `<a href="${escapeHtml(doiLink)}" target="_blank" rel="noreferrer">doi</a>` : "",
  ].filter(Boolean).join(" · ");
  const meta = [it.venue, it.year].filter(Boolean).join(" · ");
  const authors = it.authors ? `<div class="pub-authors">${highlightPI(it.authors)}</div>` : "";
  return `<li>
    <div><strong>${escapeHtml(it.title || UI.noTitle)}</strong></div>
    ${authors}
    <div class="muted">${escapeHtml(meta)}${links ? ` · ${links}` : ""}</div>
  </li>`;
}

let exportUrl = null;
function renderPublications(items, { query = "", year = "", view = "year" } = {}) {
  const listEl = $("pubList");
  if (!listEl) return;
  const q = query.trim().toLowerCase();
  const filtered = items.filter((it) => {
    if (year && (it.year || "") !== year) return false;
    if (!q) return true;
    return `${it.title} ${it.venue} ${it.year} ${it.authors}`.toLowerCase().includes(q);
  });

  if ($("pubCount")) $("pubCount").textContent = UI.items(filtered.length);
  const visible = filtered.slice(0, Math.max(window.__UI_MAX || 50, 200));

  if (view === "theme") {
    const groups = new Map();
    for (const it of visible) {
      const k = classifyPub(it);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(it);
    }
    const order = ["individual", "collective", "societal", "other"];
    listEl.innerHTML = order.filter((k) => groups.has(k)).map((k) => `
      <div class="pub-group">
        <h3 class="pub-group-title">${escapeHtml(k === "other" ? UI.other : UI.themeNames[k])} <span class="muted">(${groups.get(k).length})</span></h3>
        <ol class="publist">${groups.get(k).map(pubItemHtml).join("")}</ol>
      </div>`).join("");
  } else {
    listEl.innerHTML = `<ol class="publist">${visible.map(pubItemHtml).join("")}</ol>`;
  }

  const exp = $("pubExport");
  if (exp) {
    if (exportUrl) URL.revokeObjectURL(exportUrl);
    exportUrl = URL.createObjectURL(new Blob([JSON.stringify(filtered, null, 2)], { type: "application/json" }));
    exp.href = exportUrl;
  }
}

function renderTalks(items) {
  const el = $("talkList");
  if (!el) return;
  el.innerHTML = items.slice(0, window.__UI_MAX || 50).map((it) => {
    const meta = [it.venue, it.year].filter(Boolean).join(" · ");
    return `<li>
      <div><strong>${escapeHtml(it.title || UI.noTitle)}</strong></div>
      <div class="muted">${escapeHtml(meta)}${it.authors ? ` · ${escapeHtml(it.authors)}` : ""}</div>
    </li>`;
  }).join("");
}

function fillYearFilter(items) {
  const sel = $("yearFilter");
  if (!sel) return;
  const current = sel.value;
  const years = Array.from(new Set(items.map((x) => x.year).filter(Boolean))).sort((a, b) => b.localeCompare(a));
  sel.innerHTML = `<option value="">${escapeHtml(UI.allYears)}</option>` + years.map((y) => `<option value="${y}">${y}</option>`).join("");
  if (years.includes(current)) sel.value = current;
}

function setStatus(msg) {
  if ($("dataStatus")) $("dataStatus").textContent = msg;
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
async function boot() {
  initTheme();
  initNav();
  handleLegacyAnchors();
  $("toggleTheme")?.addEventListener("click", () => {
    const isLight = document.documentElement.classList.contains("light");
    setTheme(isLight ? "dark" : "light");
  });
  if ($("yearNow")) $("yearNow").textContent = String(new Date().getFullYear());

  const isHome = !!$("homePage");
  renderMultiscaleFigure($("multiscaleFigure"), LANG);

  let config = {};
  try {
    config = await loadConfig();
  } catch (e) {
    console.warn(e);
  }
  window.__UI_MAX = config?.ui?.maxItemsPerSection ?? 50;
  if (Array.isArray(config?.professor?.name_variants)) NAME_VARIANTS = config.professor.name_variants;

  // Manual content (independent of researchmap)
  const names = isHome
    ? ["research-themes", "selected-publications", "news", "people", "infrastructure", "resources", "featured-projects", "academic-service"]
    : [];
  const content = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await loadContent(n)])));

  if (isHome) {
    renderNews(content.news, config?.ui?.newsOnHome ?? 5);
    renderThemes(content["research-themes"]);
    renderSelectedPubs(content["selected-publications"], content["research-themes"]);
    renderResources(content.resources, content["selected-publications"]);
    renderPeople(content.people, config);
    renderInfrastructure(content.infrastructure);
  }

  // researchmap data is only needed on pages that display it
  const needsRm = ["mPapers", "pubList", "talkList", "projectList", "awardList", "featuredProjects"].some((id) => $(id));
  if (!needsRm) return;

  // researchmap data: cache first
  const renderRm = (data) => {
    const pubs = normalizeItems(data?.published_papers ?? [], "published_papers");
    const talks = normalizeItems(data?.presentations ?? [], "presentations");
    const projects = normalizeItems(data?.research_projects ?? [], "research_projects");
    const awards = normalizeItems(data?.awards ?? [], "awards");
    renderStats(pubs, talks, projects);
    if (isHome) {
      renderFeaturedProjects(content["featured-projects"], projects, pubs);
      renderAllProjects(projects);
      renderService(content["academic-service"], awards);
    } else {
      fillYearFilter(pubs);
      renderPublications(pubs, currentOpts());
      renderTalks(talks);
      renderService(null, awards);
    }
    return pubs;
  };
  const currentOpts = () => ({
    query: $("searchInput")?.value || "",
    year: $("yearFilter")?.value || "",
    view: $("viewMode")?.value || "year",
  });

  const cached = await loadCachedData();
  let pubs = renderRm(cached);
  setStatus(cached?.meta?.fetchedAt ? `cache: ${cached.meta.fetchedAt}` : "cache: (none)");
  scrollToHash();

  // filters (publications page)
  const update = () => renderPublications(pubs, currentOpts());
  $("searchInput")?.addEventListener("input", update);
  $("yearFilter")?.addEventListener("change", update);
  $("viewMode")?.addEventListener("change", update);

  // best-effort live fetch (may fail due to CORS) — cache stays on failure
  const tryLive = async (force) => {
    const live = await fetchLiveData(config, { force });
    if (!live?.meta?.itemsTotal) throw new Error("empty live result");
    pubs = renderRm(live);
    setStatus(`live: ${live.meta.fetchedAt}`);
  };
  tryLive(false).catch(() => { /* keep cache */ });

  $("refreshBtn")?.addEventListener("click", async () => {
    setStatus(UI.fetching);
    try {
      await tryLive(true);
    } catch (e) {
      console.error(e);
      setStatus(UI.liveFailed);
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
