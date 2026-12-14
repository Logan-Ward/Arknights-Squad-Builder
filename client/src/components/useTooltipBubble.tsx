import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';

const BUBBLE_MAX_WIDTH = 220;
const BUBBLE_MARGIN = 8;
const BUBBLE_GAP = 6;

// Shared positioning/rendering behind every hover popup in the app (see
// InfoTooltip and SyncUploadButton, its two callers) — the site's one styled
// tooltip, so any new hover text should go through this rather than a native
// `title` attribute, which can't carry the .info-tooltip-bubble chamfered style.
//
// Portaled to <body> and positioned in fixed (viewport) coordinates instead of
// living next to the trigger — several triggers (slot corners, the builder
// panels) sit inside clip-path'd containers, which hard-clip any absolutely-
// positioned descendant that would otherwise overflow the shape.
//
// `visible` is owned by the caller rather than this hook, since different
// triggers show their bubble under different conditions — InfoTooltip adds a
// click-to-lock state on top of hover/focus (for touch, where hover never
// fires) that a plain action button like SyncUploadButton doesn't need.
export function useTooltipBubble<T extends HTMLElement>(label: string, visible: boolean) {
  const [coords, setCoords] = useState<{ top: number; left: number; above: boolean } | null>(null);
  const triggerRef = useRef<T>(null);

  useLayoutEffect(() => {
    if (!visible) return;
    const reposition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const above = window.innerHeight - rect.bottom < 120 && rect.top > 120;
      const left = Math.min(
        Math.max(rect.left, BUBBLE_MARGIN),
        window.innerWidth - BUBBLE_MAX_WIDTH - BUBBLE_MARGIN,
      );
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

  const bubble =
    visible && coords
      ? createPortal(
          <span
            className="info-tooltip-bubble info-tooltip-bubble-open"
            style={{
              top: coords.top,
              left: coords.left,
              transform: coords.above ? 'translateY(-100%)' : undefined,
            }}
            role="tooltip"
          >
            {label}
          </span>,
          document.body,
        )
      : null;

  return { triggerRef: triggerRef as RefObject<T>, bubble };
}
