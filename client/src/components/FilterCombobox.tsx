import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, RefObject } from 'react';
import { createPortal } from 'react-dom';

const MAX_LIST_HEIGHT = 260;
const LIST_GAP = 4;
const VIEWPORT_MARGIN = 8;

export interface ComboboxOption {
  value: string;
  label: string;
}

interface Props {
  /** Selected option's value; '' means none. */
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  /** Label of the '' choice, shown whenever nothing is selected. */
  allLabel: string;
  /** Accessible name; not rendered, so a form field still needs its own visible label. */
  label: string;
  /** 'filter' is a compact filter-bar control; 'field' fills a .slot-field form row. */
  variant?: 'filter' | 'field';
}

/**
 * A dropdown that can be typed into to narrow its list.
 *
 * Usage:
 *   <FilterCombobox value={artist} onChange={setArtist} options={artists}
 *     allLabel="All Artists" label="Artist" />
 *
 * Typing alone never changes the value: an option has to be picked (click or
 * Enter), and leaving the field restores the current selection's label.
 * Emptying the text does reset it to ''.
 */
export default function FilterCombobox({
  value,
  onChange,
  options,
  allLabel,
  label,
  variant = 'filter',
}: Props) {
  const [open, setOpen] = useState(false);
  // null until the user types, so the field shows the selection's label and
  // the list shows every option.
  const [query, setQuery] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-${index}`;

  // A value missing from the options (still loading, say) shows as itself, so
  // it can't pass for an empty selection.
  const selectedLabel = options.find((o) => o.value === value)?.label ?? value;
  const allOptions = [{ value: '', label: allLabel }, ...options];
  const visibleOptions = query?.trim() ? narrowOptions(options, query) : allOptions;

  const listStyle = useListPosition(open, inputRef, listRef);
  const listShown = open && listStyle !== null;

  useEffect(() => {
    if (!listShown) return;
    document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [listShown, activeIndex, listId]);

  // Focus stays in the field after a keyboard pick or Escape; selecting the
  // text lets the next keystroke start a new search instead of appending.
  useEffect(() => {
    if (!open && document.activeElement === inputRef.current) inputRef.current?.select();
  }, [open, selectedLabel]);

  const openList = () => {
    if (open) return;
    setActiveIndex(
      Math.max(
        0,
        allOptions.findIndex((o) => o.value === value),
      ),
    );
    setOpen(true);
  };

  const closeList = () => {
    setOpen(false);
    setQuery(null);
  };

  const pick = (option: ComboboxOption) => {
    onChange(option.value);
    closeList();
  };

  const handleType = (text: string) => {
    setQuery(text);
    setActiveIndex(0);
    setOpen(true);
    if (text === '' && value) onChange('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Enter and arrows belong to the IME while it's composing (artist names
    // can be Japanese or Chinese).
    if (e.nativeEvent.isComposing) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        openList();
        return;
      }
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((i) =>
        Math.min(Math.max(i + step, 0), Math.max(visibleOptions.length - 1, 0)),
      );
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      const active = visibleOptions[activeIndex];
      if (active) pick(active);
    } else if (e.key === 'Escape' && open) {
      closeList();
    }
  };

  return (
    <div className={`filter-combobox filter-combobox-${variant}`}>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={listShown}
        aria-controls={listShown ? listId : undefined}
        aria-activedescendant={
          listShown && visibleOptions[activeIndex] ? optionId(activeIndex) : undefined
        }
        autoComplete="off"
        spellCheck={false}
        className={variant === 'field' ? 'slot-select' : 'filter-select'}
        placeholder={allLabel}
        value={query ?? selectedLabel}
        onChange={(e) => handleType(e.target.value)}
        onClick={() => {
          openList();
          if (query === null) inputRef.current?.select();
        }}
        onBlur={closeList}
        onKeyDown={handleKeyDown}
      />
      {listShown &&
        createPortal(
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={label}
            className="filter-dropdown"
            style={listStyle}
            // Keeps focus in the input, whose blur would close the list before
            // a click (or a scrollbar drag) could land.
            onMouseDown={(e) => e.preventDefault()}
          >
            {visibleOptions.map((option, i) => (
              <li
                key={option.value}
                id={optionId(i)}
                role="option"
                aria-selected={option.value === value}
                className={i === activeIndex ? 'active' : undefined}
                onMouseMove={() => setActiveIndex(i)}
                onClick={() => {
                  pick(option);
                  // Dismisses the on-screen keyboard on touch devices.
                  inputRef.current?.blur();
                }}
              >
                {option.label}
              </li>
            ))}
            {visibleOptions.length === 0 && (
              <li
                role="option"
                aria-selected={false}
                aria-disabled
                className="filter-dropdown-empty"
              >
                No matches
              </li>
            )}
          </ul>,
          document.body,
        )}
    </div>
  );
}

/** Options containing `query`, those starting with it first so Enter picks the likeliest one. */
function narrowOptions(options: ComboboxOption[], query: string): ComboboxOption[] {
  const q = query.trim().toLowerCase();
  const matches = options.filter((o) => o.label.toLowerCase().includes(q));
  const startsWithQuery = (o: ComboboxOption) => o.label.toLowerCase().startsWith(q);
  return [...matches.filter(startsWithQuery), ...matches.filter((o) => !startsWithQuery(o))];
}

/**
 * Fixed-position style that keeps the list attached to its input, or null
 * while closed. The list is portaled to <body> because the
 * clip-path on the panels holding it would cut off anything overflowing them. Opens upward when there's
 * too little room below, counting an on-screen keyboard as lost room.
 */
function useListPosition(
  open: boolean,
  inputRef: RefObject<HTMLInputElement | null>,
  listRef: RefObject<HTMLUListElement | null>,
): CSSProperties | null {
  const [style, setStyle] = useState<CSSProperties | null>(null);

  useLayoutEffect(() => {
    if (!open) return;

    const reposition = () => {
      const rect = inputRef.current?.getBoundingClientRect();
      if (!rect) return;
      const viewport = window.visualViewport;
      const viewTop = viewport?.offsetTop ?? 0;
      const viewBottom = viewTop + (viewport?.height ?? window.innerHeight);
      const roomBelow = viewBottom - rect.bottom - LIST_GAP - VIEWPORT_MARGIN;
      const roomAbove = rect.top - viewTop - LIST_GAP - VIEWPORT_MARGIN;
      const openUp = roomBelow < MAX_LIST_HEIGHT && roomAbove > roomBelow;

      setStyle({
        left: rect.left,
        width: rect.width,
        maxHeight: Math.max(0, Math.min(MAX_LIST_HEIGHT, openUp ? roomAbove : roomBelow)),
        ...(openUp
          ? { bottom: window.innerHeight - rect.top + LIST_GAP }
          : { top: rect.bottom + LIST_GAP }),
      });
    };
    const handleScroll = (e: Event) => {
      // Scrolling the list itself doesn't move the input.
      if (e.target !== listRef.current) reposition();
    };

    reposition();
    // Capture phase, because scroll events from .main-content don't bubble.
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', reposition);
    window.visualViewport?.addEventListener('resize', reposition);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', reposition);
      window.visualViewport?.removeEventListener('resize', reposition);
      setStyle(null);
    };
  }, [open, inputRef, listRef]);

  return style;
}
