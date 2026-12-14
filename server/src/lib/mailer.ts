/**
 * Outgoing email, sent through Resend's HTTPS API rather than SMTP, whose
 * ports many hosts block.
 *
 * Configured by RESEND_API_KEY / MAIL_FROM. When RESEND_API_KEY is unset,
 * messages are printed to the server console instead of sent, so local
 * development needs no mail provider.
 *
 * @example
 *   await sendMail({ to: 'a@b.c', subject: 'Hi', text: 'Hello' });
 * @throws if Resend is unreachable, times out, or rejects the message (bad
 *   key, unverified MAIL_FROM domain, rate limit)
 */
export interface MailMessage {
  to: string;
  subject: string;
  /** Plain-text body; always sent, as the fallback for clients without HTML. */
  text: string;
  /** Optional HTML body, shown instead of `text` where the client supports it. */
  html?: string;
}

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const SEND_TIMEOUT_MS = 10_000;

export async function sendMail(message: MailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    // Only the text body is printed; an HTML body would bury the reset link.
    console.log(
      `[mailer] RESEND_API_KEY unset, printing email instead of sending:\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`,
    );
    return;
  }

  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, ...message }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  // fetch only rejects on network failure, so a refused message needs its own check.
  if (!res.ok) throw new Error(`Resend rejected the email (${res.status}): ${await res.text()}`);
}
