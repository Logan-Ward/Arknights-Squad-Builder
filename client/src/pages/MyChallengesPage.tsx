import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { challenges as challengesApi, factions as factionsApi } from '../api';
import { getLocalChallenges, saveLocalChallenges, deleteLocalChallenge, buildChallengeUrl, type LocalChallenge } from '../lib/localSquads';
import { useAuth } from '../context/AuthContext';
import SlotCard from '../components/SlotCard';
import ChallengeConstraintsPills from '../components/ChallengeConstraintsPills';

export default function MyChallengesPage() {
  const { user } = useAuth();
  const [challenges, setChallenges] = useState<LocalChallenge[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [factionNames, setFactionNames] = useState<Record<string, string>>({});
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setChallenges(getLocalChallenges());
    factionsApi.list().then((list) =>
      setFactionNames(Object.fromEntries(list.map((f) => [f.id, f.name])))
    ).catch(() => {});
  }, []);

  const handleDelete = (shareId: string) => {
    deleteLocalChallenge(shareId);
    setChallenges(getLocalChallenges());
  };

  const handleCopy = (c: LocalChallenge) => {
    navigator.clipboard.writeText(buildChallengeUrl({ name: c.name, stage: c.stage, constraints: c.constraints }));
    setCopied(c.shareId);
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncStatus(null);
    try {
      const { synced } = await challengesApi.sync(challenges);
      setSyncStatus(`Synced ${synced} challenge${synced !== 1 ? 's' : ''} to your account.`);
    } catch {
      setSyncStatus('Sync failed. Are you logged in?');
    } finally {
      setSyncing(false);
    }
  };

  const handleLoad = async () => {
    setSyncing(true);
    setSyncStatus(null);
    try {
      const serverChallenges = await challengesApi.my();
      const local: LocalChallenge[] = serverChallenges.map((c) => ({
        shareId: c.shareId,
        name: c.name,
        stage: c.stage,
        slotCount: c.constraints.slots.length,
        constraints: c.constraints,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      }));
      saveLocalChallenges(local);
      setChallenges(local);
      setSyncStatus(`Loaded ${local.length} challenge${local.length !== 1 ? 's' : ''} from your account.`);
    } catch {
      setSyncStatus('Failed to load from account.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="my-squads-page">
      <div className="my-squads-header">
        <div>
          <h2>My Challenges</h2>
        </div>
        <div className="my-squads-header-actions">
          {user && (
            <>
              <button className="btn btn-secondary" onClick={handleSync} disabled={syncing || !challenges.length}>
                {syncing ? 'Working…' : 'Sync to account'}
              </button>
              <button className="btn btn-secondary" onClick={handleLoad} disabled={syncing}>
                Load from account
              </button>
            </>
          )}
        </div>
      </div>

      {syncStatus && <p className="sync-status">{syncStatus}</p>}

      {challenges.length === 0 ? (
        <p>No challenges saved.</p>
      ) : (
        <div className="squads-list">
          {challenges.map((c) => {
            // A slot beyond the last constrained one is never actually stored
            // (ChallengeBuilderPage trims trailing unconstrained slots off the
            // saved array) — pad the display back out to the declared squad
            // limit so a free slot still shows its own "Any Operator" icon
            // instead of just not being there.
            const savedSlots = c.constraints?.slots ?? [];
            const totalSlots = Math.max(savedSlots.length, c.constraints?.teamSize ?? 0);
            return (
              <div key={c.shareId} className="squad-card">
                <div className="squad-card-top">
                  <div className="squad-card-meta">
                    <strong className="squad-card-name">{c.name}</strong>
                    {c.stage && <span className="squad-stage">{c.stage}</span>}
                  </div>
                  <div className="squad-row-actions">
                    <Link to={`/challenge/${c.shareId}`} className="btn btn-secondary">Solve</Link>
                    <Link to={`/challenge/create?edit=${c.shareId}`} className="btn btn-secondary">Edit</Link>
                    <button
                      className="btn btn-secondary btn-stable"
                      onClick={() => handleCopy(c)}
                      onBlur={() => setCopied(null)}
                    >
                      <span className="btn-stable-ghost" aria-hidden="true">Copy Link</span>
                      <span>{copied === c.shareId ? 'Copied!' : 'Copy Link'}</span>
                    </button>
                    <button className="btn btn-danger" onClick={() => handleDelete(c.shareId)}>Delete</button>
                  </div>
                </div>
                <ChallengeConstraintsPills constraints={c.constraints} factionNames={factionNames} />

                <div className="squad-card-avatars">
                  {totalSlots > 0 ? (
                    Array.from({ length: totalSlots }, (_, i) => (
                      <SlotCard key={i} slot={savedSlots[i] ?? {}} />
                    ))
                  ) : (
                    <div className="slot-avatar-wrap" style={{ visibility: 'hidden' }}>
                      <div className="slot-avatar-icon" />
                      <span className="slot-rarity-label">6*</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
