# SEO + GEO report (branch `seo-geo`, nothing deployed)

## Done
- Phase 1: homepage prerendered to static HTML and hydrated (0 -> 5,270 visible words).
- Phase 2: robots.txt (allow all), sitemap.xml generated at build (6 URLs, lastmod = build date).
- Phase 3: five project pages under /projects/<id>/ with own title, description, canonical, OG/Twitter, TechArticle JSON-LD; permalinks on cards; 404.html.
- Phase 4 (applied, no new facts): homepage meta description cut from 249 to 149 chars with key facts first; hero avatar width/height added. Photos already had alt text, lazy loading and aspect-ratio.
- Phase 5 (partial): Person JSON-LD got an `@id` so Article blocks can reference it.
- Phase 6: JS bundle 277.53 kB -> 280.13 kB raw (84.27 -> 84.78 kB gzip). No code-splitting suggested: the gain would be small.

## Left for Yash (not changed, needs a decision or a fact)
1. Title wording: `<title>`/OG still use the existing em dash. jobTitle in JSON-LD is "FPGA/RTL Engineer" while title says "RTL / FPGA / ASIC Design Engineer". Pick one.
2. JSON-LD publishes your phone number and Gmail address. Confirm both should stay public.
3. AI training crawlers (GPTBot, ClaudeBot, Google-Extended): currently allowed. Say if you want any blocked.
4. Dates: datePublished/dateModified omitted from project Article JSON-LD. Give dates to add them.
5. TODO(yash) numbers for GEO (not invented): LUT/FF/BRAM usage and Fmax for the SD controller and imaging pipeline; throughput/frame rate; any test coverage figure. Only add if you can supply them.
6. Primary-source links (SD Physical Layer spec, sensor and FPGA datasheets, exFAT, UVC): not added, each needs a verified working URL.
7. Optional "Updated: <month year>" line in Recruiter Notes: needs your confirmed date.
8. Rewriting slogan headings / full entity names: skipped. Existing eyebrows ("04 - Skills", "05 - Education & Recognition") already describe the sections.

## Not verified
- No Playwright screenshots, JS-disabled run, or Lighthouse scores (install was blocked; checked in real Chrome instead: no console errors on all 6 pages, deep links, permalinks).
- 404.html can only be confirmed after deploy (vite preview serves the homepage for unknown paths).

## Manual steps for Yash (plan Section 11)
Search Console (HTML-file verification, submit sitemap, check generative-AI option), Bing Webmaster Tools, Rich Results Test + validator.schema.org on each page, consistent name/title/URL on LinkedIn and GitHub, link each repo README to its /projects/<id>/ page.

## Deploy (only on explicit "deploy")
See SEO_GEO_PLAN.md Section 10. Push is currently disabled in this clone. Rollback tag: backup/pre-seo-gh-pages.
