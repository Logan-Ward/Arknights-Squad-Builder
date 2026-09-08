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
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
