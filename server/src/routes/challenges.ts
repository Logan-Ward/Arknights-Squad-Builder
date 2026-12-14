import { Router, Response } from 'express';
import Challenge from '../models/Challenge';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { asyncRoute } from '../lib/asyncRoute';
import { isText, isOptionalText, isConstraints } from '../lib/validate';

const router = Router();

// Account sync only, the same per-item upsert as squads.ts. Challenges are
// created, edited and shared without the server, so no account is needed for
// any of that and there is no public challenge record to protect.
router.get(
  '/my',
  requireAuth,
  asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
    try {
      const challenges = await Challenge.find({ userId: req.userId }).sort({ updatedAt: -1 });
      res.json(challenges);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }),
);

router.put(
  '/my/by-client/:clientId',
  requireAuth,
  asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
    const { name, stage, constraints } = req.body;
    if (!isText(name)) {
      res.status(400).json({ error: 'name is required' });
      return;
    }
    if (!isOptionalText(stage)) {
      res.status(400).json({ error: 'stage must be text' });
      return;
    }
    if (!isConstraints(constraints)) {
      res.status(400).json({ error: 'constraints.slots must be an array of slot objects' });
      return;
    }

    try {
      const challenge = await Challenge.findOneAndUpdate(
        { userId: req.userId, clientId: req.params.clientId },
        // null, because Mongoose skips undefined and a cleared stage would survive.
        { $set: { name: name.trim(), stage: stage ?? null, constraints } },
        { upsert: true, returnDocument: 'after', runValidators: true },
      );
      res.json(challenge);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }),
);

router.delete(
  '/my/by-client/:clientId',
  requireAuth,
  asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
    try {
      const result = await Challenge.deleteOne({
        userId: req.userId,
        clientId: req.params.clientId,
      });
      if (result.deletedCount === 0) {
        res.status(404).json({ error: 'Challenge not found or not yours' });
        return;
      }
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }),
);

export default router;
