import { useState } from 'react';
import { useTooltipBubble } from './useTooltipBubble';

interface Props {
  synced: boolean;
  uploading: boolean;
  itemLabel: string;
  onUpload: () => void;
}

// Per-item account-sync button used on MySquadsPage, MyChallengesPage, and
// MySolutionsPage. Its hover text goes through the same styled bubble as
// InfoTooltip (see useTooltipBubble) instead of a native `title` attribute,
// which can't carry the site's chamfered popup style.
//
// Hover is tracked on a wrapper span, not the button itself: once synced, the
// button is `disabled`, and a disabled control doesn't fire mouse events at all
// in some browsers (notably Safari) — the wrapper stays enabled so hovering a
// disabled button still reliably shows the "already synced" explanation.
export default function SyncUploadButton({ synced, uploading, itemLabel, onUpload }: Props) {
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const visible = hovering || focused;
  const label = synced ? 'Synced — no local changes to upload' : `Upload this ${itemLabel} to your account`;
  const { triggerRef, bubble } = useTooltipBubble<HTMLSpanElement>(label, visible);

  return (
    <span
      ref={triggerRef}
      className="sync-upload-btn-wrap"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <button
        type="button"
        className={`sync-upload-btn${synced ? ' is-synced' : ''}`}
        onClick={onUpload}
        disabled={synced || uploading}
        aria-label={synced ? 'Synced to account' : 'Upload to account'}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <span className="material-symbols-sharp" aria-hidden="true">
          {synced ? 'cloud_done' : 'cloud_upload'}
        </span>
      </button>
      {bubble}
    </span>
  );
}
