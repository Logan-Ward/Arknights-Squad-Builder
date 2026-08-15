import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { operators as operatorsApi, stages as stagesApi } from '../api';
import { gameIdToNum } from '../lib/localSquads';
import type { Operator, Stage } from '../types';
import OperatorCard from '../components/OperatorCard';

const MAP_IMG_BASE = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/map';

export default function SharedSquadPage() {
  const [searchParams] = useSearchParams();
  const squadName = searchParams.get('name') ?? 'Shared Squad';
  const nums = searchParams.get('ops')?.split(',').map(Number).filter(Boolean) ?? [];
  const stageCode = searchParams.get('stage') ?? '';

  const [operators, setOperators] = useState<Operator[]>([]);
  const [stage, setStage] = useState<Stage | null>(null);
  const [mapImgFailed, setMapImgFailed] = useState(false);

  useEffect(() => {
    if (nums.length) {
      operatorsApi.byNums(nums).then((ops) => {
        const indexed = Object.fromEntries(ops.map((op) => [gameIdToNum(op.gameId), op]));
        setOperators(nums.map((n) => indexed[n]).filter(Boolean) as Operator[]);
      });
    }
  }, [searchParams]);

  useEffect(() => {
    if (stageCode) stagesApi.get(stageCode).then(setStage).catch(() => null);
  }, [stageCode]);

  if (!nums.length) {
    return (
      <div className="shared-page">
        <h2>Invalid share link</h2>
        <Link to="/">Go home</Link>
      </div>
    );
  }

  return (
    <div className="shared-page">
      {stage ? (
        <div className="shared-challenge">
          <div className="shared-challenge-header">
            <div className="shared-challenge-text">
              <p className="eyebrow">Challenge</p>
              <h2>{squadName}</h2>
              <div className="shared-stage-block">
                <span className="shared-stage-code data-value">{stage.code}</span>
                <span className="shared-stage-name">{stage.name}</span>
                <span className="shared-stage-meta"><span className="data-value">{stage.apCost}</span> Sanity</span>
              </div>
            </div>
            {!mapImgFailed && (
              <img
                src={`${MAP_IMG_BASE}/${stage.stageId}.png`}
                alt={`Map for ${stage.code}`}
                className="shared-stage-map"
                onError={() => setMapImgFailed(true)}
              />
            )}
          </div>
        </div>
      ) : (
        <>
          <p className="eyebrow">Challenge</p>
          <h2>{squadName}</h2>
        </>
      )}

      <div className="shared-operator-grid">
        {operators.map((op) => (
          <OperatorCard key={op.gameId} operator={op} />
        ))}
      </div>

      <div className="shared-actions">
        <Link to="/builder" className="btn btn-primary">Build Your Own</Link>
      </div>
    </div>
  );
}
