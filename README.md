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

## Editing content (no code changes needed)

Manually maintained content lives in `data/*.json`. Text fields are bilingual: `{ "en": "...", "ja": "..." }`.
These files are **never** touched by the researchmap sync.

| File | What it controls |
| --- | --- |
| `data/news.json` | News items (`date`: `YYYY-MM`). Sorted automatically; latest `ui.newsOnHome` shown, rest collapsible |
| `data/selected-publications.json` | Selected publications: order, status (`published` / `accepted` / `preprint`), track, links, themes, optional figure |
| `data/research-themes.json` | The three research themes, topics, representative work |
| `data/featured-projects.json` | Featured projects; `role`: `pi` (研究代表者) / `co` (研究分担者); related papers resolved from researchmap via `rmId` |
| `data/resources.json` | Open research resources (only `status: "public"` is shown) |
| `data/people.json` | PI profile and members (empty categories are hidden) |
| `data/infrastructure.json` | Computing / educational infrastructure (`status`: `planned` / `operational`) |
| `data/academic-service.json` | PC / reviewer roles (awards come from researchmap) |
| `site.config.json` | Lab names, links (Scholar / ORCID / researchmap / GitHub), researchmap settings |

After editing CSS/JS, bump the `?v=` query string in the HTML files to bust caches.

## researchmap sync

```bash
node scripts/fetch_researchmap.mjs
```

Writes only `data/researchmap/`. If a type fails (or returns 0 items while a cache exists), the previous
cache is kept; per-type results are recorded in `data/researchmap/meta.json`.
`.github/workflows/update-researchmap.yml` runs it daily (and via *Run workflow*), committing changes.
In the browser, the site renders from the cache first and then tries a best-effort live fetch.

## Local preview

```bash
python3 -m http.server 8000   # open http://localhost:8000
```

## SEO

`sitemap.xml`, hreflang links, Open Graph, JSON-LD (ResearchOrganization, ProfilePage/Person, ScholarlyArticle for selected publications).
For a GitHub Pages project site, submit `sitemap.xml` in Google Search Console (`robots.txt` only applies at a domain root).
