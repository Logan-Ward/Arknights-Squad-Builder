import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  label: string;
  icon?: string;
  className?: string;
}

const BUBBLE_MAX_WIDTH = 220;
const BUBBLE_MARGIN = 8;
const BUBBLE_GAP = 6;

// Visible = hovering OR focused OR locked. Hover/focus show it transiently;
// a click toggles "locked", which keeps it open even after the mouse leaves —
// only losing focus (blur) clears the lock, matching a tap on touch devices
// where hover never fires.
//
// The bubble itself is portaled to <body> and positioned in fixed (viewport)
// coordinates instead of living inside .info-tooltip — several triggers (slot
// corners, the builder panels) sit inside clip-path'd containers, which hard-
// clip any absolutely-positioned descendant that would otherwise overflow the
// shape.
export default function InfoTooltip({ label, icon = 'info', className }: Props) {
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [locked, setLocked] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; above: boolean } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const visible = hovering || focused || locked;

  useLayoutEffect(() => {
    if (!visible) return;
    const reposition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const above = window.innerHeight - rect.bottom < 120 && rect.top > 120;
      const left = Math.min(Math.max(rect.left, BUBBLE_MARGIN), window.innerWidth - BUBBLE_MAX_WIDTH - BUBBLE_MARGIN);
      const top = above ? rect.top - BUBBLE_GAP : rect.bottom + BUBBLE_GAP;
      setCoords({ top, left, above });
    };
    reposition();
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    return () => {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
    };
  }, [visible]);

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
      {visible && coords && createPortal(
        <span
          className="info-tooltip-bubble info-tooltip-bubble-open"
          style={{ top: coords.top, left: coords.left, transform: coords.above ? 'translateY(-100%)' : undefined }}
          role="tooltip"
        >
          {label}
        </span>,
        document.body
      )}
    </span>
  );
}
