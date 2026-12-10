# Takami Lab — Human–AI Learning Systems

Static lab website (GitHub Pages, vanilla JS, no build step) for Takami Lab, Osaka Kyoiku University.
Publications, talks, projects, and awards are auto-synced from researchmap; lab-specific content is
maintained in small JSON files.

## Pages

| File | Content |
| --- | --- |
| `index.html` / `ja.html` | Home (EN / JA): hero, vision, news, themes, multiscale figure, selected publications, projects, resources, people, service & awards, infrastructure, join, collaborate, contact |
| `publications.html` / `publications-ja.html` | All publications (search, year filter, theme grouping, JSON export), talks, awards — from researchmap |
| `join.html` | Detailed Japanese guide for prospective students / collaborators |
| `projects/<slug>.html` / `projects/<slug>-ja.html` | Project pages (generated from `data/project-pages/<slug>.json` + `templates/project-page.html`) |

## Editing content (no code changes needed)

Manually maintained content lives in `data/*.json`. Text fields are bilingual: `{ "en": "...", "ja": "..." }`.
These files are **never** touched by the researchmap sync.

| File | What it controls |
| --- | --- |
| `data/news.json` | News items (`date`: `YYYY-MM`). Sorted automatically; latest `ui.newsOnHome` shown, rest collapsible |
| `data/selected-publications.json` | Selected publications: order, status (`published` / `accepted` / `preprint`), track, links, themes, `keyFinding` / `contribution` (+ required `evidence`), `figure`, `bibtex`, `projectPage` |
| `data/project-pages/*.json` | Project pages (copy `_template.json`; `status: "published"` to generate) |
| `data/research-themes.json` | The three research themes, topics, representative work |
| `data/featured-projects.json` | Featured projects; `role`: `pi` (研究代表者) / `co` (研究分担者); related papers resolved from researchmap via `rmId` |
| `data/resources.json` | Open research resources (only `status: "public"` is shown) |
| `data/people.json` | PI profile and members (empty categories are hidden) |
| `data/infrastructure.json` | Computing / educational infrastructure (`status`: `planned` / `operational`) |
| `data/academic-service.json` | PC / reviewer roles (awards come from researchmap) |
| `site.config.json` | Lab names, links (Scholar / ORCID / researchmap / GitHub), researchmap settings |

After editing, run the build (it validates the data and refreshes the pre-rendered HTML):

```bash
node scripts/build_static.mjs     # validate + pre-render + project pages + sitemap.xml
node scripts/check_site.mjs       # internal links / anchors / files (add --external to check outbound links)
```

If you forget, the GitHub Actions workflow rebuilds and commits the generated HTML after your push.
To bust browser caches after CSS/JS changes, change `meta.assetVersion` in `site.config.json` and run the build.

### Accuracy rules enforced by the build

- `keyFinding` / `contribution` (selected publications) and `contributions` / `keyResults` (project pages) are shown only
  when `evidence.source` says where the statement is verified (e.g., the paper abstract).
- Figures are optional and hidden when absent. Use only real figures from the paper, stored in `assets/figures/`
  (check the publisher's reuse terms); the build fails if the file is missing or has no alt text.
- Preprints must have `peerReviewed: false`; accepted-but-unpublished papers use `status: "accepted"`.
- AI server status (`data/infrastructure.json` → `computing.status`) stays `planned` until delivery, installation and
  verification; then set it to `operational`.

### No-JavaScript fallback

Important content (selected publications, PI profile, news, research themes, projects, resources, full publication list)
is pre-rendered into the HTML between `<!-- static:NAME -->` markers, so it is readable without JavaScript and when
researchmap or JSON requests fail. `assets/render.js` is shared by the browser and the build, so both outputs match.

## researchmap sync

```bash
node scripts/fetch_researchmap.mjs
```

Writes only `data/researchmap/`. If a type fails (or returns 0 items while a cache exists), the previous
cache is kept; per-type results are recorded in `data/researchmap/meta.json`.
`.github/workflows/update-researchmap.yml` runs daily (03:00 JST), on *Run workflow*, and on pushes of manual content:
fetch → build → link check → commit if content changed → request a GitHub Pages build.
Scheduled workflows are disabled by GitHub after 60 days without repository activity; the workflow re-enables itself,
but if it ever shows as disabled in the Actions tab, enable it there.
In the browser, the site renders from the cache first and then tries a best-effort live fetch.

## Local preview

```bash
python3 -m http.server 8000   # open http://localhost:8000
```

## SEO

`sitemap.xml`, hreflang links, Open Graph, JSON-LD (ResearchOrganization, ProfilePage/Person, ScholarlyArticle for selected publications).
For a GitHub Pages project site, submit `sitemap.xml` in Google Search Console (`robots.txt` only applies at a domain root).
