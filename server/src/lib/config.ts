/**
 * Startup validation for environment variables the server can't run safely
 * without. Called once from index.ts right after .env loads, so a bad deploy
 * fails at boot with a clear message instead of misbehaving at request time.
 *
 * @example
 *   dotenv.config(...);
 *   assertRequiredEnv(); // exits the process if anything is missing
 */

// A function, not a constant: this module is imported before index.ts loads
// .env, so reading NODE_ENV at import time could miss a value set there.
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

// The placeholder shipped in .env.example; never acceptable in production.
const EXAMPLE_JWT_SECRET = 'change_this_to_a_long_random_string';
const MIN_PROD_JWT_SECRET_LENGTH = 32;

export function assertRequiredEnv(): void {
  const problems = findEnvProblems();
  if (problems.length === 0) return;
  console.error(`Refusing to start:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}

function findEnvProblems(): string[] {
  const problems: string[] = [];
  // Required everywhere: an empty JWT secret lets anyone forge a token, and a
  // missing MONGO_URI would otherwise mean silently using some other database.
  if (!process.env.MONGO_URI) problems.push('MONGO_URI is not set.');
  if (!process.env.JWT_SECRET) problems.push('JWT_SECRET is not set.');
  if (!isProduction()) return problems;

  // Production only: dev has safe fallbacks (localhost reset links, emails
  // printed to the console) that would be broken or leak live reset links in prod.
  const secret = process.env.JWT_SECRET ?? '';
  if (secret === EXAMPLE_JWT_SECRET || (secret && secret.length < MIN_PROD_JWT_SECRET_LENGTH)) {
    problems.push(
      `JWT_SECRET must be a fresh random value of at least ${MIN_PROD_JWT_SECRET_LENGTH} characters.`,
    );
  }
  if (!process.env.APP_URL)
    problems.push('APP_URL is not set (password reset links would point at localhost).');
  if (!process.env.RESEND_API_KEY)
    problems.push(
      'RESEND_API_KEY is not set (recovery emails, with live reset links, would be printed to the log).',
    );
  if (!process.env.MAIL_FROM)
    problems.push('MAIL_FROM is not set (Resend rejects email without a sender).');
  if (process.env.ENABLE_DEV_ROUTES === 'true')
    problems.push('ENABLE_DEV_ROUTES must not be enabled in production.');
  return problems;
}

/**
 * The JWT signing secret. Throws rather than falling back to an empty string,
 * which would let anyone forge a token; assertRequiredEnv guarantees it's set.
 */
export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  return secret;
}
