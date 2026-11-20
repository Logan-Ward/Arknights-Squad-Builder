import type { Operator } from '../types';

interface Props {
  /** The squad's slots in order; `null`/`undefined` is an empty slot. */
  slots: (Operator | null | undefined)[];
  /** Called on tap — typically scrolls back up to the full squad grid. */
  onClick: () => void;
}

/**
 * Compact, sticky summary of a squad for phone widths: one small avatar per
 * slot plus a filled/total count. It sits at the top of a builder's operator
 * panel and stays pinned while the picker scrolls, so a pick visibly lands
 * without scrolling back up. Hidden above 600px by CSS (.squad-strip), where
 * the squad grid and picker are visible together.
 *
 * @example
 *   <SquadStrip slots={squadOperators} onClick={() => panelRef.current?.scrollIntoView()} />
 */
export default function SquadStrip({ slots, onClick }: Props) {
  const filled = slots.filter(Boolean).length;
  return (
    <button
      type="button"
      className="squad-strip"
      onClick={onClick}
      aria-label={`Squad: ${filled} of ${slots.length} filled. Go to squad`}
    >
      <span className="squad-strip-slots" aria-hidden="true">
        {slots.map((op, i) => (
          <span key={i} className="squad-strip-slot">
            {op?.imageUrl && <img src={op.imageUrl} alt="" />}
          </span>
        ))}
      </span>
      <span className="squad-strip-count data-value" aria-hidden="true">{filled}/{slots.length}</span>
    </button>
  );
}
