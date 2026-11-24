/**
 * Type checks for untrusted request input. JSON bodies and query strings can
 * hold any type, and an unexpected one can break string methods or reach
 * Mongo as a query operator (e.g. `{ $ne: null }`).
 */

/** A string with something other than whitespace in it. */
export function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

/** A string (possibly empty), or absent. */
export function isOptionalText(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || typeof value === 'string';
}

/** An array of strings, or absent. */
export function isOptionalTextList(value: unknown): value is string[] | null | undefined {
  return value === undefined || value === null || (Array.isArray(value) && value.every((v) => typeof v === 'string'));
}
