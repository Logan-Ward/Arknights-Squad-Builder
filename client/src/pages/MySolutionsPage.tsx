import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { challenges as challengesApi, factions as factionsApi, solutions as solutionsApi } from '../api';
import {
  getLocalSolutions, deleteLocalSolution, markSolutionSynced, isSolutionSynced, getLocalChallenges,
  buildChallengeUrl, buildSolutionUrl, type LocalSolution,
} from '../lib/localSquads';
import { mergeSolutionsFromAccount } from '../lib/solutionSync';
import { useAuth } from '../context/AuthContext';
import type { ChallengeConstraints } from '../types';
import ChallengeConstraintsPills from '../components/ChallengeConstraintsPills';
import SyncUploadButton from '../components/SyncUploadButton';

const AVATAR_BASE = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/avatar';

export default function MySolutionsPage() {
  const { user } = useAuth();
  const [solutions, setSolutions] = useState<LocalSolution[]>([]);
  const [uploading, setUploading] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState<string | null>(null);
  const [factionNames, setFactionNames] = useState<Record<string, string>>({});
  const [constraintsById, setConstraintsById] = useState<Record<string, ChallengeConstraints>>({});
  // Challenge ids the server has, so Copy Link can link them by shareId
  // rather than encoding them (see handleCopy).
  const [serverIds, setServerIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const loaded = getLocalSolutions();
    setSolutions(loaded);
    if (user) {
      // Silent background pull — see MySquadsPage's identical effect.
      mergeSolutionsFromAccount().then(setSolutions).catch(() => {});
    }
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

    // Checks the server even for local challenges: one created while logged
    // in exists in both places, and Copy Link prefers the server copy. The
    // pills still prefer the local copy, which may hold unsynced edits.
    Promise.all(challengeIds.map((id) =>
      challengesApi.get(id)
        .then((c) => ({ id, constraints: localById.get(id)?.constraints ?? c.constraints, onServer: true }))
        .catch(() => {
          const local = localById.get(id);
          return local ? { id, constraints: local.constraints, onServer: false } : null;
        })
    )).then((results) => {
      const map: Record<string, ChallengeConstraints> = {};
      const onServer = new Set<string>();
      for (const result of results) {
        if (!result) continue;
        map[result.id] = result.constraints;
        if (result.onServer) onServer.add(result.id);
      }
      setConstraintsById(map);
      setServerIds(onServer);
    });
  }, [user]);

  // The link needs the parent challenge to be loadable by whoever opens it:
  // a server challenge is linked by shareId, and one only in this browser's
  // storage is encoded into the link itself (as My Challenges' Copy Link
  // does). Constraints having loaded for the challenge (see the effect above)
  // means one of the two is available; a challenge from a /challenge/view?d=
  // link was never stored, so its solutions can't be shared.
  const canShare = (solution: LocalSolution) => Boolean(constraintsById[solution.challengeId]);

  const handleCopy = (solution: LocalSolution) => {
    const local = getLocalChallenges().find((c) => c.shareId === solution.challengeId);
    const challengeUrl = serverIds.has(solution.challengeId) || !local
      ? `${window.location.origin}/challenge/${solution.challengeId}`
      : buildChallengeUrl({ name: local.name, stage: local.stage, constraints: local.constraints });
    navigator.clipboard.writeText(buildSolutionUrl(challengeUrl, solution));
    setCopied(solution.id);
  };

  const handleDelete = (solution: LocalSolution) => {
    deleteLocalSolution(solution.id);
    setSolutions(getLocalSolutions());
    if (user && solution.syncedAt) {
      solutionsApi.remove(solution.id).catch(() => {});
    }
  };

  const handleUpload = async (solution: LocalSolution) => {
    setUploading((prev) => new Set(prev).add(solution.id));
    try {
      await solutionsApi.upsert(solution.id, {
        name: solution.name,
        challengeId: solution.challengeId,
        operators: solution.operators,
        stage: solution.stage,
      });
      markSolutionSynced(solution.id, solution.updatedAt);
      setSolutions(getLocalSolutions());
    } catch {
      // Leave the solution marked unsynced so the upload button stays available to retry.
    } finally {
      setUploading((prev) => { const next = new Set(prev); next.delete(solution.id); return next; });
    }
  };

  return (
    <div className="my-squads-page">
      <div className="my-squads-header">
        <div>
          <h2>My Solutions</h2>
        </div>
      </div>

      {solutions.length === 0 ? (
        <p>No solutions saved.</p>
      ) : (
        <div className="squads-list">
          {solutions.map((solution) => (
            <div key={solution.id} className="squad-card">
              <div className="squad-card-top">
                <div className="squad-card-meta">
                  <strong className="squad-card-name" title={solution.name}>{solution.name}</strong>
                  {solution.stage && <span className="squad-stage">{solution.stage}</span>}
                </div>
                <div className="squad-row-actions">
                  {user && (
                    <SyncUploadButton
                      synced={isSolutionSynced(solution)}
                      uploading={uploading.has(solution.id)}
                      itemLabel="solution"
                      onUpload={() => handleUpload(solution)}
                    />
                  )}
                  <Link to={`/challenge/${solution.challengeId}`} state={{ editing: true, solutionId: solution.id }} className="btn btn-secondary">Edit</Link>
                  <button
                    className="btn btn-secondary btn-stable"
                    onClick={() => handleCopy(solution)}
                    onBlur={() => setCopied(null)}
                    disabled={!canShare(solution)}
                    title={canShare(solution) ? undefined : "This solution's challenge came from a link and wasn't saved, so it can't be shared"}
                  >
                    <span className="btn-stable-ghost" aria-hidden="true">Copy Link</span>
                    <span>{copied === solution.id ? 'Copied!' : 'Copy Link'}</span>
                  </button>
                  <button className="btn btn-danger" onClick={() => handleDelete(solution)}>Delete</button>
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
