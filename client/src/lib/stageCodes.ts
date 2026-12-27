import { useEffect, useState } from 'react';
import { stages as stagesApi } from '../api';

/**
 * Display codes (e.g. "1-7") keyed by stageId, for pages that list saved
 * items, which store only the stageId.
 *
 * Usage: `const stageCodes = useStageCodes();` then `stageCodes[squad.stage]`.
 * Empty until the stage list loads, and stays empty if it can't, so callers
 * leave the label out when there's no entry.
 */
export function useStageCodes(): Record<string, string> {
  const [codes, setCodes] = useState<Record<string, string>>({});

  useEffect(() => {
    stagesApi
      .list()
      .then((list) => setCodes(Object.fromEntries(list.map((s) => [s.stageId, s.code]))))
      .catch(() => {});
  }, []);

  return codes;
}
