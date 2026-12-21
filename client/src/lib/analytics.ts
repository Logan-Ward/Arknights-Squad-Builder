import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Page-view counting with GoatCounter (cookieless, so no consent banner).
 * Production builds only, so local development never shows up in the stats.
 *
 * Usage: call `usePageViews()` once, from a component inside the router.
 *
 * Both origins below are also allowlisted in the server's CSP
 * (server/src/middleware/security.ts); change them together.
 */
const SCRIPT_URL = 'https://gc.zgo.at/count.v5.js';
// count.js runs with this origin's access, including the login token in
// localStorage. The versioned file never changes, so the browser refuses it
// if its contents ever differ from this hash. To upgrade, take the new file
// name and hash from https://www.goatcounter.com/code/countjs-versions.
const SCRIPT_INTEGRITY = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';
const COUNT_URL = 'https://wardlogan.goatcounter.com/count';

declare global {
  interface Window {
    goatcounter?: { count?: (vars: { path: string }) => void };
  }
}

let scriptRequested = false;

/**
 * Counts one view per route change. count.js only counts the initial page
 * load on its own, and client-side navigation never reloads the page, so
 * automatic counting is turned off and every pathname change is sent here.
 * Only the pathname is sent: shared challenge links carry the whole
 * challenge in the query string, which stays out of the analytics.
 */
export function usePageViews(): void {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!import.meta.env.PROD) return;
    if (window.goatcounter?.count) {
      window.goatcounter.count({ path: pathname });
    } else {
      loadScript();
    }
  }, [pathname]);
}

/**
 * Adds count.js once. Its onload counts whatever page is current by then,
 * which covers the first view and any route change made while it loaded.
 */
function loadScript(): void {
  if (scriptRequested) return;
  scriptRequested = true;

  const script = document.createElement('script');
  script.async = true;
  script.src = SCRIPT_URL;
  script.integrity = SCRIPT_INTEGRITY;
  script.crossOrigin = 'anonymous'; // the browser checks integrity only on CORS requests
  // count.js finds its settings by looking for this attribute on a script tag.
  script.dataset.goatcounter = COUNT_URL;
  script.dataset.goatcounterSettings = JSON.stringify({ no_onload: true });
  script.onload = () => window.goatcounter?.count?.({ path: window.location.pathname });
  document.head.appendChild(script);
}
