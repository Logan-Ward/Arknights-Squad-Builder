import type { OperatorClass, OperatorFilters } from '../types';
import FilterCombobox from './FilterCombobox';
import Icon from './Icon';

const CLASSES: OperatorClass[] = [
  'Vanguard',
  'Guard',
  'Defender',
  'Sniper',
  'Caster',
  'Medic',
  'Supporter',
  'Specialist',
];

interface Props {
  filters: OperatorFilters;
  onChange: (filters: OperatorFilters) => void;
  onEnter?: () => void;
  factionOptions?: { id: string; name: string }[];
  artistOptions?: string[];
  // The challenge builder's picker mixes class/subclass category cards in with
  // individual operator cards — this lets it offer a toggle to hide the category
  // cards. Other pickers (squad builder) don't have category cards, so they omit it.
  showClasses?: boolean;
  onShowClassesChange?: (show: boolean) => void;
}

export default function OperatorFilter({
  filters,
  onChange,
  onEnter,
  factionOptions,
  artistOptions,
  showClasses,
  onShowClassesChange,
}: Props) {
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
          <Icon name="close" />
        </button>
      </div>

      <FilterCombobox
        label="Class"
        allLabel="All Classes"
        value={filters.operatorClass ?? ''}
        onChange={(v) => onChange({ ...filters, operatorClass: v as OperatorClass | '' })}
        options={CLASSES.map((c) => ({ value: c, label: c }))}
      />

      <select
        value={filters.rarity ?? ''}
        onChange={(e) =>
          onChange({ ...filters, rarity: e.target.value ? Number(e.target.value) : '' })
        }
        className="filter-select"
      >
        <option value="">All Rarities</option>
        {[6, 5, 4, 3, 2, 1].map((r) => (
          <option key={r} value={r}>
            {r}*
          </option>
        ))}
      </select>

      {factionOptions && factionOptions.length > 0 && (
        <FilterCombobox
          label="Faction"
          allLabel="All Factions"
          value={filters.faction ?? ''}
          onChange={(v) => onChange({ ...filters, faction: v })}
          options={factionOptions.map((f) => ({ value: f.id, label: f.name }))}
        />
      )}

      {artistOptions && artistOptions.length > 0 && (
        <FilterCombobox
          label="Artist"
          allLabel="All Artists"
          value={filters.artist ?? ''}
          onChange={(v) => onChange({ ...filters, artist: v })}
          options={artistOptions.map((a) => ({ value: a, label: a }))}
        />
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
