import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { requireAuth, AuthRequest } from '../middleware/auth';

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

function signToken(userId: unknown, sessionDuration: unknown): string {
  const key = typeof sessionDuration === 'string' && sessionDuration in SESSION_EXPIRY ? sessionDuration : '30d';
  const expiresIn = SESSION_EXPIRY[key];
  const options = expiresIn ? { expiresIn } : {};
  return jwt.sign({ userId }, process.env.JWT_SECRET ?? '', options as jwt.SignOptions);
}

router.post('/register', async (req: Request, res: Response) => {
  const { username, email, password, sessionDuration } = req.body;
  if (!username || !email || !password) {
    res.status(400).json({ error: 'Username, email, and password are required' });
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

    const token = signToken(user._id, sessionDuration);
    res.status(201).json({ token, user: { id: user._id, username: user.username, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  const { username, password, sessionDuration } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required' });
    return;
  }

  try {
    const user = await User.findOne({ username });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const token = signToken(user._id, sessionDuration);
    res.json({ token, user: { id: user._id, username: user.username, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select('-passwordHash');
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

router.patch('/operators', requireAuth, async (req: AuthRequest, res: Response) => {
  const { ownedOperators } = req.body;
  if (!Array.isArray(ownedOperators)) {
    res.status(400).json({ error: 'ownedOperators must be an array' });
    return;
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { ownedOperators },
      { new: true, select: '-passwordHash' }
    );
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Dev-only: upsert the fixed DEV_SEED_USERS roster (see DEV_USERS.md). No
// auth, matching the other seed endpoints (operators/stages) — this app has
// no admin auth system, just setup/dev routes gated by obscurity for now.
router.post('/dev-seed', async (_req: Request, res: Response) => {
  try {
    const passwordHash = await bcrypt.hash(DEV_SEED_PASSWORD, 12);
    const users = await Promise.all(
      DEV_SEED_USERS.map(({ username, email }) =>
        User.findOneAndUpdate(
          { username },
          { username, email, passwordHash },
          { upsert: true, new: true, select: '-passwordHash' }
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
router.delete('/dev-clear', async (_req: Request, res: Response) => {
  try {
    const result = await User.deleteMany({});
    res.json({ deleted: result.deletedCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
