import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { squads as squadsApi } from '../api';
import {
  getLocalSquads, saveLocalSquads, deleteLocalSquad, buildShareUrl,
  type LocalSquad,
} from '../lib/localSquads';
import { useAuth } from '../context/AuthContext';

const AVATAR_BASE = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/avatar';

export default function MySquadsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [squads, setSquads] = useState<LocalSquad[]>([]);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    setSquads(getLocalSquads());
  }, []);

  const handleDelete = (id: string) => {
    deleteLocalSquad(id);
    setSquads(getLocalSquads());
  };

  const handleCopy = (squad: LocalSquad) => {
    navigator.clipboard.writeText(buildShareUrl(squad));
    setCopied(squad.id);
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncStatus(null);
    try {
      const { synced } = await squadsApi.sync(squads);
      setSyncStatus(`Synced ${synced} squad${synced !== 1 ? 's' : ''} to your account.`);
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
      const serverSquads = await squadsApi.my();
      const local: LocalSquad[] = serverSquads.map((s) => ({
        id: s._id,
        name: s.name,
        operators: s.operators,
        stage: s.stage,
        notes: s.notes,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      }));
      saveLocalSquads(local);
      setSquads(local);
      setSyncStatus(`Loaded ${local.length} squad${local.length !== 1 ? 's' : ''} from your account.`);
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
          <h2>My Squads</h2>
        </div>
        <div className="my-squads-header-actions">
          {user && (
            <>
              <button className="btn btn-secondary" onClick={handleSync} disabled={syncing || !squads.length}>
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

      {squads.length === 0 ? (
        <p>No squads yet. <Link to="/builder">Build one!</Link></p>
      ) : (
        <div className="squads-list">
          {squads.map((squad) => (
            <div key={squad.id} className="squad-card">
              <div className="squad-card-top">
                <div className="squad-card-meta">
                  <strong className="squad-card-name">{squad.name}</strong>
                  {squad.stage && <span className="squad-stage">{squad.stage}</span>}
                </div>
                <div className="squad-row-actions">
                  <button
                    className="btn btn-secondary"
                    onClick={() => navigate(`/my-squads/${squad.id}`)}
                  >
                    View
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => navigate(`/builder?squad=${squad.id}`)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-secondary btn-stable"
                    onClick={() => handleCopy(squad)}
                    onBlur={() => setCopied(null)}
                  >
                    <span className="btn-stable-ghost" aria-hidden="true">Copy Link</span>
                    <span>{copied === squad.id ? 'Copied!' : 'Copy Link'}</span>
                  </button>
                  <button className="btn btn-danger" onClick={() => handleDelete(squad.id)}>
                    Delete
                  </button>
                </div>
              </div>
              <div className="squad-card-avatars-region">
                <div className="squad-card-avatars">
                  {squad.operators.length > 0 ? (
                    squad.operators.map((gameId) => (
                      <div key={gameId} className="slot-avatar-wrap">
                        <img
                          src={`${AVATAR_BASE}/${gameId}.png`}
                          alt={gameId}
                          className="squad-avatar-thumb"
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
