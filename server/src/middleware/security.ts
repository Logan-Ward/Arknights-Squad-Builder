import helmet from 'helmet';
import type { Request } from 'express';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

/**
 * Security headers. The CSP allowlists exactly the third-party origins the
 * client loads from: Google Fonts (CSS + font files), the ak-branch-icons
 * font on jsDelivr (client/index.html), and operator/stage art hotlinked
 * from raw.githubusercontent.com, plus GoatCounter's script and its count
 * endpoint (client/src/lib/analytics.ts; it sends by beacon, or by image as
 * a fallback). Adding a new external asset means adding
 * its origin here, or the browser will block it.
 */
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      scriptSrc: ["'self'", 'https://gc.zgo.at'],
      styleSrc: ["'self'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net'],
      imgSrc: [
        "'self'",
        'data:',
        'https://raw.githubusercontent.com',
        'https://wardlogan.goatcounter.com',
      ],
      connectSrc: ["'self'", 'https://wardlogan.goatcounter.com'],
    },
  },
});

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

/**
 * Per-IP limiters for public endpoints that are expensive or abusable:
 * credential guessing (login) and account/email spam (register, recover).
 * Generous enough that a real user retrying a typo never hits them.
 */
export const loginLimiter = limiter(
  FIFTEEN_MINUTES,
  20,
  'Too many login attempts. Wait 15 minutes and try again.',
);
export const accountLimiter = limiter(
  ONE_HOUR,
  10,
  'Too many requests. Wait an hour and try again.',
);

function limiter(windowMs: number, limit: number, error: string) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(clientIp(req)),
    // Same { error } shape every other route uses, which the account pages show to the user.
    message: { error },
  });
}

/**
 * The visitor's address. On Fly every connection comes from Fly's proxy, which
 * puts the real address in Fly-Client-IP. FLY_APP_NAME is set only on Fly
 * machines; anywhere else a client could forge the header to dodge the limits.
 */
function clientIp(req: Request): string {
  const flyClientIp = process.env.FLY_APP_NAME ? req.get('Fly-Client-IP') : undefined;
  return flyClientIp ?? req.ip ?? '';
}
