import { SUBCLASS_DISPLAY_NAMES } from '../components/SlotCard';
import type { Operator } from '../types';

/**
 * Whether an operator matches a builder's search bar: by name (anywhere in
 * it), or by class, subclass, faction or artist (from the start of a word).
 * `factionNames` maps faction codes to display names; while it's still
 * loading, factions match by code alone.
 */
export function matchesOperatorSearch(
  op: Operator,
  search: string,
  factionNames: Record<string, string>,
): boolean {
  const q = search.toLowerCase();
  return (
    op.name.toLowerCase().includes(q) ||
    matchesWordStart(op.operatorClass, q) ||
    matchesSubclass(op.subclass, q) ||
    op.factions.some(
      (f) => f.toLowerCase().includes(q) || matchesWordStart(factionNames[f] ?? '', q),
    ) ||
    op.artists.some((a) => matchesWordStart(a, q))
  );
}

/**
 * Whether `query` matches `text` from the start of any word, ignoring case and
 * punctuation: "shoot" and "spread sh" both match "Spread Shooter", "hooter"
 * doesn't. A query with no letters or digits matches nothing.
 */
function matchesWordStart(text: string, query: string): boolean {
  const q = toWords(query);
  return q !== '' && ` ${toWords(text)}`.includes(` ${q}`);
}

/**
 * Whether `query` matches a subclass by its stored name or by the name the UI
 * shows for it, which can differ (stored "Medic" is shown as "Single-target").
 */
export function matchesSubclass(subclass: string, query: string): boolean {
  return (
    matchesWordStart(subclass, query) ||
    matchesWordStart(SUBCLASS_DISPLAY_NAMES[subclass] ?? '', query)
  );
}

// Unicode classes rather than \W, which would strip Japanese and Chinese
// artist names entirely.
function toWords(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
