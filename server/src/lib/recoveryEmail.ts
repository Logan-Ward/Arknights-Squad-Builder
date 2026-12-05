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

// A light layout, because mail apps in dark mode (Outlook especially) recolor
// emails themselves: they convert a light design to dark predictably, but
// shift a dark one's colors unpredictably. The header band and the amber
// button carry the site's look. Styles are inline and layout is tables, since
// many clients drop stylesheets; each font falls back to a system face.
const C = {
  page: '#F2F2F3', panel: '#FFFFFF', subtle: '#F4F4F5', border: '#DCDCE0',
  ink: '#1C1C1F', inkDim: '#5C5C64',
  band: '#141416', bandInk: '#E6E6E8', bandDim: '#8B8B92', // the site's --panel, --ink, --ink-dim
  amber: '#FFB300', onAmber: '#0B0B0C',
};
const DISPLAY = "'Chakra Petch', 'Segoe UI', Arial, sans-serif";
const BODY = "'Inter', 'Segoe UI', Arial, sans-serif";
const DATA = "'Azeret Mono', Consolas, 'Courier New', monospace";

// Outlook.com and the new Outlook mark the elements they recolor in dark mode
// with data-ogsb (background) and data-ogsc (text). These rules put back the
// colors that carry meaning: the amber button and the dark header band.
const OUTLOOK_DARK_MODE_FIXES = `
  [data-ogsb] .cta-cell { background-color: ${C.amber} !important; }
  [data-ogsc] .cta-link { color: ${C.onAmber} !important; }
  [data-ogsb] .band { background-color: ${C.band} !important; }
  [data-ogsc] .band-title { color: ${C.bandInk} !important; }
  [data-ogsc] .band-eyebrow { color: ${C.bandDim} !important; }`;

function recoveryHtml({ username, resetUrl, validMinutes }: RecoveryEmailInput): string {
  const url = escapeHtml(resetUrl);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Account recovery</title>
<style>${OUTLOOK_DARK_MODE_FIXES}
</style>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;">Your username, and a link to set a new password.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${C.page}" style="background:${C.page};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${C.panel}"
    style="max-width:560px;background:${C.panel};border:1px solid ${C.border};">
  <tr>${headerBand()}</tr>
  <tr><td style="padding:28px 32px 32px;font-family:${BODY};font-size:15px;line-height:1.6;color:${C.ink};">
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

// The site's eyebrow pattern (a small tracked label above the title), on a
// band in the site's dark panel color.
function headerBand(): string {
  return `<td class="band" bgcolor="${C.band}" style="background:${C.band};padding:24px 32px;">
    <p class="band-eyebrow" style="margin:0;font-family:${DISPLAY};font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:${C.bandDim};">Account recovery</p>
    <h1 class="band-title" style="margin:4px 0 0;font-family:${DISPLAY};font-size:24px;font-weight:600;color:${C.bandInk};">Arknights Squad Builder</h1>
  </td>`;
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
// The fill sits on the table cell so clients that ignore link padding still show it.
function button(url: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
    <tr><td class="cta-cell" bgcolor="${C.amber}" style="background:${C.amber};">
      <a class="cta-link" href="${url}" style="display:inline-block;padding:14px 28px;font-family:${DISPLAY};font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${C.onAmber};text-decoration:none;">Set a new password</a>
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
