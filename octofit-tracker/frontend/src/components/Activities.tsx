import { useCallback } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from '../api/useApiData.js';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes: number; points: number };
type ActivityResponse = { activities: Activity[] };

export default function Activities() {
  const load = useCallback(() => getJson<ActivityResponse>('/api/activities'), []);
  const { data, loading, error } = useApiData<ActivityResponse>(load);

  return <>
    <CapabilityCard title="Activities" description="Track student activity minutes and points." />
    {loading && <p role="status">Loading activities...</p>}
    {error && <p role="alert">Unable to load activities: {error}</p>}
    {!loading && !error && data && data.activities.length === 0 && <p>No activities available.</p>}
    {!loading && !error && data && data.activities.length > 0 && (
      <ul className="list-group mt-3">
        {data.activities.map((activity, index) => (
          <li className="list-group-item" key={`${activity.type}-${index}`}>
            {activity.type} - {activity.minutes} minutes - {activity.points} points
          </li>
        ))}
      </ul>
    )}
  </>;
}
