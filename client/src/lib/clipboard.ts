/**
 * Copies text to the clipboard and calls `onCopied` only once the browser has
 * accepted it. A refused write (permission denied, or a page not served over
 * HTTPS) changes nothing, so a "Copied" label never claims a copy that didn't
 * happen.
 *
 * @example
 *   copyText(buildShareUrl(squad), () => setCopied(true));
 */
export function copyText(text: string, onCopied: () => void): void {
  navigator.clipboard.writeText(text).then(onCopied, () => {});
}
