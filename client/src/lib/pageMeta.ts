import { useEffect } from 'react';
import { matchPath, useLocation } from 'react-router-dom';

/**
 * Per-route document title, canonical URL and indexing rule, for search
 * engines that run JavaScript (Google). Bots that don't, and link-preview
 * bots, only see the site-wide tags in client/index.html.
 *
 * Usage: call `usePageMeta()` once, from a component inside the router. A new
 * route gets its entry in PAGES; one left out is treated as the 404 page.
 */
const SITE_NAME = 'Arknights Squad Builder';
// Hardcoded rather than window.location.origin, so the fly.dev hostname
// points search engines at the real domain.
const SITE_URL = 'https://abyssal-doctor.team';

interface PageMeta {
  /** Shown before the site name; the homepage uses the bare site name. */
  title?: string;
  /** Account pages, personal lists and shared links: nothing to find by search. */
  noindex?: boolean;
}

const PAGES: Record<string, PageMeta> = {
  '/': {},
  '/builder': { title: 'Squad Builder' },
  '/challenge/create': { title: 'Create a Challenge' },
  '/challenge/view': { title: 'Challenge', noindex: true },
  '/challenge/:id': { title: 'Challenge', noindex: true },
  '/my-squads': { title: 'My Squads', noindex: true },
  '/challenges/my': { title: 'My Challenges', noindex: true },
  '/challenges/solutions': { title: 'My Solutions', noindex: true },
  '/login': { title: 'Log In', noindex: true },
  '/register': { title: 'Create Account', noindex: true },
  '/recover': { title: 'Recover Account', noindex: true },
  '/reset-password': { title: 'Reset Password', noindex: true },
};

const NOT_FOUND: PageMeta = { title: 'Page Not Found', noindex: true };

export function usePageMeta(): void {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = findPage(pathname);
    document.title = meta.title ? `${meta.title} | ${SITE_NAME}` : SITE_NAME;
    // The query string is left out: squad and challenge links carry their
    // whole content there, and each would otherwise count as its own page.
    setHeadTag('link', 'rel', 'canonical', 'href', SITE_URL + pathname);
    setHeadTag('meta', 'name', 'robots', 'content', meta.noindex ? 'noindex' : null);
  }, [pathname]);
}

function findPage(pathname: string): PageMeta {
  const pattern = Object.keys(PAGES).find((p) => matchPath(p, pathname));
  return pattern ? PAGES[pattern] : NOT_FOUND;
}

/**
 * Creates, updates or (when value is null) removes the one head tag
 * identified by key="keyValue", e.g. <meta name="robots">.
 */
function setHeadTag(
  tag: 'link' | 'meta',
  key: string,
  keyValue: string,
  attr: string,
  value: string | null,
): void {
  let el = document.head.querySelector(`${tag}[${key}="${keyValue}"]`);
  if (value === null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement(tag);
    el.setAttribute(key, keyValue);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}
