import { Router, Response } from 'express';
import Squad from '../models/Squad';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { asyncRoute } from '../lib/asyncRoute';
import { isText, isOptionalText, isOptionalTextList } from '../lib/validate';

const router = Router();

router.get(
  '/my',
  requireAuth,
  asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
    try {
      const squads = await Squad.find({ userId: req.userId }).sort({ updatedAt: -1 }).lean();
      // Squads written before clientId existed have none — fall back to their Mongo
      // _id so every squad in the response still has a stable id a client can key on.
      res.json(squads.map((s) => ({ ...s, clientId: s.clientId ?? String(s._id) })));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }),
);

// Per-squad upsert, keyed by the browser-generated clientId rather than a server
// _id, so a device can push one squad without knowing whether it already exists
// on the server. This replaces the old full-collection delete-and-reinsert sync.
router.put(
  '/my/by-client/:clientId',
  requireAuth,
  asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
    const { name, operators, stage, notes } = req.body;
    if (!isText(name)) {
      res.status(400).json({ error: 'Squad name is required' });
      return;
    }
    if (!isOptionalTextList(operators) || !isOptionalText(stage) || !isOptionalText(notes)) {
      res
        .status(400)
        .json({ error: 'operators must be a list of ids; stage and notes must be text' });
      return;
    }

    try {
      const squad = await Squad.findOneAndUpdate(
        { userId: req.userId, clientId: req.params.clientId },
        // null, because Mongoose skips undefined and a cleared field would survive.
        { $set: { name, operators: operators ?? [], stage: stage ?? null, notes: notes ?? null } },
        { upsert: true, returnDocument: 'after', runValidators: true },
      );
      res.json(squad);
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
      const result = await Squad.deleteOne({ userId: req.userId, clientId: req.params.clientId });
      if (result.deletedCount === 0) {
        res.status(404).json({ error: 'Squad not found or not yours' });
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
