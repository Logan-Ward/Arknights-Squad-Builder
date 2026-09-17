import { Router, Request, Response } from 'express';
import Operator from '../models/Operator';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const { class: operatorClass, rarity, tag, search, gameIds, nums } = req.query;

  const filter: Record<string, unknown> = {};
  if (gameIds) filter.gameId = { $in: (gameIds as string).split(',') };
  if (nums) filter.gameId = { $in: (nums as string).split(',').map((n) => new RegExp(`^char_0*${parseInt(n, 10)}_`)) };
  if (operatorClass) filter.operatorClass = operatorClass;
  if (rarity) filter.rarity = Number(rarity);
  if (tag) filter.tags = tag;
  if (search) filter.name = { $regex: search, $options: 'i' };

  try {
    const operators = await Operator.find(filter).sort({ rarity: -1, name: 1 });
    res.json(operators);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:gameId', async (req: Request, res: Response) => {
  try {
    const operator = await Operator.findOne({ gameId: req.params.gameId });
    if (!operator) {
      res.status(404).json({ error: 'Operator not found' });
      return;
    }
    res.json(operator);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin-only: seed/upsert operators (no full auth system for now, just for setup)
router.post('/seed', async (req: Request, res: Response) => {
  const { operators } = req.body;
  if (!Array.isArray(operators)) {
    res.status(400).json({ error: 'operators must be an array' });
    return;
  }

  try {
    const results = await Promise.all(
      operators.map((op) =>
        Operator.findOneAndUpdate({ gameId: op.gameId }, op, { upsert: true, new: true })
      )
    );
    res.json({ upserted: results.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
