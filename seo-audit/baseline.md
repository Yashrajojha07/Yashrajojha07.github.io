# Baseline (before any SEO/GEO change)

Recorded 2026-11-27 from an unmodified build of `main` (commit 8bf9a1b).

## dist/index.html body

```html
<body>
    <div id="root"></div>
    <script type="module" ...></script>
</body>
```

- Visible body text word count: **0**. This is the core problem: AI crawlers that do not run JavaScript see no content.

## Existing `<head>` (kept)

| Item | Value |
|---|---|
| title | "Yash Raj Ojha - RTL / FPGA / ASIC Design Engineer" (49 chars, uses an em dash) |
| meta description | 249 chars (too long, Google truncates at about 160) |
| canonical | https://yashrajojha07.github.io/ |
| Open Graph | type, url, title, description, image (1200x630), image alt |
| Twitter | summary_large_image, title, description, image |
| JSON-LD | one `Person` block (no `@id`), jobTitle "FPGA/RTL Engineer" |

## Missing

- `public/robots.txt`
- `public/sitemap.xml`
- `public/404.html`

## Bundle (before)

- `dist/assets/index-*.js`: 277.53 kB raw, 84.27 kB gzip
- No separate CSS file (all CSS is injected from the `STYLES` string at runtime)

## Public assets

- og-image.png 460 KB, photos: best-volunteer-award-2023.jpg 376 KB, convocation-2025.jpg 179 KB, keynote-2025.jpg 279 KB, portrait-v2.jpg 141 KB
- resume/Yash_Raj_IIIT_Delhi.pdf 124 KB
