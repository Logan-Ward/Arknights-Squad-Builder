import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User, { type IUser } from '../models/User';
import { sendMail } from '../lib/mailer';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { loginLimiter, accountLimiter } from '../middleware/security';
import { jwtSecret } from '../lib/config';

const router = Router();

// How long an issued JWT stays valid. 'forever' omits `expiresIn` entirely,
// since jsonwebtoken only adds an `exp` claim when the option is present.
const SESSION_EXPIRY: Record<string, string | undefined> = {
  '30d': '30d',
  '90d': '90d',
  forever: undefined,
};

// Fixed set of dev/test accounts for the /dev/seed page — same shared
// password so any one of them can be used to log in without looking up a
// per-account value. Keep this in sync with DEV_USERS.md at the repo root,
// which documents these credentials for local testing.
const DEV_SEED_PASSWORD = 'DevPass123!';
const DEV_SEED_USERS = [
  { username: 'dev_amiya', email: 'dev.amiya@arknights-squad-builder.test' },
  { username: 'dev_kaltsit', email: 'dev.kaltsit@arknights-squad-builder.test' },
  { username: 'dev_texas', email: 'dev.texas@arknights-squad-builder.test' },
  { username: 'dev_exusiai', email: 'dev.exusiai@arknights-squad-builder.test' },
];

// Fields never sent to the client.
const PRIVATE_FIELDS = '-passwordHash -tokenVersion -resetTokenHash -resetTokenExpires';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;

function signToken(user: IUser, sessionDuration: unknown): string {
  const key = typeof sessionDuration === 'string' && sessionDuration in SESSION_EXPIRY ? sessionDuration : '30d';
  const expiresIn = SESSION_EXPIRY[key];
  const options = expiresIn ? { expiresIn } : {};
  return jwt.sign({ userId: user._id, tokenVersion: user.tokenVersion }, jwtSecret(), options as jwt.SignOptions);
}

router.post('/register', accountLimiter, async (req: Request, res: Response) => {
  const { username, email, password, sessionDuration } = req.body;
  if (!isText(username) || !isText(email) || !isText(password)) {
    res.status(400).json({ error: 'Username, email, and password are required' });
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
    return;
  }

  try {
    const [emailTaken, usernameTaken] = await Promise.all([
      User.exists({ email }),
      User.exists({ username }),
    ]);
    if (emailTaken || usernameTaken) {
      const which = emailTaken && usernameTaken ? 'Username and email' : emailTaken ? 'Email' : 'Username';
      const fields = [...(usernameTaken ? ['username'] : []), ...(emailTaken ? ['email'] : [])];
      res.status(409).json({ error: `${which} already in use`, fields });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ username, email, passwordHash });

    const token = signToken(user, sessionDuration);
    res.status(201).json({ token, user: { id: user._id, username: user.username, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/login', loginLimiter, async (req: Request, res: Response) => {
  const { username, password, sessionDuration } = req.body;
  if (!isText(username) || !isText(password)) {
    res.status(400).json({ error: 'Username and password are required' });
    return;
  }

  try {
    const user = await User.findOne({ username });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const token = signToken(user, sessionDuration);
    res.json({ token, user: { id: user._id, username: user.username, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Requires an actual string, not just something truthy: an object such as
// { $ne: null } would otherwise reach Mongo as a query operator.
function isText(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

// Emails the account's username plus a one-time password reset link. The
// response is identical whether or not the email matches an account, and the
// mail is sent after responding, so neither the body nor the response time
// reveals which emails are registered.
router.post('/recover', accountLimiter, async (req: Request, res: Response) => {
  const { email } = req.body;
  // Reject non-strings so a body like { email: { $ne: null } } can't act as a
  // Mongo query operator and match an arbitrary user.
  if (typeof email !== 'string' || !email.trim()) {
    res.status(400).json({ error: 'Email is required' });
    return;
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    res.json({ ok: true });
    if (!user) return;

    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = hashResetToken(token);
    user.resetTokenExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save();

    await sendMail({ to: user.email, ...recoveryEmail(user.username, token) });
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: 'Server error' });
  }
});

// Sets a new password using a token from a /recover email. The token is
// single-use: it's cleared on success. Every existing session is signed out.
router.post('/reset-password', accountLimiter, async (req: Request, res: Response) => {
  const { token, password } = req.body;
  if (typeof token !== 'string' || !token || typeof password !== 'string') {
    res.status(400).json({ error: 'Reset token and new password are required' });
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
    return;
  }

  try {
    const user = await User.findOne({
      resetTokenHash: hashResetToken(token),
      resetTokenExpires: { $gt: new Date() },
    });
    if (!user) {
      res.status(400).json({ error: 'This reset link is invalid or has expired. Request a new one.' });
      return;
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.tokenVersion += 1;
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// APP_URL is the client's public origin; the reset link points at its
// /reset-password page, not at this API.
function recoveryEmail(username: string, token: string): { subject: string; text: string } {
  const appUrl = (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  const resetUrl = `${appUrl}/reset-password?token=${token}`;
  return {
    subject: 'Arknights Squad Builder account recovery',
    text: [
      'Someone asked to recover the Arknights Squad Builder account registered to this email.',
      '',
      `Your username is: ${username}`,
      '',
      `To set a new password, open this link within ${RESET_TOKEN_TTL_MS / 60000} minutes:`,
      resetUrl,
      '',
      "If you didn't ask for this, ignore this email. Your password stays the same until the link is used.",
    ].join('\n'),
  };
}

router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select(PRIVATE_FIELDS);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * Gate for the dev-only routes below: they 404 unless ENABLE_DEV_ROUTES=true.
 * Opt-in rather than keyed off NODE_ENV so a deploy that forgets an env var
 * fails safe instead of exposing an account wipe. Checked per request, not at
 * registration, because this module is imported before index.ts loads .env.
 */
function devRoutesOnly(_req: Request, res: Response, next: NextFunction) {
  if (process.env.ENABLE_DEV_ROUTES === 'true') return next();
  res.status(404).json({ error: 'Not found' });
}

// Dev-only: upsert the fixed DEV_SEED_USERS roster (see DEV_USERS.md). No
// auth beyond the devRoutesOnly gate; this app has no admin accounts.
router.post('/dev-seed', devRoutesOnly, async (_req: Request, res: Response) => {
  try {
    const passwordHash = await bcrypt.hash(DEV_SEED_PASSWORD, 12);
    const users = await Promise.all(
      DEV_SEED_USERS.map(({ username, email }) =>
        User.findOneAndUpdate(
          { username },
          { username, email, passwordHash },
          { upsert: true, new: true, select: PRIVATE_FIELDS }
        )
      )
    );
    res.json({ upserted: users.length, users });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Dev-only: delete every user in the database, seeded or not.
router.delete('/dev-clear', devRoutesOnly, async (_req: Request, res: Response) => {
  try {
    const result = await User.deleteMany({});
    res.json({ deleted: result.deletedCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
