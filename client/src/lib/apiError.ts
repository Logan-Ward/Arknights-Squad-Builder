/** Shape of a failed API call (an axios error), as far as pages need it. */
interface ApiFailure {
  response?: { status?: number; data?: { error?: string } };
}

/** HTTP status of a failed API call, or undefined if the server never answered. */
export function errorStatus(err: unknown): number | undefined {
  return (err as ApiFailure | null)?.response?.status;
}

/** The server's "wait and try again" message if the call was rate limited, else undefined. */
export function rateLimitMessage(err: unknown): string | undefined {
  if (errorStatus(err) !== 429) return undefined;
  return (
    (err as ApiFailure).response?.data?.error ?? 'Too many requests. Wait a while and try again.'
  );
}
