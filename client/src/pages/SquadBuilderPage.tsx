import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { operators as operatorsApi, factions as factionsApi } from '../api';
import {
  addLocalSquad,
  updateLocalSquad,
  buildShareUrl,
  getLocalSquads,
  gameIdToNum,
} from '../lib/localSquads';
import type { Operator, OperatorFilters } from '../types';
import BuilderHeader from '../components/BuilderHeader';
import OperatorCard from '../components/OperatorCard';
import OperatorFilter from '../components/OperatorFilter';
import SquadSlot from '../components/SquadSlot';
import StageSelector from '../components/StageSelector';
import SquadStrip from '../components/SquadStrip';
import { copyText } from '../lib/clipboard';

const MAX_SQUAD_SIZE = 12;
const DEFAULT_SQUAD_NAME = 'My Squad';

export default function SquadBuilderPage() {
  const [searchParams] = useSearchParams();
  const [allOperators, setAllOperators] = useState<Operator[]>([]);
  const [factionNames, setFactionNames] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState<OperatorFilters>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [squadIds, setSquadIds] = useState<string[]>([]);
  const [squadName, setSquadName] = useState(DEFAULT_SQUAD_NAME);
  const [stage, setStage] = useState('');
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    operatorsApi
      .list()
      .then(setAllOperators)
      .catch(() => setError('Failed to load operators'));
    factionsApi
      .list()
      .then((list) => setFactionNames(Object.fromEntries(list.map((f) => [f.id, f.name]))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    // Navigating here (e.g. the navbar's plain "Builder" link) while already
    // editing a squad keeps this component mounted — the URL changes but
    // nothing unmounts it, so without an explicit reset the previous squad's
    // state would just sit there under a now-squad-less URL. Covers an
    // invalid/deleted squad id the same way as no id at all.
    setSaved(false);
    setCopied(false);
    setError('');

    const squadId = searchParams.get('squad');
    const existing = squadId ? getLocalSquads().find((s) => s.id === squadId) : undefined;
    if (existing) {
      setEditingId(squadId);
      setSquadIds(existing.operators);
      setSquadName(existing.name);
      setStage(existing.stage ?? '');
      return;
    }

    // A share link (buildShareUrl) prefills a new, unsaved squad — saving it
    // adds a copy to the recipient's own local squads.
    setEditingId(null);
    setSquadIds([]);
    setSquadName(searchParams.get('name') ?? DEFAULT_SQUAD_NAME);
    setStage(searchParams.get('stage') ?? '');

    const nums = searchParams.get('ops')?.split(',').map(Number).filter(Boolean) ?? [];
    if (!nums.length) return;
    let cancelled = false;
    operatorsApi
      .byNums(nums)
      .then((ops) => {
        if (cancelled) return;
        // byNums doesn't preserve request order, so restore the shared squad's order.
        const byNum = new Map(ops.map((op) => [gameIdToNum(op.gameId), op.gameId]));
        setSquadIds(
          nums
            .map((n) => byNum.get(n))
            .filter(Boolean)
            .slice(0, MAX_SQUAD_SIZE) as string[],
        );
      })
      .catch(() => setError('Failed to load the shared squad'));
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const filteredOperators = allOperators.filter((op) => {
    if (filters.operatorClass && op.operatorClass !== filters.operatorClass) return false;
    if (filters.rarity && op.rarity !== filters.rarity) return false;
    if (filters.faction && !op.factions.includes(filters.faction)) return false;
    if (filters.artist && !op.artists.includes(filters.artist)) return false;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const wordStarts = (text: string) =>
        text
          .toLowerCase()
          .split(/\W+/)
          .some((word) => word.startsWith(q));
      const matchesName = op.name.toLowerCase().includes(q);
      const matchesClass = wordStarts(op.operatorClass);
      const matchesFaction = op.factions.some(
        (f) => f.toLowerCase().includes(q) || wordStarts(factionNames[f] ?? ''),
      );
      const matchesArtist = op.artists.some((a) => wordStarts(a));
      if (!matchesName && !matchesClass && !matchesFaction && !matchesArtist) return false;
    }
    if (squadIds.includes(op.gameId)) return false;
    return true;
  });

  const factionOptions = [...new Set(allOperators.flatMap((op) => op.factions))]
    .sort((a, b) => {
      const na = factionNames[a] ?? a;
      const nb = factionNames[b] ?? b;
      return na.localeCompare(nb);
    })
    .map((id) => ({
      id,
      name: factionNames[id] ?? id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    }));

  const artistOptions = [...new Set(allOperators.flatMap((op) => op.artists))].sort((a, b) =>
    a.localeCompare(b),
  );

  const squadOperators = squadIds
    .map((id) => allOperators.find((op) => op.gameId === id))
    .filter(Boolean) as Operator[];

  // Clicking an operator toggles it, so duplicates can't happen through normal
  // use — this only catches a squad loaded with one already baked in (e.g. an
  // edited local record from before this check existed).
  const duplicateError =
    new Set(squadIds).size !== squadIds.length
      ? 'This squad has the same operator more than once — remove the duplicate before saving.'
      : '';

  const resetStatus = () => {
    setSaved(false);
    setCopied(false);
  };

  const toggleOperator = (op: Operator) => {
    setSquadIds((prev) => {
      if (prev.includes(op.gameId)) return prev.filter((id) => id !== op.gameId);
      if (prev.length >= MAX_SQUAD_SIZE) return prev;
      return [...prev, op.gameId];
    });
    resetStatus();
  };

  const removeFromSquad = (gameId: string) => {
    setSquadIds((prev) => prev.filter((id) => id !== gameId));
    resetStatus();
  };

  const currentSquad = () => ({ name: squadName, operators: squadIds, stage: stage || undefined });

  const handleSave = () => {
    if (editingId) {
      updateLocalSquad(editingId, currentSquad());
    } else {
      addLocalSquad(currentSquad());
    }
    setSaved(true);
  };

  const handleCopyLink = () => {
    copyText(buildShareUrl(currentSquad()), () => setCopied(true));
  };

  // SquadStrip's tap target: back up to the full squad grid.
  const squadPanelRef = useRef<HTMLDivElement>(null);

  return (
    <div className="builder-page squad-builder-page">
      <div className="builder-top">
        <div className="builder-panel" ref={squadPanelRef}>
          <BuilderHeader
            eyebrowText={editingId ? 'Editing Squad' : 'New Squad'}
            tooltipLabel={
              editingId
                ? 'Saving will overwrite this squad’s existing save.'
                : 'Saving will create a new squad.'
            }
            countLabel="Squad"
            nameValue={squadName}
            onNameChange={(v) => {
              setSquadName(v);
              resetStatus();
            }}
            namePlaceholder="Squad name"
            onNameFocus={(e) => {
              if (squadName === DEFAULT_SQUAD_NAME) e.target.select();
            }}
            saveLabel={saved ? 'Saved!' : 'Save'}
            saveGhostLabel="Saved!"
            onSave={handleSave}
            saveDisabled={!squadIds.length || !!duplicateError}
            copyLabel={copied ? 'Copied!' : 'Copy Link'}
            copyGhostLabel="Copy Link"
            onCopyLink={handleCopyLink}
            copyDisabled={!squadIds.length}
          />

          <div className="squad-grid">
            {Array.from({ length: MAX_SQUAD_SIZE }).map((_, i) => (
              <SquadSlot
                key={i}
                index={i}
                operator={squadOperators[i]}
                onRemove={
                  squadOperators[i] ? () => removeFromSquad(squadOperators[i].gameId) : undefined
                }
                hideClass
              />
            ))}
          </div>

          {error && <p className="error-msg">{error}</p>}
          {duplicateError && <p className="error-msg">{duplicateError}</p>}
        </div>

        <div className="stage-panel">
          <StageSelector
            value={stage}
            onChange={(code) => {
              setStage(code);
              resetStatus();
            }}
          />
        </div>
      </div>

      <div className="operator-panel">
        <SquadStrip
          cells={Array.from({ length: MAX_SQUAD_SIZE }, (_, i) => ({
            content: squadOperators[i]?.imageUrl && <img src={squadOperators[i].imageUrl} alt="" />,
          }))}
          count={`${squadIds.length}/${MAX_SQUAD_SIZE}`}
          label={`Squad: ${squadIds.length} of ${MAX_SQUAD_SIZE} filled`}
          onClick={() => squadPanelRef.current?.scrollIntoView({ block: 'start' })}
        />
        <OperatorFilter
          filters={filters}
          onChange={setFilters}
          factionOptions={factionOptions}
          artistOptions={artistOptions}
          onEnter={() => {
            const q = filters.search?.trim().toLowerCase() ?? '';
            if (!q) return;
            const match = filteredOperators.find((op) => op.name.toLowerCase() === q);
            if (match && !squadIds.includes(match.gameId)) toggleOperator(match);
          }}
        />
        <div className="operator-grid">
          {squadIds.length >= MAX_SQUAD_SIZE ? (
            <p className="no-results select-slot-tip">
              Squad is full — remove an operator to add another.
            </p>
          ) : (
            <>
              {filteredOperators.map((op) => (
                <OperatorCard
                  key={op.gameId}
                  operator={op}
                  onClick={() => toggleOperator(op)}
                  hideClass
                />
              ))}
              {filteredOperators.length === 0 && (
                <p className="no-results">No operators match your filters.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
