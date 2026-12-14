import type { IChallengeContent } from '../models/Challenge';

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
  return (
    value === undefined ||
    value === null ||
    (Array.isArray(value) && value.every((v) => typeof v === 'string'))
  );
}

/** A whole challenge (see IChallengeContent), or absent. */
export function isOptionalChallenge(value: unknown): value is IChallengeContent | null | undefined {
  if (value === undefined || value === null) return true;
  const { name, stage, constraints } = value as {
    name?: unknown;
    stage?: unknown;
    constraints?: unknown;
  };
  return isText(name) && isOptionalText(stage) && isConstraints(constraints);
}

/**
 * A challenge's constraints, as far as their overall shape. Mongoose casts a
 * slot that isn't an object to `null`, which readers can't handle, so those
 * are refused here.
 */
export function isConstraints(value: unknown): value is { slots: object[] } {
  const slots = (value as { slots?: unknown } | null | undefined)?.slots;
  return Array.isArray(slots) && slots.every((s) => s !== null && typeof s === 'object');
}
