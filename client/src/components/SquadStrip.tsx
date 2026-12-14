import type { ReactNode } from 'react';

/** One slot in the strip: what to draw in it, and whether it's unusable. */
export interface StripCell {
  /** Usually an <img> avatar or a class icon; omit for an empty slot. */
  content?: ReactNode;
  /** Beyond the team size: drawn dimmed, like the grid's Disabled slots. */
  disabled?: boolean;
}

interface Props {
  cells: StripCell[];
  /** Short visible tally, e.g. "4/12". */
  count: string;
  /** Accessible name for the whole strip, e.g. "Squad: 4 of 12 filled". */
  label: string;
  /** Slot to highlight as the target of the next pick, if any. */
  activeIndex?: number | null;
  /** Called on tap; typically scrolls back up to the full squad grid. */
  onClick: () => void;
}

/**
 * Compact, sticky summary of a builder's slots for phone widths: one small
 * cell per slot plus a tally. It sits at the top of the operator panel and
 * stays pinned while the picker scrolls, so a pick visibly lands (and, where a
 * slot is selected, it's clear which one) without scrolling back up. Hidden
 * above 600px by CSS (.squad-strip), where the grid and picker are visible
 * together.
 *
 * @example
 *   <SquadStrip
 *     cells={ops.map((op) => ({ content: op && <img src={op.imageUrl} alt="" /> }))}
 *     count="4/12"
 *     label="Squad: 4 of 12 filled"
 *     onClick={() => panelRef.current?.scrollIntoView()}
 *   />
 */
export default function SquadStrip({ cells, count, label, activeIndex, onClick }: Props) {
  return (
    <button
      type="button"
      className="squad-strip"
      onClick={onClick}
      aria-label={`${label}. Go to squad`}
    >
      <span className="squad-strip-slots" aria-hidden="true">
        {cells.map((cell, i) => (
          <span
            key={i}
            className={[
              'squad-strip-slot',
              cell.disabled ? 'squad-strip-slot-disabled' : '',
              activeIndex === i ? 'squad-strip-slot-active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {cell.content}
          </span>
        ))}
      </span>
      <span className="squad-strip-count data-value" aria-hidden="true">
        {count}
      </span>
    </button>
  );
}
