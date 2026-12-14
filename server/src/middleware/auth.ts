import { Request } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { jwtSecret } from '../lib/config';
import { asyncRoute } from '../lib/asyncRoute';

export interface AuthRequest extends Request {
  userId?: string;
}

interface SessionPayload {
  userId: string;
  // Absent from tokens issued before sessions were versioned; those count as 0.
  tokenVersion?: number;
}

/**
 * Requires a valid session token and sets `req.userId`. Answers 401 if the
 * token is missing, invalid or expired, if the account is gone, or if the
 * session was revoked (its version no longer matches the account's).
 * Wrapped in asyncRoute like any async handler, since Express 4 ignores the
 * promise of async middleware too.
 */
export const requireAuth = asyncRoute<AuthRequest>(async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  let payload: SessionPayload;
  try {
    payload = jwt.verify(token, jwtSecret()) as SessionPayload;
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  try {
    if (!(await isCurrentSession(payload))) {
      res.status(401).json({ error: 'Invalid or expired token' });
      return;
    }
  } catch (err) {
    // Not a 401: a database failure says nothing about whether the token is good.
    console.error(err);
    res.status(500).json({ error: 'Server error' });
    return;
  }

  req.userId = payload.userId;
  next();
});

async function isCurrentSession({ userId, tokenVersion = 0 }: SessionPayload): Promise<boolean> {
  const user = await User.findById(userId).select('tokenVersion').lean();
  // lean() skips schema defaults, so accounts saved without the field read as 0 here.
  return user !== null && (user.tokenVersion ?? 0) === tokenVersion;
}
