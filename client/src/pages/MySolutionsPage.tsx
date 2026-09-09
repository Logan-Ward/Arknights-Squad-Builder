import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { challenges as challengesApi, factions as factionsApi, solutions as solutionsApi } from '../api';
import { getLocalSolutions, saveLocalSolutions, deleteLocalSolution, getLocalChallenges, type LocalSolution } from '../lib/localSquads';
import { useAuth } from '../context/AuthContext';
import type { ChallengeConstraints } from '../types';
import ChallengeConstraintsPills from '../components/ChallengeConstraintsPills';

const AVATAR_BASE = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/avatar';

export default function MySolutionsPage() {
  const { user } = useAuth();
  const [solutions, setSolutions] = useState<LocalSolution[]>([]);
  const [factionNames, setFactionNames] = useState<Record<string, string>>({});
  const [constraintsById, setConstraintsById] = useState<Record<string, ChallengeConstraints>>({});
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const loaded = getLocalSolutions();
    setSolutions(loaded);
    factionsApi.list().then((list) =>
      setFactionNames(Object.fromEntries(list.map((f) => [f.id, f.name])))
    ).catch(() => {});

    // A solution's parent challenge may be one this user created locally, one
    // fetched from the server (received via someone else's share link), or —
    // for a self-contained /challenge/view?d= link — never persisted anywhere,
    // in which case its constraints just can't be recovered.
    const localChallenges = getLocalChallenges();
    const localById = new Map(localChallenges.map((c) => [c.shareId, c]));
    const challengeIds = [...new Set(loaded.map((s) => s.challengeId))];

    Promise.all(challengeIds.map((id) => {
      const local = localById.get(id);
      if (local) return Promise.resolve([id, local.constraints] as const);
      return challengesApi.get(id).then((c) => [id, c.constraints] as const).catch(() => null);
    })).then((results) => {
      const map: Record<string, ChallengeConstraints> = {};
      for (const result of results) {
        if (result) map[result[0]] = result[1];
      }
      setConstraintsById(map);
    });
  }, []);

  const handleDelete = (id: string) => {
    deleteLocalSolution(id);
    setSolutions(getLocalSolutions());
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncStatus(null);
    try {
      const { synced } = await solutionsApi.sync(solutions);
      setSyncStatus(`Synced ${synced} solution${synced !== 1 ? 's' : ''} to your account.`);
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
      const serverSolutions = await solutionsApi.my();
      const local: LocalSolution[] = serverSolutions.map((s) => ({
        id: s._id,
        challengeId: s.challengeId,
        name: s.name,
        operators: s.operators,
        stage: s.stage,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      }));
      saveLocalSolutions(local);
      setSolutions(local);
      setSyncStatus(`Loaded ${local.length} solution${local.length !== 1 ? 's' : ''} from your account.`);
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
          <h2>My Solutions</h2>
        </div>
        <div className="my-squads-header-actions">
          {user && (
            <>
              <button className="btn btn-secondary" onClick={handleSync} disabled={syncing || !solutions.length}>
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

      {solutions.length === 0 ? (
        <p>No solutions saved.</p>
      ) : (
        <div className="squads-list">
          {solutions.map((solution) => (
            <div key={solution.id} className="squad-card">
              <div className="squad-card-top">
                <div className="squad-card-meta">
                  <strong className="squad-card-name">{solution.name}</strong>
                  {solution.stage && <span className="squad-stage">{solution.stage}</span>}
                </div>
                <div className="squad-row-actions">
                  <Link to={`/challenge/${solution.challengeId}`} state={{ editing: true, solutionId: solution.id }} className="btn btn-secondary">Edit</Link>
                  <button className="btn btn-danger" onClick={() => handleDelete(solution.id)}>Delete</button>
                </div>
              </div>
              {constraintsById[solution.challengeId] && (
                <ChallengeConstraintsPills constraints={constraintsById[solution.challengeId]} factionNames={factionNames} />
              )}
              <div className="squad-card-avatars">
                {solution.operators.length > 0 ? (
                  solution.operators.map((gameId) => (
                    <div key={gameId} className="slot-avatar-wrap">
                      <img
                        src={`${AVATAR_BASE}/${gameId}.png`}
                        alt={gameId}
                        className="squad-avatar-thumb"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                      />
                      <span className="slot-rarity-label" style={{ visibility: 'hidden' }}>6*</span>
                    </div>
                  ))
                ) : (
                  <div className="slot-avatar-wrap" style={{ visibility: 'hidden' }}>
                    <div className="squad-avatar-thumb" />
                    <span className="slot-rarity-label">6*</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
