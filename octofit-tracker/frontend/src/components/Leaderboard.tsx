import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: Ranking[] };

export default function Leaderboard() {
  const load = useCallback((path: string) => getJson<LeaderboardResponse>(path), []);
  const { data, loading, error } = useApiResource(load, '/api/leaderboard');
  const leaderboard = data?.leaderboard ?? [];

  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      loading={loading}
      error={error}
      empty={leaderboard.length === 0}
      emptyMessage="No leaderboard scores are available yet."
    >
      <ol className="list-group list-group-numbered">
        {leaderboard.map((entry) => (
          <li className="list-group-item" key={`${entry.rank}-${entry.teamName}`}>
            <strong>{entry.teamName}</strong> · {entry.totalPoints} points
          </li>
        ))}
      </ol>
    </CapabilityCard>
  );
}
