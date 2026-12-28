import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppShell } from './App';

/**
 * Renders the homepage, as a logged-out visitor first sees it, to an HTML
 * string. Runs in Node at build time only (client/scripts/prerender.mjs);
 * the browser's entry point is main.tsx.
 */
export function renderHomePage(): string {
  return renderToString(
    <StrictMode>
      <StaticRouter location="/">
        <AppShell />
      </StaticRouter>
    </StrictMode>,
  );
}
