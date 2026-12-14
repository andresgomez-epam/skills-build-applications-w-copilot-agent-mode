import { useCallback } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from '../api/useApiData.js';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot?: string; members: string[] };
type TeamResponse = { teams: Team[] };

export default function Teams() {
  const load = useCallback(() => getJson<TeamResponse>('/api/teams'), []);
  const { data, loading, error } = useApiData<TeamResponse>(load);

  return <>
    <CapabilityCard title="Teams" description="Manage teams and members." />
    {loading && <p role="status">Loading teams...</p>}
    {error && <p role="alert">Unable to load teams: {error}</p>}
    {!loading && !error && data && data.teams.length === 0 && <p>No teams available.</p>}
    {!loading && !error && data && data.teams.length > 0 && (
      <ul className="list-group mt-3">
        {data.teams.map((team, index) => (
          <li className="list-group-item" key={`${team.name}-${index}`}>
            {team.name}{team.mascot ? ` - ${team.mascot}` : ''} ({team.members.length} members)
          </li>
        ))}
      </ul>
    )}
  </>;
}
