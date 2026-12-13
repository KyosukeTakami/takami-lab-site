// Pure HTML renderers shared by the browser (assets/app.js) and the static
// pre-renderer (scripts/build_static.mjs). No DOM access in this module.

export const UI = {
  en: {
    items: (n) => `${n} items`,
    allYears: "All years",
    noTitle: "(no title)",
    tentative: "tentative translation",
    status: { accepted: "Accepted · Forthcoming", preprint: "Preprint · not peer-reviewed", published: "Peer-reviewed" },
    olderNews: (n) => `Show older news (${n})`,
    role: { pi: "Principal Investigator", co: "Co-Investigator" },
    funding: "Funding",
    objectives: "Objectives", outcomes: "Expected outcomes", partners: "Partner institutions",
    relatedPubs: "Related publications (linked on researchmap)",
    infra: { planned: "Planned — not yet in operation", operational: "Operational" },
    specs: "Specifications", uses: "Intended uses",
    modalities: "Data modalities", license: "License", assocPubs: "Associated publications",
    citation: "Citation", repo: "GitHub", docs: "Documentation", purpose: "Research purpose", size: "Dataset size",
    career: "Career", interests: "Research interests", concurrent: "Concurrent appointments",
    fetching: "fetching…", liveFailed: "live fetch failed (using cache)",
    rep: "Representative work", topics: "Research topics", coreQ: "Core research question",
    themeNames: { individual: "Individual", collective: "Collective", societal: "Societal" },
    other: "Other",
    links: { paper: "Paper", doi: "DOI", projectPage: "Project page", code: "Code", dataset: "Dataset", funding: "Grant" },
    keyFinding: "Key finding", contribution: "Contribution", keyResults: "Key results", contributions: "Contributions",
    evidence: "Source", bibtex: "BibTeX", copy: "Copy", copied: "Copied",
    pointsSummary: "Contribution, key finding & source",
    details: "details",
    project: {
      eyebrow: "Research project", paper: "Paper", overview: "Overview", figures: "Figures", results: "Contributions & key results",
      data: "Dataset & code", license: "License", cite: "How to cite", related: "Related publications",
      contact: "Questions, data access, or collaboration:", contactLink: "Contact Takami Lab",
      home: "Home", research: "Research", format: "Format", access: "Access",
      paperLicense: "Paper", datasetLicense: "Dataset", codeLicense: "Code",
    },
  },
  ja: {
    items: (n) => `${n} 件`,
    allYears: "全ての年",
    noTitle: "（タイトルなし）",
    tentative: "参考訳",
    status: { accepted: "採択済み・未刊行", preprint: "プレプリント（査読前）", published: "査読付き" },
    olderNews: (n) => `過去のニュースを表示（${n}件）`,
    role: { pi: "研究代表者", co: "研究分担者" },
    funding: "資金制度",
    objectives: "研究目的", outcomes: "期待される成果", partners: "連携機関",
    relatedPubs: "関連業績（researchmap上の紐づけ）",
    infra: { planned: "導入予定（未稼働）", operational: "稼働中" },
    specs: "構成", uses: "用途",
    modalities: "データ形式", license: "ライセンス", assocPubs: "関連論文",
    citation: "引用", repo: "GitHub", docs: "ドキュメント", purpose: "研究目的", size: "規模",
    career: "経歴", interests: "研究関心", concurrent: "兼務",
    fetching: "取得中…", liveFailed: "再取得に失敗しました（キャッシュを表示中）",
    rep: "代表的な研究", topics: "研究トピック", coreQ: "中心となる問い",
    themeNames: { individual: "個人", collective: "集団", societal: "社会" },
    other: "その他",
    links: { paper: "Paper", doi: "DOI", projectPage: "プロジェクトページ", code: "Code", dataset: "Dataset", funding: "研究課題" },
    keyFinding: "主な知見", contribution: "研究上の貢献", keyResults: "主要な結果", contributions: "研究上の貢献",
    evidence: "出典", bibtex: "BibTeX", copy: "コピー", copied: "コピーしました",
    pointsSummary: "研究上の貢献・主な知見・出典",
    details: "詳細",
    project: {
      eyebrow: "研究プロジェクト", paper: "論文", overview: "概要", figures: "図", results: "研究上の貢献と主要な結果",
      data: "データセット・コード", license: "ライセンス", cite: "引用方法", related: "関連論文",
      contact: "ご質問・データ利用・共同研究のご相談：", contactLink: "高見研究室へのお問い合わせ",
      home: "ホーム", research: "研究", format: "形式", access: "入手方法",
      paperLicense: "論文", datasetLicense: "データセット", codeLicense: "コード",
    },
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
const esc = escapeHtml;

// bilingual field picker: {en, ja} | string | array
export function pick(field, lang) {
  if (field == null) return "";
  if (typeof field === "string" || Array.isArray(field)) return field;
  const v = field[lang];
  if (v && (typeof v === "string" ? v.trim() : v.length)) return v;
  return field.en || field.ja || "";
}

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function fmtMonth(date, lang) {
  const m = String(date || "").match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return "";
  const [, y, mo] = m;
  if (!mo) return y;
  return lang === "ja" ? `${y}年${Number(mo)}月` : `${MONTHS_EN[Number(mo) - 1]} ${y}`;
}

const DEFAULT_NAMES = ["Kyosuke Takami", "Kyousuke Takami", "高見 享佑", "高見享佑"];

/**
 * Rendering context.
 * lang: "en" | "ja"; root: relative path to the site root ("" or "../");
 * onHome: true when rendering into the home page (in-page anchors).
 */
export function createContext({ lang = "en", root = "", onHome = false, nameVariants = DEFAULT_NAMES } = {}) {
  const l = lang === "ja" ? "ja" : "en";
  return { lang: l, t: UI[l], root, onHome, nameVariants };
}

const PAGES = {
  en: { home: "index.html", publications: "publications.html", join: "join.html" },
  ja: { home: "ja.html", publications: "publications-ja.html", join: "join.html" },
};

export function pageUrl(ctx, page, slug = "") {
  if (page === "project") return `${ctx.root}projects/${slug}${ctx.lang === "ja" ? "-ja" : ""}.html`;
  return `${ctx.root}${PAGES[ctx.lang][page]}`;
}

// "#pub-x" style anchors live on the home page
function homeAnchor(ctx, hash) {
  return ctx.onHome ? hash : `${pageUrl(ctx, "home")}${hash}`;
}

function resolveHref(ctx, url) {
  if (!url) return "";
  if (url.startsWith("#")) return homeAnchor(ctx, url);
  if (/^(https?:|mailto:)/.test(url)) return url;
  return ctx.root + url;
}

function linkHtml(ctx, url, label, cls = "link") {
  const href = resolveHref(ctx, url);
  if (!href) return "";
  const external = /^https?:/.test(href);
  return `<a class="${cls}" href="${esc(href)}"${external ? ' target="_blank" rel="noreferrer"' : ""}>${esc(label)}</a>`;
}

export function highlightPI(authors, ctx) {
  const list = Array.isArray(authors) ? authors : String(authors || "").split(/,\s*|\s+and\s+/).filter(Boolean);
  const names = (ctx.nameVariants || DEFAULT_NAMES).map((v) => v.toLowerCase());
  return list.map((a) => (names.includes(a.trim().toLowerCase())
    ? `<strong class="author-pi">${esc(a)}</strong>`
    : esc(a))).join(", ");
}

function bulletList(items, cls = "bullets") {
  const arr = Array.isArray(items) ? items.filter(Boolean) : [];
  return arr.length ? `<ul class="${cls}">${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
}

// ---------------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------------
function statusKey(p) {
  if (p.status === "accepted") return "accepted";
  if (p.status === "preprint" || p.peerReviewed === false) return "preprint";
  return "published";
}

function statusBadge(p, ctx) {
  const s = statusKey(p);
  return `<span class="badge badge-${s}">${esc(ctx.t.status[s])}</span>`;
}

/** Representative figure. Hidden entirely when no image is provided. */
export function figureHtml(fig, ctx, cls = "pub-figure") {
  if (!fig || !fig.src) return "";
  const lang = ctx.lang;
  const alt = pick(fig.alt, lang) || (lang === "ja" ? (fig.alt_ja || fig.alt_en) : fig.alt_en) || "";
  const cap = pick(fig.caption, lang);
  const credit = pick(fig.credit, lang);
  const src = /^https?:/.test(fig.src) ? fig.src : ctx.root + fig.src;
  const dims = fig.width && fig.height ? ` width="${Number(fig.width)}" height="${Number(fig.height)}"` : "";
  const capHtml = cap || credit
    ? `<figcaption>${esc(cap)}${credit ? ` <span class="muted">${esc(credit)}</span>` : ""}</figcaption>`
    : "";
  return `<figure class="${cls}"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async"${dims} />${capHtml}</figure>`;
}

/** Key finding / contribution — rendered only when a verifiable source is recorded. */
function pointsHtml(item, ctx) {
  if (!item?.evidence?.source) return "";
  const kf = pick(item.keyFinding, ctx.lang);
  const co = pick(item.contribution, ctx.lang);
  if (!kf && !co) return "";
  const ev = item.evidence;
  const src = ev.url ? linkHtml(ctx, ev.url, pick(ev.source, ctx.lang)) : esc(pick(ev.source, ctx.lang));
  return `<dl class="pub-points">
        ${co ? `<dt>${esc(ctx.t.contribution)}</dt><dd>${esc(co)}</dd>` : ""}
        ${kf ? `<dt>${esc(ctx.t.keyFinding)}</dt><dd>${esc(kf)}</dd>` : ""}
      </dl>
      <p class="evidence">${esc(ctx.t.evidence)}: ${src}</p>`;
}

export function bibtexHtml(bib, id, ctx, { open = false } = {}) {
  if (!bib || !String(bib).trim()) return "";
  const bid = `bib-${id}`;
  return `<details class="more bibtex"${open ? " open" : ""}><summary>${esc(ctx.t.bibtex)}</summary>
        <div class="bibtex-wrap"><button type="button" class="btn small copy-btn" data-copy="${esc(bid)}" data-copied="${esc(ctx.t.copied)}" hidden>${esc(ctx.t.copy)}</button>
        <pre class="bibtex-code" id="${esc(bid)}"><code>${esc(String(bib).trim())}</code></pre></div></details>`;
}

function pubLinksHtml(p, ctx) {
  const lk = p.links || {};
  const out = [
    lk.paper && linkHtml(ctx, lk.paper, ctx.t.links.paper),
    lk.doi && linkHtml(ctx, `https://doi.org/${lk.doi}`, ctx.t.links.doi),
    p.projectPage && linkHtml(ctx, pageUrl({ ...ctx, root: "" }, "project", p.projectPage), ctx.t.links.projectPage),
    lk.code && linkHtml(ctx, lk.code, ctx.t.links.code),
    lk.dataset && linkHtml(ctx, lk.dataset, ctx.t.links.dataset),
    lk.funding && linkHtml(ctx, lk.funding, ctx.t.links.funding),
  ].filter(Boolean);
  return out.join("");
}

// ---------------------------------------------------------------------------
// Home page sections
// ---------------------------------------------------------------------------
export function newsHtml(news, ctx, limit = 5) {
  const items = [...(news?.items || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!items.length) return "";
  const li = (n) => {
    const text = esc(pick(n.text, ctx.lang));
    const body = n.link ? `<a class="link" href="${esc(resolveHref(ctx, n.link))}">${text}</a>` : text;
    return `<li class="news-item"><time datetime="${esc(n.date)}">${esc(fmtMonth(n.date, ctx.lang))}</time><span>${body}</span></li>`;
  };
  const head = items.slice(0, limit);
  const rest = items.slice(limit);
  return `<ol class="news-list">${head.map(li).join("")}</ol>` +
    (rest.length
      ? `<details class="more"><summary>${esc(ctx.t.olderNews(rest.length))}</summary><ol class="news-list">${rest.map(li).join("")}</ol></details>`
      : "");
}

function refHref(ref, ctx) {
  if (!ref) return "";
  const [kind, id] = String(ref).split(":");
  const hash = { pub: `#pub-${id}`, project: `#project-${id}`, resource: `#resource-${id}` }[kind];
  if (hash) return homeAnchor(ctx, hash);
  if (kind === "page") return pageUrl(ctx, "project", id);
  return "";
}

export function themesHtml(data, ctx) {
  const themes = data?.themes || [];
  return themes.map((t) => {
    const reps = (t.representative || []).map((r) => {
      const href = refHref(r.ref, ctx);
      const label = esc(pick(r.label, ctx.lang));
      // Several papers under one item, e.g. "Social neuroscience of aggression: SCAN · eNeuro · Handbook"
      const papers = (r.papers || []).filter((p) => p.url).map((p) =>
        `<a class="link" href="${esc(p.url)}" target="_blank" rel="noreferrer"${p.title ? ` title="${esc(p.title)}"` : ""}>${esc(p.label)}</a>`);
      if (papers.length) return `<li>${label}${ctx.lang === "ja" ? "：" : ": "}<span class="rep-papers">${papers.join(" · ")}</span></li>`;
      return href ? `<li><a class="link" href="${esc(href)}">${label}</a></li>` : `<li>${label}</li>`;
    }).join("");
    return `
    <article class="theme-card scale-${esc(t.scale)}" id="theme-${esc(t.id)}">
      <div class="eyebrow">Theme ${String(t.number).padStart(2, "0")} · ${esc(pick(t.label, ctx.lang))}</div>
      <h3>${esc(pick(t.title, ctx.lang))}</h3>
      <p class="core-q"><span class="visually-hidden">${esc(ctx.t.coreQ)}: </span>${esc(pick(t.question, ctx.lang))}</p>
      <p>${esc(pick(t.summary, ctx.lang))}</p>
      <h4>${esc(ctx.t.topics)}</h4>
      ${bulletList(pick(t.topics, ctx.lang), "topic-list")}
      ${reps ? `<h4>${esc(ctx.t.rep)}</h4><ul class="rep-list">${reps}</ul>` : ""}
    </article>`;
  }).join("");
}

export function selectedPubCardHtml(p, ctx, themeLabels = {}) {
  const chips = (p.themes || []).map((t) =>
    `<a class="chip chip-${esc(t)}" href="${esc(homeAnchor(ctx, `#theme-${t}`))}">${esc(themeLabels[t] || t)}</a>`).join("");
  const links = pubLinksHtml(p, ctx);
  const points = pointsHtml(p, ctx);
  return `
    <article class="pub-card" id="pub-${esc(p.id)}">
      ${figureHtml(p.figure, ctx)}
      <div class="pub-venue">
        <span class="venue">${esc(p.venue)}</span>
        ${p.track ? `<span class="badge">${esc(p.track)}</span>` : ""}
        ${statusBadge(p, ctx)}
      </div>
      <h3 class="pub-title">${esc(p.title)}</h3>
      <p class="pub-authors">${highlightPI(p.authors, ctx)}</p>
      ${p.venueFull && p.venueFull !== p.venue ? `<p class="pub-venue-full muted">${esc(p.venueFull)}</p>` : ""}
      <p class="pub-summary">${esc(pick(p.summary, ctx.lang))}</p>
      ${points ? `<details class="more pub-more"><summary>${esc(ctx.t.pointsSummary)}</summary>
      ${points}
      </details>` : ""}
      <div class="pub-foot">
        <div class="chips">${chips}</div>
        ${links ? `<div class="pub-links">${links}</div>` : ""}
      </div>
      ${bibtexHtml(p.bibtex, p.id, ctx)}
    </article>`;
}

export function themeLabelMap(themesData, ctx) {
  return Object.fromEntries((themesData?.themes || []).map((t) => [t.id, pick(t.label, ctx.lang)]));
}

export function selectedPubsHtml(data, themesData, ctx) {
  const labels = themeLabelMap(themesData, ctx);
  return (data?.items || []).map((p) => selectedPubCardHtml(p, ctx, labels)).join("");
}

/** schema.org ScholarlyArticle graph for selected publications */
export function scholarlyArticles(items, ctx) {
  return (items || []).map((p) => {
    const o = {
      "@type": "ScholarlyArticle",
      headline: p.title,
      name: p.title,
      author: (p.authors || []).map((a) => ({ "@type": "Person", name: a })),
      isPartOf: p.venueFull ? { "@type": "PublicationEvent", name: p.venueFull } : undefined,
      datePublished: p.status === "accepted" ? undefined : p.year,
      creativeWorkStatus: p.status === "accepted" ? "Accepted" : p.status === "preprint" ? "Preprint" : "Published",
      url: p.links?.paper || (p.links?.doi ? `https://doi.org/${p.links.doi}` : undefined),
      sameAs: [p.links?.doi ? `https://doi.org/${p.links.doi}` : null, p.links?.paper || null].filter(Boolean),
      abstract: pick(p.contribution, ctx.lang) || undefined,
    };
    if (!o.sameAs.length) delete o.sameAs;
    return JSON.parse(JSON.stringify(o));
  });
}

function roleKeyOf(role) {
  if (role === "pi" || role === "principal_investigator") return "pi";
  if (role === "co" || role === "coinvestigator") return "co";
  return "";
}

export function featuredProjectsHtml(featured, projects, pubs, ctx) {
  const rmById = new Map((projects || []).map((p) => [p.id, p]));
  const pubsById = new Map((pubs || []).map((p) => [p.id, p]));
  return (featured?.items || []).map((f) => {
    const rk = roleKeyOf(f.role);
    const showJaOriginal = ctx.lang === "en" && f.title_en_note && f.title?.ja;
    const optional = [["objectives", ctx.t.objectives], ["outcomes", ctx.t.outcomes], ["partners", ctx.t.partners]]
      .map(([k, label]) => (pick(f[k], ctx.lang) ? `<dt>${esc(label)}</dt><dd>${esc(pick(f[k], ctx.lang))}</dd>` : "")).join("");
    const links = (f.links || []).map((l) => linkHtml(ctx, l.url, l.label)).join(" · ");
    const rm = rmById.get(String(f.rmId));
    let related = "";
    if (rm?.paperIds?.length) {
      const list = rm.paperIds.map((id) => pubsById.get(id)).filter(Boolean)
        .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
      if (list.length) {
        related = `<details class="more"><summary>${esc(ctx.t.relatedPubs)} (${list.length})</summary><ul class="compact-list">${list.map((p) =>
          `<li>${esc(p.title)} <span class="muted">— ${esc([p.venue, p.year].filter(Boolean).join(", "))}</span></li>`).join("")}</ul></details>`;
      }
    }
    return `
    <article class="project-card" id="project-${esc(f.id)}">
      <div class="pub-venue">${rk ? `<span class="badge badge-role-${rk}">${esc(ctx.t.role[rk])}</span>` : ""}<span class="muted">${esc(f.period || "")}</span></div>
      <h3>${esc(pick(f.title, ctx.lang))}${showJaOriginal ? ` <span class="muted note">(${esc(ctx.t.tentative)})</span>` : ""}</h3>
      ${showJaOriginal ? `<p class="muted" lang="ja">${esc(f.title.ja)}</p>` : ""}
      <dl class="meta-list">
        <dt>${esc(ctx.t.funding)}</dt><dd>${esc(pick(f.funding, ctx.lang))}</dd>
        ${optional}
      </dl>
      ${links ? `<p class="small">${links}</p>` : ""}
      ${related}
    </article>`;
  }).join("");
}

export function allProjectsHtml(projects, ctx, max = 50) {
  return (projects || []).slice(0, max).map((p) => {
    const rk = roleKeyOf(p.roleKey);
    const period = [p.from, p.to === "9999" ? "" : p.to].filter(Boolean).join(" – ");
    const meta = [p.funder, p.grantNumber, period, rk ? ctx.t.role[rk] : ""].filter(Boolean).join(" · ");
    return `<li><strong>${esc(p.title || ctx.t.noTitle)}</strong><div class="muted">${esc(meta)}${p.url ? ` · ${linkHtml(ctx, p.url, ctx.t.details)}` : ""}</div></li>`;
  }).join("");
}

export function resourcesHtml(data, selected, ctx) {
  const items = (data?.items || []).filter((r) => r.status === "public");
  const pubTitle = Object.fromEntries((selected?.items || []).map((p) => [p.id, `${p.venue} — ${p.title}`]));
  return items.map((r) => {
    const dl = [
      [ctx.t.purpose, pick(r.purpose, ctx.lang)],
      [ctx.t.modalities, pick(r.modalities, ctx.lang)],
      [ctx.t.size, pick(r.size, ctx.lang)],
      [ctx.t.license, pick(r.license, ctx.lang)],
    ].filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
    const pubs = (r.publications || []).filter((id) => pubTitle[id])
      .map((id) => `<li><a class="link" href="${esc(homeAnchor(ctx, `#pub-${id}`))}">${esc(pubTitle[id])}</a></li>`).join("");
    const citation = r.citation
      ? `<details class="more"><summary>${esc(ctx.t.citation)}</summary><p class="citation">${esc(r.citation)}</p></details>` : "";
    const links = [
      linkHtml(ctx, r.repo, ctx.t.repo),
      linkHtml(ctx, r.docs, ctx.t.docs),
      r.doi ? linkHtml(ctx, `https://doi.org/${r.doi}`, "DOI") : "",
      r.projectPage ? linkHtml(ctx, pageUrl({ ...ctx, root: "" }, "project", r.projectPage), ctx.t.links.projectPage) : "",
    ].filter(Boolean).join("");
    return `
    <article class="resource-card" id="resource-${esc(r.id)}">
      <div class="pub-venue"><span class="badge">${esc(r.type || "resource")}</span></div>
      <h3>${esc(r.name)}</h3>
      <p>${esc(pick(r.overview, ctx.lang))}</p>
      ${dl ? `<dl class="meta-list">${dl}</dl>` : ""}
      ${pubs ? `<h4>${esc(ctx.t.assocPubs)}</h4><ul class="compact-list">${pubs}</ul>` : ""}
      ${r.note ? `<p class="muted small">${esc(pick(r.note, ctx.lang))}</p>` : ""}
      ${citation}
      <div class="pub-links">${links}</div>
    </article>`;
  }).join("");
}

export function piHtml(people, config, ctx) {
  const pi = people?.pi;
  if (!pi) return "";
  const social = config?.lab?.social || {};
  const email = config?.lab?.email;
  const links = [
    social.scholar && linkHtml(ctx, social.scholar, "Google Scholar"),
    social.orcid && linkHtml(ctx, social.orcid, "ORCID"),
    social.researchmap && linkHtml(ctx, social.researchmap, "researchmap"),
    social.github && linkHtml(ctx, social.github, "GitHub"),
    email && `<a class="link" href="mailto:${esc(email)}">Email</a>`,
  ].filter(Boolean).join("");
  const name = ctx.lang === "ja" ? pi.name_ja : pi.name_en;
  const concurrent = (pi.concurrent || []).filter((c) => c.show !== false);
  return `
      <img src="${esc(ctx.root + pi.image)}" alt="${esc(name)}" class="professor-image" width="120" height="120" loading="lazy" />
      <div class="professor-info">
        <div class="eyebrow">Principal Investigator</div>
        <h3>${esc(name)}${ctx.lang === "ja" ? ` <span class="muted note">${esc(pi.name_en)}</span>` : ""}</h3>
        <ul class="plain-list">${(pi.positions || []).map((p) => `<li>${esc(pick(p, ctx.lang))}</li>`).join("")}</ul>
        ${concurrent.length ? `<h4>${esc(ctx.t.concurrent)}</h4>
        <ul class="career-list">${concurrent.map((c) =>
          `<li><span class="period">${esc(c.period || "")}</span><span>${esc(pick(c, ctx.lang))}</span></li>`).join("")}</ul>` : ""}
        <h4>${esc(ctx.t.interests)}</h4>
        <ul class="research-interests">${(pick(pi.interests, ctx.lang) || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <h4>${esc(ctx.t.career)}</h4>
        <ul class="career-list">${(pi.career || []).map((c) =>
          `<li><span class="period">${esc(c.period || "")}</span><span>${esc(pick(c, ctx.lang))}</span></li>`).join("")}</ul>
        <div class="professor-links">${links}</div>
      </div>`;
}

/** Returns "" when no category has members (the container stays hidden). */
export function memberGroupsHtml(people, ctx) {
  const cats = (people?.categories || []).filter((c) => Array.isArray(c.members) && c.members.length);
  return cats.map((c) => `
      <div class="member-group">
        <h3>${esc(pick(c.label, ctx.lang))}</h3>
        <ul class="member-list">${c.members.map((m) => {
          const nm = ctx.lang === "ja" ? (m.name_ja || m.name_en) : (m.name_en || m.name_ja);
          const ml = Object.entries(m.links || {}).filter(([, u]) => u).map(([k, u]) => linkHtml(ctx, u, k)).join(" · ");
          return `<li class="member">
            ${m.image ? `<img src="${esc(ctx.root + m.image)}" alt="" width="56" height="56" loading="lazy" />` : ""}
            <div><strong>${esc(nm)}</strong>
            ${pick(m.role, ctx.lang) ? `<div class="muted">${esc(pick(m.role, ctx.lang))}${m.years ? ` · ${esc(m.years)}` : ""}</div>` : ""}
            ${pick(m.topic, ctx.lang) ? `<div class="small">${esc(pick(m.topic, ctx.lang))}</div>` : ""}
            ${ml ? `<div class="small">${ml}</div>` : ""}</div></li>`;
        }).join("")}</ul>
      </div>`).join("");
}

/** Real photo of lab equipment (responsive srcset; metadata must be stripped before committing). */
function photoHtml(ph, ctx, sizes = "(max-width: 720px) 100vw, 560px") {
  if (!ph?.src) return "";
  const src = ctx.root + ph.src;
  const srcset = ph.srcSmall
    ? ` srcset="${esc(ctx.root + ph.srcSmall)} ${Number(ph.srcSmallWidth || 800)}w, ${esc(src)} ${Number(ph.width)}w" sizes="${esc(sizes)}"`
    : "";
  const dims = ph.width && ph.height ? ` width="${Number(ph.width)}" height="${Number(ph.height)}"` : "";
  const cap = pick(ph.caption, ctx.lang);
  return `<figure class="infra-photo"><img src="${esc(src)}"${srcset} alt="${esc(pick(ph.alt, ctx.lang))}"${dims} loading="lazy" decoding="async" />${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure>`;
}

const infraStatus = (c) => (c?.status === "operational" ? "operational" : "planned");

/** Home page: standalone infrastructure feature (photo + stat tiles + key points; details on join.html). */
export function infrastructureFeatureHtml(data, ctx) {
  if (!data) return "";
  const c = data.computing;
  const e = data.educational;
  const st = infraStatus(c);
  const tiles = (c?.highlights || []).map((h) => {
    const value = String(pick(h.value, ctx.lang) || h.value);
    const kind = /^\d/.test(value) ? "is-number" : "is-text"; // numbers stand out; word tiles stay smaller
    return `
        <li class="stat-tile">
          <span class="stat-value ${kind}">${esc(value)}${h.unit ? ` <small>${esc(h.unit)}</small>` : ""}</span>
          <span class="stat-label">${esc(pick(h.label, ctx.lang))}</span>
        </li>`;
  }).join("");
  const edu = pick(e?.summary, ctx.lang) || [];
  return `
    <div class="infra-feature-grid">
      ${photoHtml(c?.photo, ctx, "(max-width: 860px) 100vw, 540px")}
      <div class="infra-feature-body">
        <div class="pub-venue"><span class="badge badge-${st}">${esc(ctx.t.infra[st])}</span><span class="muted">${esc(pick(c?.title, ctx.lang))}</span></div>
        ${tiles ? `<ul class="stat-tiles">${tiles}</ul>` : ""}
        ${pick(c?.note, ctx.lang) ? `<p class="small muted">${esc(pick(c.note, ctx.lang))}</p>` : ""}
        ${edu.length ? `<h3 class="infra-edu-title">${esc(pick(e.title, ctx.lang))}</h3>${bulletList(edu)}` : ""}
      </div>
    </div>`;
}

export function infrastructureHtml(data, ctx) {
  if (!data) return "";
  const c = data.computing;
  const e = data.educational;
  const blocks = [];
  if (c) {
    const st = infraStatus(c);
    blocks.push(`
    <article class="card">
      ${photoHtml(c.photo, ctx)}
      <div class="pub-venue"><span class="badge badge-${st}">${esc(ctx.t.infra[st])}</span></div>
      <h3>${esc(pick(c.title, ctx.lang))}</h3>
      <h4>${esc(ctx.t.specs)}</h4>
      ${bulletList(pick(c.specs, ctx.lang))}
      <h4>${esc(ctx.t.uses)}</h4>
      ${bulletList(pick(c.uses, ctx.lang))}
    </article>`);
  }
  if (e) {
    blocks.push(`
    <article class="card">
      <h3>${esc(pick(e.title, ctx.lang))}</h3>
      ${bulletList(pick(e.items, ctx.lang))}
      ${pick(e.governance, ctx.lang) ? `<p class="note-box">${esc(pick(e.governance, ctx.lang))}</p>` : ""}
    </article>`);
  }
  return blocks.join("");
}

export function awardsHtml(awards) {
  return (awards || []).map((a) => `<li><strong>${esc(a.title)}</strong>
          <div class="muted">${esc([a.subject ? `“${a.subject}”` : "", a.venue, a.year].filter(Boolean).join(" · "))}</div></li>`).join("");
}

export function serviceHtml(data, ctx) {
  return (data?.items || []).map((s) =>
    `<li><strong>${esc(pick(s.role, ctx.lang))}</strong>, ${esc(s.venue)}${s.period ? ` <span class="muted">(${esc(s.period)})</span>` : ""}</li>`).join("");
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

export function classifyPub(it) {
  const hay = `${it.title} ${it.venue}`.toLowerCase();
  for (const theme of PUB_THEMES) {
    if (theme.keywords.some((k) => hay.includes(k))) return theme.key;
  }
  return "other";
}

function pubItemHtml(it, ctx) {
  const links = [
    it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noreferrer">link</a>` : "",
    it.doi ? `<a href="${esc(`https://doi.org/${encodeURI(it.doi)}`)}" target="_blank" rel="noreferrer">doi</a>` : "",
  ].filter(Boolean).join(" · ");
  const meta = [it.venue, it.year].filter(Boolean).join(" · ");
  return `<li>
    <div><strong>${esc(it.title || ctx.t.noTitle)}</strong></div>
    ${it.authors ? `<div class="pub-authors">${highlightPI(it.authors, ctx)}</div>` : ""}
    <div class="muted">${esc(meta)}${links ? ` · ${links}` : ""}</div>
  </li>`;
}

export function filterPubs(items, { query = "", year = "" } = {}) {
  const q = query.trim().toLowerCase();
  return (items || []).filter((it) => {
    if (year && (it.year || "") !== year) return false;
    if (!q) return true;
    return `${it.title} ${it.venue} ${it.year} ${it.authors}`.toLowerCase().includes(q);
  });
}

export function pubListHtml(filtered, { view = "year" } = {}, ctx) {
  if (view === "theme") {
    const groups = new Map();
    for (const it of filtered) {
      const k = classifyPub(it);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(it);
    }
    return ["individual", "collective", "societal", "other"].filter((k) => groups.has(k)).map((k) => `
      <div class="pub-group">
        <h3 class="pub-group-title">${esc(k === "other" ? ctx.t.other : ctx.t.themeNames[k])} <span class="muted">(${groups.get(k).length})</span></h3>
        <ol class="publist">${groups.get(k).map((it) => pubItemHtml(it, ctx)).join("")}</ol>
      </div>`).join("");
  }
  return `<ol class="publist">${filtered.map((it) => pubItemHtml(it, ctx)).join("")}</ol>`;
}

export function talksHtml(items, ctx, max = 50) {
  return (items || []).slice(0, max).map((it) => {
    const meta = [it.venue, it.year].filter(Boolean).join(" · ");
    return `<li>
      <div><strong>${esc(it.title || ctx.t.noTitle)}</strong></div>
      <div class="muted">${esc(meta)}${it.authors ? ` · ${esc(it.authors)}` : ""}</div>
    </li>`;
  }).join("");
}

export function yearOptionsHtml(pubs, ctx) {
  const years = Array.from(new Set((pubs || []).map((x) => x.year).filter(Boolean))).sort((a, b) => b.localeCompare(a));
  return `<option value="">${esc(ctx.t.allYears)}</option>` + years.map((y) => `<option value="${esc(y)}">${esc(y)}</option>`).join("");
}

// ---------------------------------------------------------------------------
// Project pages (data/project-pages/*.json)
// ---------------------------------------------------------------------------
function resolveRelated(ref, ctx, { selectedById, rmPubsById, resourcesById }) {
  const [kind, id] = String(ref).split(":");
  if (kind === "selected" && selectedById.has(id)) {
    const p = selectedById.get(id);
    return `<li><a class="link" href="${esc(homeAnchor(ctx, `#pub-${id}`))}">${esc(p.title)}</a>
      <span class="muted">— ${esc([p.venue, p.track].filter(Boolean).join(", "))}</span> ${statusBadge(p, ctx)}</li>`;
  }
  if (kind === "rm" && rmPubsById.has(id)) {
    const p = rmPubsById.get(id);
    const url = p.doi ? `https://doi.org/${p.doi}` : p.url;
    const title = url ? linkHtml(ctx, url, p.title) : esc(p.title);
    return `<li>${title} <span class="muted">— ${esc([p.venue, p.year].filter(Boolean).join(", "))}</span></li>`;
  }
  if (kind === "resource" && resourcesById.has(id)) {
    const r = resourcesById.get(id);
    return `<li>${linkHtml(ctx, r.repo, r.name)} <span class="muted">— ${esc(pick(r.overview, ctx.lang))}</span></li>`;
  }
  return "";
}

function dlHtml(rows) {
  const body = rows.filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("");
  return body ? `<dl class="meta-list">${body}</dl>` : "";
}

/** Main content of a project page. `lookups` = { selectedById, rmPubsById, resourcesById, themeLabels } */
export function projectMainHtml(page, ctx, lookups) {
  const t = ctx.t.project;
  const lang = ctx.lang;
  const paper = lookups.selectedById.get(page.mainPaper) || null;
  const chips = (page.themes || []).map((th) =>
    `<a class="chip chip-${esc(th)}" href="${esc(homeAnchor(ctx, `#theme-${th}`))}">${esc(lookups.themeLabels[th] || th)}</a>`).join("");

  const overview = (pick(page.overview, lang) || []);
  const overviewHtml = (Array.isArray(overview) ? overview : [overview]).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("");

  const evidence = page.evidence?.source
    ? `<p class="evidence">${esc(ctx.t.evidence)}: ${page.evidence.url ? linkHtml(ctx, page.evidence.url, pick(page.evidence.source, lang)) : esc(pick(page.evidence.source, lang))}</p>`
    : "";
  const contributions = page.evidence?.source ? (page.contributions || []).map((c) => pick(c, lang)).filter(Boolean) : [];
  const keyResults = page.evidence?.source ? (page.keyResults || []).map((c) => pick(c, lang)).filter(Boolean) : [];

  // A figure marked `teaser: true` is shown right under the page title; the rest go to the Figures section.
  const teaserFig = (page.figures || []).find((f) => f.teaser);
  // above the fold: load eagerly instead of lazily
  const teaser = teaserFig ? figureHtml(teaserFig, ctx, "project-figure project-teaser").replace('loading="lazy"', 'loading="eager" fetchpriority="high"') : "";
  const figures = (page.figures || []).filter((f) => f !== teaserFig).map((f) => figureHtml(f, ctx, "project-figure")).filter(Boolean).join("");

  const ds = page.dataset || {};
  const dataRows = dlHtml([
    [ctx.t.links.dataset, ds.url ? `${linkHtml(ctx, ds.url, ds.name || ds.url)}` : esc(ds.name || "")],
    [ctx.t.purpose, esc(pick(ds.description, lang))],
    [ctx.t.modalities, esc(pick(ds.modalities, lang))],
    [t.format, esc(pick(ds.format, lang))],
    [ctx.t.size, esc(pick(ds.size, lang))],
    [t.access, esc(pick(ds.access, lang))],
  ]);
  const codeLinks = (page.code || []).map((c) => linkHtml(ctx, c.url, c.label || ctx.t.links.code)).filter(Boolean).join("");

  const lic = page.license || {};
  const licenseRows = dlHtml([
    [t.paperLicense, lic.paper?.url ? linkHtml(ctx, lic.paper.url, pick(lic.paper.name, lang)) : esc(pick(lic.paper?.name, lang))],
    [t.datasetLicense, lic.dataset?.url ? linkHtml(ctx, lic.dataset.url, pick(lic.dataset.name, lang)) : esc(pick(lic.dataset?.name, lang))],
    [t.codeLicense, lic.code?.url ? linkHtml(ctx, lic.code.url, pick(lic.code.name, lang)) : esc(pick(lic.code?.name, lang))],
  ]);

  const bib = page.bibtex || paper?.bibtex || "";
  const related = (page.related || []).map((r) => resolveRelated(r, ctx, lookups)).filter(Boolean).join("");

  const paperBlock = paper ? `
    <section class="project-section" aria-labelledby="pp-paper">
      <h2 id="pp-paper">${esc(t.paper)}</h2>
      <div class="card paper-block">
        <div class="pub-venue"><span class="venue">${esc(paper.venue)}</span>${paper.track ? `<span class="badge">${esc(paper.track)}</span>` : ""}${statusBadge(paper, ctx)}</div>
        <h3 class="pub-title">${esc(paper.title)}</h3>
        <p class="pub-authors">${highlightPI(paper.authors, ctx)}</p>
        ${paper.venueFull ? `<p class="pub-venue-full muted">${esc(paper.venueFull)}</p>` : ""}
        <div class="pub-links">${[
          paper.links?.paper && linkHtml(ctx, paper.links.paper, ctx.t.links.paper),
          paper.links?.doi && linkHtml(ctx, `https://doi.org/${paper.links.doi}`, ctx.t.links.doi),
          paper.links?.code && linkHtml(ctx, paper.links.code, ctx.t.links.code),
          paper.links?.dataset && linkHtml(ctx, paper.links.dataset, ctx.t.links.dataset),
        ].filter(Boolean).join("")}</div>
      </div>
    </section>` : "";

  const section = (id, title, body) => (body ? `
    <section class="project-section" aria-labelledby="pp-${id}">
      <h2 id="pp-${id}">${esc(title)}</h2>
      ${body}
    </section>` : "");

  return `
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a class="link" href="${esc(pageUrl(ctx, "home"))}">${esc(t.home)}</a> ›
      <a class="link" href="${esc(pageUrl(ctx, "home"))}#research">${esc(t.research)}</a> ›
      <span aria-current="page">${esc(pick(page.shortTitle, lang) || pick(page.title, lang))}</span>
    </nav>
    <header class="page-hero project-hero">
      <div class="eyebrow">${esc(t.eyebrow)}</div>
      <h1>${esc(pick(page.title, lang))}</h1>
      ${pick(page.tagline, lang) ? `<p class="subtitle">${esc(pick(page.tagline, lang))}</p>` : ""}
      ${chips ? `<div class="chips">${chips}</div>` : ""}
    </header>
    ${teaser}
    ${paperBlock}
    ${section("overview", t.overview, overviewHtml)}
    ${section("figures", t.figures, figures ? `<div class="figure-grid">${figures}</div>` : "")}
    ${section("results", t.results, (contributions.length || keyResults.length) ? `
      <div class="grid-2">
        ${contributions.length ? `<div class="card"><h3>${esc(ctx.t.contributions)}</h3>${bulletList(contributions)}</div>` : ""}
        ${keyResults.length ? `<div class="card"><h3>${esc(ctx.t.keyResults)}</h3>${bulletList(keyResults)}</div>` : ""}
      </div>${evidence}` : "")}
    ${section("data", t.data, (dataRows || codeLinks) ? `<div class="card">${dataRows}${codeLinks ? `<div class="pub-links">${codeLinks}</div>` : ""}</div>` : "")}
    ${section("license", t.license, licenseRows ? `<div class="card">${licenseRows}</div>` : "")}
    ${section("cite", t.cite, bib ? bibtexHtml(bib, `project-${page.slug}`, ctx, { open: true }) : "")}
    ${section("related", t.related, related ? `<ul class="related-list">${related}</ul>` : "")}
    <p class="project-contact muted">${esc(t.contact)} <a class="link" href="${esc(pageUrl(ctx, "home"))}#contact">${esc(t.contactLink)}</a></p>`;
}
