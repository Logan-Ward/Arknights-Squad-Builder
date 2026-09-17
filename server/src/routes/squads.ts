import { Router, Response } from 'express';
import Squad from '../models/Squad';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/my', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const squads = await Squad.find({ userId: req.userId }).sort({ updatedAt: -1 }).lean();
    // Squads written before clientId existed have none — fall back to their Mongo
    // _id so every squad in the response still has a stable id a client can key on.
    res.json(squads.map((s) => ({ ...s, clientId: s.clientId ?? String(s._id) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Per-squad upsert, keyed by the browser-generated clientId rather than a server
// _id, so a device can push one squad without knowing whether it already exists
// on the server. This replaces the old full-collection delete-and-reinsert sync.
router.put('/my/by-client/:clientId', requireAuth, async (req: AuthRequest, res: Response) => {
  const { name, operators, stage, notes } = req.body;
  if (!name) { res.status(400).json({ error: 'Squad name is required' }); return; }

  try {
    const squad = await Squad.findOneAndUpdate(
      { userId: req.userId, clientId: req.params.clientId },
      { $set: { name, operators: operators ?? [], stage, notes } },
      { upsert: true, new: true, runValidators: true }
    );
    res.json(squad);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/my/by-client/:clientId', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await Squad.deleteOne({ userId: req.userId, clientId: req.params.clientId });
    if (result.deletedCount === 0) { res.status(404).json({ error: 'Squad not found or not yours' }); return; }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
