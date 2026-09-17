import { useState } from 'react';
import { useTooltipBubble } from './useTooltipBubble';

interface Props {
  label: string;
  icon?: string;
  className?: string;
}

// Visible = hovering OR focused OR locked. Hover/focus show it transiently;
// a click toggles "locked", which keeps it open even after the mouse leaves —
// only losing focus (blur) clears the lock, matching a tap on touch devices
// where hover never fires.
export default function InfoTooltip({ label, icon = 'info', className }: Props) {
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [locked, setLocked] = useState(false);
  const visible = hovering || focused || locked;
  const { triggerRef, bubble } = useTooltipBubble<HTMLButtonElement>(label, visible);

  return (
    <span className={className ? `info-tooltip ${className}` : 'info-tooltip'}>
      <button
        ref={triggerRef}
        type="button"
        className="info-tooltip-trigger"
        aria-label={label}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); setLocked(false); }}
        // A trigger often sits inside a clickable card (a slot's warning icon,
        // the pinned lock badge) — locking the tooltip open is this button's
        // own action and shouldn't also fire the card's onClick underneath it.
        onClick={(e) => { e.stopPropagation(); setLocked((l) => !l); }}
      >
        <span className="material-symbols-sharp" aria-hidden="true">{icon}</span>
      </button>
      {bubble}
    </span>
  );
}
