import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dist = path.resolve("dist");
const ssrEntry = pathToFileURL(path.resolve("dist-ssr/entry-server.js")).href;
const { render, STYLES, PAGE_META, SITE } = await import(ssrEntry);

const file = path.join(dist, "index.html");
const template = await fs.readFile(file, "utf8"); // read once: project pages derive from the pristine template

if (!template.includes('<div id="root"></div>')) throw new Error("root placeholder not found");
if (!template.includes("</head>")) throw new Error("</head> not found");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Replace a single <meta>/<link> tag's attribute value. Throws if the tag is missing,
// so a template change can never silently skip a page-specific tag.
function setTag(html, tagPattern, attr, value) {
  const re = new RegExp(`(<(?:meta|link) ${tagPattern}[^>]*?${attr}=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`tag not found: ${tagPattern}`);
  return html.replace(re, (_, a, b) => a + esc(value) + b);
}

function buildPage(page) {
  const appHtml = render(page);
  let out = template.replace("</head>", () => `<style id="yro-styles">${STYLES}</style>\n</head>`);

  if (page !== "home") {
    const m = PAGE_META[page];
    if (!m) throw new Error(`no PAGE_META for ${page}`);
    const url = `${SITE}/projects/${page}/`;
    const title = `${m.name} | Yash Raj Ojha`; // kept short so Google does not truncate (about 60 chars)
    out = out.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
    out = setTag(out, 'name="description"', "content", m.description);
    out = setTag(out, 'rel="canonical"', "href", url);
    out = setTag(out, 'property="og:type"', "content", "article");
    out = setTag(out, 'property="og:url"', "content", url);
    out = setTag(out, 'property="og:title"', "content", title);
    out = setTag(out, 'property="og:description"', "content", m.description);
    out = setTag(out, 'property="og:image:alt"', "content", title);
    out = setTag(out, 'name="twitter:title"', "content", title);
    out = setTag(out, 'name="twitter:description"', "content", m.description);

    // Article JSON-LD, author references the Person block in the template by @id.
    // datePublished / dateModified are intentionally omitted (no confirmed dates).
    const ld = {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: m.name,
      description: m.description,
      url,
      mainEntityOfPage: url,
      author: { "@id": `${SITE}/#person` },
      about: m.about,
      image: `${SITE}/og-image-v2.png`,
    };
    out = out.replace("</head>", () => `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n<script>window.__PAGE__=${JSON.stringify(page)}</script>\n</head>`);
  }

  return out.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);
}

// homepage
const homeHtml = buildPage("home");
await fs.writeFile(file, homeHtml);
console.log(`prerendered /: ${homeHtml.length} bytes`);

// project pages -> dist/projects/<id>/index.html
const ids = Object.keys(PAGE_META);
for (const id of ids) {
  const dir = path.join(dist, "projects", id);
  await fs.mkdir(dir, { recursive: true });
  const html = buildPage(id);
  await fs.writeFile(path.join(dir, "index.html"), html);
  console.log(`prerendered /projects/${id}/: ${html.length} bytes`);
}

// sitemap.xml: absolute URLs with trailing slash (matches the canonical), lastmod = build date
const pages = ["/", ...ids.map((id) => `/projects/${id}/`)];
const lastmod = new Date().toISOString().slice(0, 10);
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  pages.map((p) => `  <url>\n    <loc>${SITE}${p}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>\n`).join("") +
  `</urlset>\n`;
await fs.writeFile(path.join(dist, "sitemap.xml"), sitemap);
console.log(`sitemap.xml: ${pages.length} url(s), lastmod ${lastmod}`);
