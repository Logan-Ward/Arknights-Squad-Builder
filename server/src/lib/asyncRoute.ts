import { Request, Response, NextFunction, RequestHandler } from 'express';

/**
 * Wraps an async route handler so anything it throws reaches Express's error
 * handler (see middleware/errors.ts). Express 4 ignores a handler's promise,
 * so without this an error outside the handler's own try/catch becomes an
 * unhandled rejection, which stops the whole server.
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
