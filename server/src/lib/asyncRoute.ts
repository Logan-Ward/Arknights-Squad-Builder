import { Request, Response, NextFunction, RequestHandler } from 'express';

/**
 * Wraps an async route handler so anything it throws reaches Express's error
 * handler (see middleware/errors.ts), and lets the handler declare a narrower
 * request type such as AuthRequest. Express 5 forwards a rejected promise to
 * next() on its own; this makes that explicit rather than relying on it.
 *
 * @example
 *   router.get('/', asyncRoute(async (req, res) => { ... }));
 */
export function asyncRoute<Req extends Request = Request>(
  handler: (req: Req, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    handler(req as Req, res, next).catch(next);
  };
}
