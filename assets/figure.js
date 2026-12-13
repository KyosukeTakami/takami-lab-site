// Multiscale research framework figure (inline SVG, theme-aware via CSS variables).
// One source for both languages; colors come from styles.css (.ms-* classes).

const T = {
  en: {
    title: "Multiscale framework of human–AI learning systems",
    desc: "Three stacked scales — societal, collective, and individual — connected by bottom-up emergence and top-down constraints, supported by cross-cutting research foundations.",
    up: "Bottom-up: emergence",
    down: "Top-down: constraints",
    crosscut: "Cross-cutting foundations",
    human: "Human",
    agent: "AI agent",
  },
  ja: {
    title: "人間とAIが共存する学習システムのマルチスケール研究枠組み",
    desc: "社会・集団・個人の3つのスケールが、ボトムアップの創発とトップダウンの制約によって双方向に結びつき、横断的な研究基盤に支えられていることを示す図。",
    up: "ボトムアップ：創発",
    down: "トップダウン：制約",
    crosscut: "横断的研究基盤",
    human: "人間",
    agent: "AIエージェント",
  },
};

const SCALES = [
  {
    key: "societal", y: 16, tag: "SOCIETAL SCALE",
    en: "Schools · Institutions · Society", ja: "学校・制度・社会",
  },
  {
    key: "collective", y: 168, tag: "COLLECTIVE SCALE",
    en: "Classrooms · Social Networks · Agents", ja: "教室・社会ネットワーク・エージェント",
  },
  {
    key: "individual", y: 320, tag: "INDIVIDUAL SCALE",
    en: "Cognition · Personality · Learning", ja: "認知・個性・学習",
  },
];

const BAND_H = 104;
const BAND_X = 16;
const BAND_W = 560;

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function motifSocietal(y) {
  // hierarchical structure: society → institutions → schools
  const cx = 488, top = y + 18;
  const mids = [440, 488, 536];
  const leaves = [416, 448, 472, 504, 528, 560];
  let s = "";
  for (const x of mids) s += `<line class="ms-edge" x1="${cx}" y1="${top}" x2="${x}" y2="${top + 32}"/>`;
  leaves.forEach((x, i) => {
    const parent = mids[Math.min(2, Math.floor(i / 2))];
    s += `<line class="ms-edge" x1="${parent}" y1="${top + 32}" x2="${x}" y2="${top + 64}"/>`;
  });
  s += `<rect class="ms-node-strong" x="${cx - 9}" y="${top - 9}" width="18" height="18" rx="3"/>`;
  for (const x of mids) s += `<rect class="ms-node" x="${x - 7}" y="${top + 25}" width="14" height="14" rx="2"/>`;
  for (const x of leaves) s += `<rect class="ms-node" x="${x - 5}" y="${top + 59}" width="10" height="10" rx="2"/>`;
  return s;
}

function motifCollective(y) {
  // small social network of humans (circles) and AI agents (squares)
  const n = [
    [420, y + 30, "h"], [462, y + 22, "h"], [506, y + 40, "a"], [552, y + 26, "h"],
    [438, y + 74, "h"], [486, y + 80, "h"], [532, y + 76, "a"], [566, y + 66, "h"],
  ];
  const e = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [4, 5], [5, 6], [2, 6], [6, 7], [3, 7], [2, 5]];
  let s = "";
  for (const [a, b] of e) s += `<line class="ms-edge" x1="${n[a][0]}" y1="${n[a][1]}" x2="${n[b][0]}" y2="${n[b][1]}"/>`;
  for (const [x, yy, k] of n) {
    s += k === "a"
      ? `<rect class="ms-node-accent" x="${x - 7}" y="${yy - 7}" width="14" height="14" rx="2"/>`
      : `<circle class="ms-node" cx="${x}" cy="${yy}" r="7"/>`;
  }
  return s;
}

function motifIndividual(y) {
  // a learner with nested latent states (cognition, personality, learning)
  const cx = 488, cy = y + BAND_H / 2;
  return `
    <circle class="ms-ring" cx="${cx}" cy="${cy}" r="40"/>
    <circle class="ms-ring" cx="${cx}" cy="${cy}" r="26"/>
    <circle class="ms-node-strong" cx="${cx}" cy="${cy}" r="11"/>`;
}

const MOTIF = { societal: motifSocietal, collective: motifCollective, individual: motifIndividual };

function arrows(gapTop, t) {
  // gapTop: y where the gap between two bands starts (gap height 48)
  const y1 = gapTop + 6, y2 = gapTop + 42, mid = gapTop + 28;
  return `
    <line class="ms-arrow-up" x1="270" y1="${y2}" x2="270" y2="${y1 + 4}" marker-end="url(#ms-head-up)"/>
    <line class="ms-arrow-down" x1="310" y1="${y1}" x2="310" y2="${y2 - 4}" marker-end="url(#ms-head-down)"/>
    <text class="ms-arrow-label" x="258" y="${mid}" text-anchor="end">${esc(t.up)}</text>
    <text class="ms-arrow-label" x="322" y="${mid}">${esc(t.down)}</text>`;
}

export function renderMultiscaleFigure(container, lang = "en") {
  if (!container) return;
  container.innerHTML = multiscaleFigureHtml(lang);
}

// Pure function (no DOM): also used by scripts/build_static.mjs for pre-rendering.
export function multiscaleFigureHtml(lang = "en") {
  const t = T[lang] || T.en;

  const bands = SCALES.map((sc) => {
    const sub = lang === "ja" ? `<text class="ms-sub" x="40" y="${sc.y + 84}">${esc(sc.ja)}</text>` : "";
    return `
      <g class="ms-band ms-${sc.key}">
        <rect class="ms-band-bg" x="${BAND_X}" y="${sc.y}" width="${BAND_W}" height="${BAND_H}" rx="10"/>
        <rect class="ms-band-mark" x="${BAND_X}" y="${sc.y}" width="5" height="${BAND_H}" rx="2"/>
        <text class="ms-tag" x="40" y="${sc.y + 32}">${sc.tag}</text>
        <text class="ms-title" x="40" y="${sc.y + 60}">${esc(sc.en)}</text>
        ${sub}
        ${MOTIF[sc.key](sc.y)}
      </g>`;
  }).join("");

  const svg = `
  <svg class="ms-figure" viewBox="0 0 640 440" role="img" aria-labelledby="msTitle msDesc" xmlns="http://www.w3.org/2000/svg">
    <title id="msTitle">${esc(t.title)}</title>
    <desc id="msDesc">${esc(t.desc)}</desc>
    <defs>
      <marker id="ms-head-up" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path class="ms-head-up" d="M0,0 L10,5 L0,10 z"/>
      </marker>
      <marker id="ms-head-down" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path class="ms-head-down" d="M0,0 L10,5 L0,10 z"/>
      </marker>
    </defs>
    ${bands}
    ${arrows(SCALES[0].y + BAND_H, t)}
    ${arrows(SCALES[1].y + BAND_H, t)}
    <g class="ms-crosscut">
      <rect class="ms-pillar" x="592" y="16" width="32" height="408" rx="8"/>
      ${lang === "ja"
        // Japanese: true vertical writing so the characters stay upright
        ? `<text class="ms-pillar-label ms-vertical" x="608" y="220" writing-mode="tb" text-anchor="middle">${esc(t.crosscut)}</text>`
        : `<text class="ms-pillar-label" transform="translate(613 220) rotate(-90)" text-anchor="middle">${esc(t.crosscut)}</text>`}
    </g>
  </svg>
  <p class="ms-legend-text muted">
    <span class="ms-key"><svg width="12" height="12" aria-hidden="true"><circle class="ms-node" cx="6" cy="6" r="5"/></svg> ${esc(t.human)}</span>
    <span class="ms-key"><svg width="12" height="12" aria-hidden="true"><rect class="ms-node-accent" x="1" y="1" width="10" height="10" rx="2"/></svg> ${esc(t.agent)}</span>
  </p>`;

  return svg;
}

// ---------------------------------------------------------------------------
// Hero concept figure: nested scales (individual ⊂ collective ⊂ societal) with
// people and AI coexisting at every scale. Each circle links to its research
// theme card (#theme-<scale>). Pure function, pre-rendered by build_static.mjs.
// ---------------------------------------------------------------------------
const CF = {
  en: {
    title: "Research overview: three nested scales where people and AI coexist",
    desc: "Three nested circles. Inner: the individual scale (cognition, learning), where a learner and an AI are compared. Middle: the collective scale (classrooms, peer networks), where people and AI agents are connected. Outer: the societal scale (schools, institutions, society).",
    caption: ["We explore human learning and AI across three scales: individuals, groups, and society."],
    human: "Person",
    agent: "AI",
    hint: "Select a circle to see each research theme",
    go: "Research theme: ",
    scales: {
      societal: ["Societal", "Schools · Institutions · Society"],
      collective: ["Collective", "Classrooms · Peer networks"],
      individual: ["Individual", "Cognition · Learning"],
    },
  },
  ja: {
    title: "研究の全体像：人とAIが共存する、個人・集団・社会の3つのスケール",
    desc: "3つの入れ子の円。内側は個人のスケール（認知・個性・学習）で、学習者とAIを比べて確かめる様子。中間は集団のスケール（教室・仲間・AIエージェント）で、人とAIエージェントがつながる様子。外側は社会のスケール（学校・制度・社会）。",
    caption: ["個人・集団・社会の", "3つのスケールで、", "人の学びと", "AIの関わりを", "探究しています。"],
    human: "人",
    agent: "AI",
    hint: "円を選ぶと各研究テーマへ移動します",
    go: "研究テーマ：",
    scales: {
      societal: ["社会規模の学習システム", "学校・制度・社会"],
      collective: ["集団の知能", "教室・仲間・AIエージェント"],
      individual: ["個人の知能", "認知・個性・学習"],
    },
  },
};

const CX = 220;
const CF_SCALES = [
  { key: "societal", r: 206, labelY: [46, 64] },
  { key: "collective", r: 146, labelY: [104, 122] },
  { key: "individual", r: 84, labelY: [178, 196] },
];

const f1 = (n) => Math.round(n * 10) / 10;
const polar = (r, deg) => [f1(CX + r * Math.cos((deg * Math.PI) / 180)), f1(CX + r * Math.sin((deg * Math.PI) / 180))];

function person(x, y, s = 1) {
  return `<g class="cf-person"><circle cx="${f1(x)}" cy="${f1(y - 7 * s)}" r="${f1(4.6 * s)}"/>` +
    `<path d="M${f1(x - 8 * s)},${f1(y + 9 * s)} C${f1(x - 8 * s)},${f1(y - 1 * s)} ${f1(x + 8 * s)},${f1(y - 1 * s)} ${f1(x + 8 * s)},${f1(y + 9 * s)} Z"/></g>`;
}

function aiAgent(x, y, s = 1) {
  return `<g class="cf-ai">` +
    `<line x1="${f1(x)}" y1="${f1(y - 8 * s)}" x2="${f1(x)}" y2="${f1(y - 12 * s)}" stroke-width="${f1(1.4 * s)}"/>` +
    `<circle cx="${f1(x)}" cy="${f1(y - 12.5 * s)}" r="${f1(1.6 * s)}"/>` +
    `<rect x="${f1(x - 8 * s)}" y="${f1(y - 8 * s)}" width="${f1(16 * s)}" height="${f1(16 * s)}" rx="${f1(4 * s)}"/>` +
    `<circle class="cf-ai-eye" cx="${f1(x - 3.5 * s)}" cy="${f1(y - 1 * s)}" r="${f1(1.7 * s)}"/>` +
    `<circle class="cf-ai-eye" cx="${f1(x + 3.5 * s)}" cy="${f1(y - 1 * s)}" r="${f1(1.7 * s)}"/></g>`;
}

function school(x, y, s = 1) {
  return `<g class="cf-school">` +
    `<polygon points="${f1(x - 12 * s)},${f1(y - 4 * s)} ${f1(x)},${f1(y - 13 * s)} ${f1(x + 12 * s)},${f1(y - 4 * s)}"/>` +
    `<rect x="${f1(x - 10 * s)}" y="${f1(y - 4 * s)}" width="${f1(20 * s)}" height="${f1(14 * s)}"/>` +
    `<rect class="cf-school-door" x="${f1(x - 2.5 * s)}" y="${f1(y + 3 * s)}" width="${f1(5 * s)}" height="${f1(7 * s)}"/></g>`;
}

const CF_MOTIF = {
  societal() {
    // schools around the outer ring, linked into one system, with AI in between
    const r = 176;
    const [ax, ay] = polar(r, 210);
    const [bx, by] = polar(r, 330);
    let s = `<path class="cf-link" d="M${ax},${ay} A${r},${r} 0 1 0 ${bx},${by}"/>`;
    for (const deg of [210, 170, 130, 90, 50, 10, 330]) s += school(...polar(r, deg));
    for (const deg of [150, 30]) s += aiAgent(...polar(r, deg), 0.7);
    return s;
  },
  collective() {
    // a classroom network of people and AI agents
    const r = 114;
    const nodes = [210, 180, 150, 120, 90, 60, 30, 0, 330].map((deg) => ({ deg, p: polar(r, deg), ai: deg === 150 || deg === 30 }));
    const at = (deg) => nodes.find((n) => n.deg === deg).p;
    const edges = [];
    for (let i = 0; i < nodes.length - 1; i++) edges.push([nodes[i].deg, nodes[i + 1].deg]);
    edges.push([150, 90], [90, 30]);
    let s = edges.map(([a, b]) => {
      const [x1, y1] = at(a), [x2, y2] = at(b);
      return `<line class="ms-edge" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    }).join("");
    for (const n of nodes) s += n.ai ? aiAgent(n.p[0], n.p[1], 0.85) : person(n.p[0], n.p[1], 0.8);
    return s;
  },
  individual() {
    // a learner and an AI, compared with each other
    const y = 250;
    return `<line class="cf-compare" x1="207" y1="${y - 2}" x2="233" y2="${y - 2}" marker-start="url(#cf-head)" marker-end="url(#cf-head)"/>` +
      person(190, y, 1.3) + aiAgent(250, y, 1.3);
  },
};

export function conceptFigureHtml(lang = "en") {
  const t = CF[lang] || CF.en;
  const scales = CF_SCALES.map((sc) => {
    const [label, sub] = t.scales[sc.key];
    return `
    <a class="cf-scale cf-${sc.key}" href="#theme-${sc.key}" aria-label="${esc(t.go + label)}">
      <circle class="cf-disk" cx="${CX}" cy="${CX}" r="${sc.r}"/>
      ${CF_MOTIF[sc.key]()}
      <text class="cf-label" x="${CX}" y="${sc.labelY[0]}" text-anchor="middle">${esc(label)}</text>
      <text class="cf-sub" x="${CX}" y="${sc.labelY[1]}" text-anchor="middle">${esc(sub)}</text>
    </a>`;
  }).join("");

  return `
  <svg class="cf-figure" viewBox="0 0 440 440" role="group" aria-labelledby="cfTitle cfDesc" xmlns="http://www.w3.org/2000/svg">
    <title id="cfTitle">${esc(t.title)}</title>
    <desc id="cfDesc">${esc(t.desc)}</desc>
    <defs>
      <marker id="cf-head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path class="cf-head" d="M0,0 L10,5 L0,10 z"/>
      </marker>
    </defs>${scales}
  </svg>
  <figcaption class="cf-caption">
    <span class="cf-caption-text">${t.caption.map(esc).join("<wbr>")}</span>
    <span class="cf-legend">
      <span class="cf-key"><svg width="16" height="18" viewBox="0 0 18 20" aria-hidden="true">${person(9, 11, 0.8)}</svg>${esc(t.human)}</span>
      <span class="cf-key"><svg width="16" height="18" viewBox="0 0 18 20" aria-hidden="true">${aiAgent(9, 12, 0.75)}</svg>${esc(t.agent)}</span>
      <span class="cf-hint">${esc(t.hint)}</span>
    </span>
  </figcaption>`;
}
