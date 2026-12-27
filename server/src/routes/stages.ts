import { Router, Request, Response } from 'express';
import Stage from '../models/Stage';
import { asyncRoute } from '../lib/asyncRoute';

const router = Router();

router.get(
  '/',
  asyncRoute(async (_req: Request, res: Response) => {
    try {
      const stages = await Stage.find({}, '-_id -__v').sort({ code: 1 });
      res.json(stages);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }),
);

router.get(
  '/:stageId',
  asyncRoute(async (req: Request, res: Response) => {
    try {
      const stage = await Stage.findOne({ stageId: req.params.stageId }, '-_id -__v');
      if (!stage) {
        res.status(404).json({ error: 'Stage not found' });
        return;
      }
      res.json(stage);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }),
);

export default router;
