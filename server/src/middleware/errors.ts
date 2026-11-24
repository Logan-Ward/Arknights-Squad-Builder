import { STATUS_CODES } from 'http';
import { Request, Response, NextFunction } from 'express';

/**
 * Last-resort error handler; mount it after every route. Client mistakes that
 * Express or its body parser report (malformed JSON, a body over the limit, a
 * missing file) keep their 4xx status. Anything else is unexpected, so it's
 * logged and answered with a generic 500.
 */
export function handleErrors(err: unknown, _req: Request, res: Response, next: NextFunction): void {
  // Too late to change the response; Express closes the connection instead.
  if (res.headersSent) {
    next(err);
    return;
  }

  const status = (err as { status?: unknown } | null)?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json({ error: STATUS_CODES[status] ?? 'Invalid request' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Server error' });
}
