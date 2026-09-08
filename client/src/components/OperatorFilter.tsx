import type { OperatorClass, OperatorFilters } from '../types';

const CLASSES: OperatorClass[] = [
  'Vanguard', 'Guard', 'Defender', 'Sniper', 'Caster', 'Medic', 'Supporter', 'Specialist',
];

interface Props {
  filters: OperatorFilters;
  onChange: (filters: OperatorFilters) => void;
  onEnter?: () => void;
  showOwnedFilter?: boolean;
  factionOptions?: { id: string; name: string }[];
  artistOptions?: string[];
  // The challenge builder's picker mixes class/subclass category cards in with
  // individual operator cards — this lets it offer a toggle to hide the category
  // cards. Other pickers (squad builder) don't have category cards, so they omit it.
  showClasses?: boolean;
  onShowClassesChange?: (show: boolean) => void;
}

export default function OperatorFilter({ filters, onChange, onEnter, showOwnedFilter, factionOptions, artistOptions, showClasses, onShowClassesChange }: Props) {
  return (
    <div className="operator-filter">
      <div className="filter-search-wrap">
        <input
          type="text"
          placeholder="Search operators..."
          value={filters.search ?? ''}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
          className="filter-search"
        />
        <button
          className="filter-search-clear"
          onClick={() => onChange({ ...filters, search: '' })}
          disabled={!filters.search}
          aria-label="Clear search"
        >
          <span className="material-symbols-sharp" aria-hidden="true">close</span>
        </button>
      </div>

      <select
        value={filters.operatorClass ?? ''}
        onChange={(e) => onChange({ ...filters, operatorClass: e.target.value as OperatorClass | '' })}
        className="filter-select"
      >
        <option value="">All Classes</option>
        {CLASSES.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>

      <select
        value={filters.rarity ?? ''}
        onChange={(e) => onChange({ ...filters, rarity: e.target.value ? Number(e.target.value) : '' })}
        className="filter-select"
      >
        <option value="">All Rarities</option>
        {[6, 5, 4, 3, 2, 1].map((r) => (
          <option key={r} value={r}>{r}*</option>
        ))}
      </select>

      {factionOptions && factionOptions.length > 0 && (
        <select
          value={filters.faction ?? ''}
          onChange={(e) => onChange({ ...filters, faction: e.target.value })}
          className="filter-select"
        >
          <option value="">All Factions</option>
          {factionOptions.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      )}

      {artistOptions && artistOptions.length > 0 && (
        <select
          value={filters.artist ?? ''}
          onChange={(e) => onChange({ ...filters, artist: e.target.value })}
          className="filter-select"
        >
          <option value="">All Artists</option>
          {artistOptions.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      )}

      {showOwnedFilter && (
        <label className="filter-checkbox">
          <input
            type="checkbox"
            checked={filters.ownedOnly ?? false}
            onChange={(e) => onChange({ ...filters, ownedOnly: e.target.checked })}
          />
          Owned only
        </label>
      )}

      {onShowClassesChange && (
        <button
          type="button"
          role="switch"
          aria-checked={showClasses ?? true}
          className="slide-toggle"
          onClick={() => onShowClassesChange(!(showClasses ?? true))}
        >
          <span className="slide-toggle-track">
            <span className="slide-toggle-knob" />
          </span>
          Show classes
        </button>
      )}
    </div>
  );
}
