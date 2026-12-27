import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { stages as stagesApi } from '../api';
import type { Stage } from '../types';
import Icon from './Icon';

const MAP_BASE = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/map';

interface Props {
  /** The chosen stage's stageId; codes are shared between stages. */
  value?: string;
  /** Called with the new stageId, or '' when cleared. */
  onChange?: (stageId: string) => void;
  stage?: Stage | null;
  readOnly?: boolean;
}

export default function StageSelector({ value, onChange, stage, readOnly }: Props) {
  const [allStages, setAllStages] = useState<Stage[]>([]);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Stage | null>(null);
  const [mapImgFailed, setMapImgFailed] = useState(false);
  const [dropdownPos, setDropdownPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLUListElement>(null);

  // A caller that already has a resolved Stage (e.g. read-only display) skips this fetch entirely.
  useEffect(() => {
    if (stage !== undefined) return;
    // On failure the list stays empty and the search finds nothing.
    stagesApi.list().then(setAllStages, () => {});
  }, [stage]);

  useEffect(() => {
    if (stage !== undefined) {
      setSelected(stage);
      return;
    }
    if (value && allStages.length) {
      setSelected(allStages.find((s) => s.stageId === value) ?? null);
    } else if (!value) {
      setSelected(null);
    }
  }, [value, allStages, stage]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapRef.current?.contains(target)) return;
      // The dropdown itself is portaled to <body> (see below), so it's not a
      // descendant of wrapRef — without this check, a mousedown anywhere in
      // it (e.g. its scrollbar) would look like an outside click and close
      // the dropdown before a real click on an option ever registers.
      if (dropdownRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // The dropdown is portaled to <body> and positioned in fixed (viewport)
  // coordinates instead of living inside .stage-search-wrap — .stage-panel is
  // clip-path'd, which hard-clips any absolutely-positioned descendant that
  // would otherwise overflow the shape (same issue InfoTooltip solves).
  useLayoutEffect(() => {
    if (!open) return;
    const reposition = () => {
      const rect = searchWrapRef.current?.getBoundingClientRect();
      if (!rect) return;
      setDropdownPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    };
    reposition();
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    return () => {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
    };
  }, [open]);

  const matchRank = (s: Stage, q: string) => {
    const code = s.code.toLowerCase();
    const name = s.name.toLowerCase();
    if (code.startsWith(q)) return 0;
    if (code.includes(q)) return 1;
    if (name.startsWith(q)) return 2;
    if (name.includes(q)) return 3;
    return -1;
  };

  const filtered =
    open && query
      ? allStages
          .map((s) => ({ stage: s, rank: matchRank(s, query.toLowerCase()) }))
          .filter(({ rank }) => rank !== -1)
          .sort((a, b) => a.rank - b.rank)
          .slice(0, 20)
          .map(({ stage }) => stage)
      : [];

  const handleSelect = (stage: Stage) => {
    setSelected(stage);
    setMapImgFailed(false);
    setQuery('');
    setOpen(false);
    onChange?.(stage.stageId);
  };

  const handleClear = () => {
    setSelected(null);
    setQuery('');
    onChange?.('');
  };

  return (
    <div ref={wrapRef} className="stage-section">
      <div className={`stage-display${selected ? '' : ' stage-display-empty'}`}>
        {selected && !mapImgFailed ? (
          <img
            src={`${MAP_BASE}/${selected.stageId}.png`}
            alt={selected.code}
            className="stage-display-map"
            onError={() => setMapImgFailed(true)}
          />
        ) : (
          <div className="stage-display-placeholder" />
        )}
        {selected && (
          <div className="stage-display-info">
            <span className="stage-display-code data-value">{selected.code}</span>
            <span className="stage-display-name">{selected.name}</span>
            <span className="stage-display-meta">
              <span className="data-value">{selected.apCost}</span> Sanity
            </span>
          </div>
        )}
        {selected && !readOnly && (
          <button className="slot-remove" onClick={handleClear} aria-label="Clear stage">
            <Icon name="dangerous" />
          </button>
        )}
      </div>

      {!readOnly && (
        <div className="stage-search-wrap" ref={searchWrapRef}>
          <input
            className="stage-search-input"
            placeholder={allStages.length ? 'Search stages (e.g. 1-7)…' : 'Loading stages…'}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              const q = query.trim().toLowerCase();
              const match = allStages.find(
                (s) => s.code.toLowerCase() === q || s.name.toLowerCase() === q,
              );
              if (match) handleSelect(match);
            }}
            disabled={!allStages.length}
          />
          <button
            className="filter-search-clear"
            onClick={() => {
              setQuery('');
              setOpen(false);
            }}
            disabled={!query}
            aria-label="Clear search"
          >
            <Icon name="close" />
          </button>
          {open &&
            filtered.length > 0 &&
            dropdownPos &&
            createPortal(
              <ul
                ref={dropdownRef}
                className="stage-dropdown"
                style={{ top: dropdownPos.top, left: dropdownPos.left, width: dropdownPos.width }}
              >
                {filtered.map((s) => (
                  <li key={s.stageId} onMouseDown={() => handleSelect(s)}>
                    <span className="stage-dd-code data-value">{s.code}</span>
                    <span className="stage-dd-name">{s.name}</span>
                  </li>
                ))}
              </ul>,
              document.body,
            )}
        </div>
      )}
    </div>
  );
}
