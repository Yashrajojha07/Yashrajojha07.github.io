import React from "react";
import { renderToString } from "react-dom/server";
import App, { STYLES } from "./App.jsx";
import { PAGE_META, SITE } from "./page-meta.js";

/* page: "home" or a project id (a key of PAGE_META) */
export function render(page = "home") {
  return renderToString(<React.StrictMode><App page={page} /></React.StrictMode>);
}
export { STYLES, PAGE_META, SITE };
