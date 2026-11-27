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
