import { useCallback } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from '../api/useApiData.js';
import { getJson } from '../api/client.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const load = useCallback(() => getJson<LeaderboardResponse>('/api/leaderboard'), []);
  const { data, loading, error } = useApiData<LeaderboardResponse>(load);

  return <>
    <CapabilityCard title="Leaderboard" description="Compare team point totals." />
    {loading && <p role="status">Loading leaderboard...</p>}
    {error && <p role="alert">Unable to load leaderboard: {error}</p>}
    {!loading && !error && data && data.leaderboard.length === 0 && <p>No leaderboard rankings available.</p>}
    {!loading && !error && data && data.leaderboard.length > 0 && (
      <ol className="list-group list-group-numbered mt-3">
        {data.leaderboard.map((entry) => (
          <li className="list-group-item" key={entry.rank}>
            {entry.teamName}: {entry.totalPoints} points
          </li>
        ))}
      </ol>
    )}
  </>;
}
