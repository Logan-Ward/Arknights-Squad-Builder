import nodemailer, { type Transporter } from 'nodemailer';

/**
 * Outgoing email, sent over SMTP via nodemailer.
 *
 * Configured by SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / MAIL_FROM.
 * When SMTP_HOST is unset, messages are printed to the server console
 * instead of sent, so local development needs no mail provider.
 *
 * @example
 *   await sendMail({ to: 'a@b.c', subject: 'Hi', text: 'Hello' });
 * @throws whatever the SMTP transport throws (bad credentials, unreachable host)
 */
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

let transporter: Transporter | null = null;

export async function sendMail(message: MailMessage): Promise<void> {
  if (!process.env.SMTP_HOST) {
    console.log(`[mailer] SMTP_HOST unset, printing email instead of sending:\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`);
    return;
  }
  await getTransporter().sendMail({ from: process.env.MAIL_FROM, ...message });
}

// Built lazily, not at import time, because dotenv loads in index.ts after
// route modules (and this one) have already been imported.
function getTransporter(): Transporter {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      // Port 465 is implicit TLS; other ports upgrade via STARTTLS.
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}
