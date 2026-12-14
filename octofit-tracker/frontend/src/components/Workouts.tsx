import { useCallback } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from '../api/useApiData.js';
import { getJson } from '../api/client.js';

type Workout = { title: string; reason: string; minutes?: number; difficulty?: string };
type WorkoutResponse = { suggestions: Workout[] };

export default function Workouts() {
  const userEmail = 'mona@example.com';
  const path = `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`;
  const load = useCallback(() => getJson<WorkoutResponse>(path), [path]);
  const { data, loading, error } = useApiData<WorkoutResponse>(load);

  return <>
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." />
    {loading && <p role="status">Loading workout suggestions...</p>}
    {error && <p role="alert">Unable to load workout suggestions: {error}</p>}
    {!loading && !error && data && data.suggestions.length === 0 && <p>No workout suggestions available.</p>}
    {!loading && !error && data && data.suggestions.length > 0 && (
      <ul className="list-group mt-3">
        {data.suggestions.map((workout, index) => (
          <li className="list-group-item" key={`${workout.title}-${index}`}>
            <strong>{workout.title}</strong>: {workout.reason}
            {workout.minutes ? ` (${workout.minutes} minutes)` : ''}
          </li>
        ))}
      </ul>
    )}
  </>;
}
