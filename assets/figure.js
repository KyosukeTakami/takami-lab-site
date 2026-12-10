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
      <text class="ms-pillar-label" transform="translate(613 220) rotate(-90)" text-anchor="middle">${esc(t.crosscut)}</text>
    </g>
  </svg>
  <p class="ms-legend-text muted">
    <span class="ms-key"><svg width="12" height="12" aria-hidden="true"><circle class="ms-node" cx="6" cy="6" r="5"/></svg> ${esc(t.human)}</span>
    <span class="ms-key"><svg width="12" height="12" aria-hidden="true"><rect class="ms-node-accent" x="1" y="1" width="10" height="10" rx="2"/></svg> ${esc(t.agent)}</span>
  </p>`;

  return svg;
}
