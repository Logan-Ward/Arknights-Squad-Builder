import { Router, Response } from 'express';
import Solution from '../models/Solution';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { asyncRoute } from '../lib/asyncRoute';
import { isText, isOptionalText, isOptionalTextList } from '../lib/validate';

const router = Router();

// A solution has no public/anonymous existence at all (unlike a Squad, it isn't
// even shareable), but account sync otherwise mirrors squads.ts: a per-item
// upsert keyed by the browser-generated clientId, not a full-collection replace.
router.get('/my', requireAuth, asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
  try {
    const solutions = await Solution.find({ userId: req.userId }).sort({ updatedAt: -1 }).lean();
    res.json(solutions.map((s) => ({ ...s, clientId: s.clientId ?? String(s._id) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}));

router.put('/my/by-client/:clientId', requireAuth, asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
  const { name, challengeId, operators, stage } = req.body;
  if (!isText(name)) { res.status(400).json({ error: 'Solution name is required' }); return; }
  if (!isText(challengeId)) { res.status(400).json({ error: 'challengeId is required' }); return; }
  if (!isOptionalTextList(operators) || !isOptionalText(stage)) {
    res.status(400).json({ error: 'operators must be a list of ids; stage must be text' });
    return;
  }

  try {
    const solution = await Solution.findOneAndUpdate(
      { userId: req.userId, clientId: req.params.clientId },
      { $set: { name, challengeId, operators: operators ?? [], stage } },
      { upsert: true, new: true, runValidators: true }
    );
    res.json(solution);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}));

router.delete('/my/by-client/:clientId', requireAuth, asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
  try {
    const result = await Solution.deleteOne({ userId: req.userId, clientId: req.params.clientId });
    if (result.deletedCount === 0) { res.status(404).json({ error: 'Solution not found or not yours' }); return; }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}));

export default router;
