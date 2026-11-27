import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.jsx'

const el = document.getElementById('root')
/* the prerender step sets window.__PAGE__ on project pages ("home" otherwise) */
const page = window.__PAGE__ || 'home'
const app = (
  <React.StrictMode>
    <App page={page} />
  </React.StrictMode>
)

/* production HTML is prerendered, so hydrate it; the dev server root is empty */
if (el.hasChildNodes()) hydrateRoot(el, app)
else createRoot(el).render(app)
