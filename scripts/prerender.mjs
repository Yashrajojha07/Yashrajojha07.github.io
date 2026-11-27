import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dist = path.resolve("dist");
const ssrEntry = pathToFileURL(path.resolve("dist-ssr/entry-server.js")).href;
const { render, STYLES } = await import(ssrEntry);

const file = path.join(dist, "index.html");
const template = await fs.readFile(file, "utf8");
const appHtml = render();

if (!template.includes('<div id="root"></div>')) throw new Error("root placeholder not found");
if (!template.includes("</head>")) throw new Error("</head> not found");

// Use replacer FUNCTIONS so "$" sequences in content are not treated as patterns.
let out = template.replace("</head>", () => `<style id="yro-styles">${STYLES}</style>\n</head>`);
out = out.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);

await fs.writeFile(file, out);
console.log(`prerendered index.html: ${appHtml.length} chars of app HTML`);

// sitemap.xml: absolute URLs with trailing slash (matches the canonical), lastmod = build date
const SITE = "https://yashrajojha07.github.io";
const pages = ["/"];
const lastmod = new Date().toISOString().slice(0, 10);
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  pages.map((p) => `  <url>\n    <loc>${SITE}${p}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>\n`).join("") +
  `</urlset>\n`;
await fs.writeFile(path.join(dist, "sitemap.xml"), sitemap);
console.log(`sitemap.xml: ${pages.length} url(s), lastmod ${lastmod}`);
