/**
 * The account recovery email: a styled HTML body plus a plain-text version
 * for clients that don't render HTML (and for the console fallback in
 * mailer.ts).
 *
 * @example
 *   await sendMail({ to: user.email, ...recoveryEmail({ username, resetUrl, validMinutes: 60 }) });
 */
export interface RecoveryEmailInput {
  username: string;
  resetUrl: string;
  validMinutes: number;
}

export function recoveryEmail(input: RecoveryEmailInput): { subject: string; text: string; html: string } {
  return {
    subject: 'Arknights Squad Builder account recovery',
    text: recoveryText(input),
    html: recoveryHtml(input),
  };
}

function recoveryText({ username, resetUrl, validMinutes }: RecoveryEmailInput): string {
  return [
    'We received a request to recover the Arknights Squad Builder account linked to this email address.',
    '',
    `Your username is: ${username}`,
    '',
    `To set a new password, open this link within ${validMinutes} minutes:`,
    resetUrl,
    '',
    "If you didn't ask for this, ignore this email. Your password stays the same until the link is used.",
  ].join('\n');
}

// A plain light layout, because mail apps in dark mode (Outlook especially)
// invert an email's colors themselves: a light design comes out as a coherent
// dark one, while dark elements on it come out light. The amber button carries
// the site's look. Styles are inline and layout is tables, since many clients
// drop stylesheets; each font falls back to a system face.
const C = {
  panel: '#FFFFFF', subtle: '#F4F4F5', border: '#DCDCE0',
  ink: '#1C1C1F', inkDim: '#5C5C64',
  amber: '#FFB300', onAmber: '#0B0B0C',
};
const DISPLAY = "'Chakra Petch', 'Segoe UI', Arial, sans-serif";
const BODY = "'Inter', 'Segoe UI', Arial, sans-serif";
const DATA = "'Azeret Mono', Consolas, 'Courier New', monospace";

function recoveryHtml({ username, resetUrl, validMinutes }: RecoveryEmailInput): string {
  const url = escapeHtml(resetUrl);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Account recovery</title>
</head>
<body style="margin:0;padding:0;">
<div style="display:none;max-height:0;overflow:hidden;">Your username, and a link to set a new password.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${C.panel}"
    style="max-width:560px;background:${C.panel};border:1px solid ${C.border};">
  <tr><td style="padding:32px;font-family:${BODY};font-size:15px;line-height:1.6;color:${C.ink};">
    ${heading()}
    <p style="margin:0 0 24px;">We received a request to recover the account linked to this email address.</p>
    ${usernameBlock(username)}
    ${button(url)}
    <p style="margin:0 0 24px;color:${C.inkDim};font-size:13px;">The link works once and expires in ${validMinutes} minutes.
      If the button doesn't work, paste this into your browser:<br>
      <a href="${url}" style="color:${C.inkDim};font-family:${DATA};font-size:12px;word-break:break-all;">${url}</a></p>
    <p style="margin:0;padding-top:20px;border-top:1px solid ${C.border};color:${C.inkDim};font-size:13px;">
      If you didn't ask for this, ignore this email. Your password stays the same until the link is used.</p>
  </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

// The site's eyebrow pattern: a small tracked label above the title.
function heading(): string {
  return `<p style="margin:0;font-family:${DISPLAY};font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:${C.inkDim};">Account recovery</p>
    <h1 style="margin:4px 0 20px;font-family:${DISPLAY};font-size:24px;font-weight:600;color:${C.ink};">Arknights Squad Builder</h1>`;
}

// Usernames are user-chosen, so they're escaped before going into the markup.
function usernameBlock(username: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
    <tr><td bgcolor="${C.subtle}" style="background:${C.subtle};border:1px solid ${C.border};padding:12px 16px;">
      <div style="font-family:${DISPLAY};font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:${C.inkDim};">Your username</div>
      <div style="font-family:${DATA};font-size:18px;color:${C.ink};">${escapeHtml(username)}</div>
    </td></tr></table>`;
}

// Amber is the email's one accent, as on the site: only the main action uses it.
// The fill sits on the table cell so clients that ignore link padding still show
// it. It's painted twice: bgcolor/background-color for every client, and a
// one-color gradient on top, which some Outlook dark modes leave unrecolored
// where they would dim a plain background color.
function button(url: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
    <tr><td bgcolor="${C.amber}" style="background-color:${C.amber};background-image:linear-gradient(${C.amber}, ${C.amber});">
      <a href="${url}" style="display:inline-block;padding:14px 28px;font-family:${DISPLAY};font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${C.onAmber};text-decoration:none;">Set a new password</a>
    </td></tr></table>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
