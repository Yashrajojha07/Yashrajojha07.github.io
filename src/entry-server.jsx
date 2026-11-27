import React from "react";
import { renderToString } from "react-dom/server";
import App, { STYLES } from "./App.jsx";

export function render() {
  return renderToString(<React.StrictMode><App /></React.StrictMode>);
}
export { STYLES };
