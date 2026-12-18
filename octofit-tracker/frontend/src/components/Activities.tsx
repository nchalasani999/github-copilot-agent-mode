import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = {
  _id?: string;
  user: string;
  team: string;
  type: string;
  minutes: number;
  points: number;
  occurredAt: string;
};

type ActivityResponse = { activities: Activity[] };

export default function Activities() {
  const load = useCallback((path: string) => getJson<ActivityResponse>(path), []);
  const { data, loading, error } = useApiResource(load, '/api/activities');
  const activities = data?.activities ?? [];

  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      loading={loading}
      error={error}
      empty={activities.length === 0}
      emptyMessage="No activities have been recorded yet."
    >
      <ul className="list-group">
        {activities.map((activity, index) => (
          <li className="list-group-item" key={activity._id ?? `${activity.type}-${index}`}>
            <strong>{activity.type}</strong> · {activity.minutes} minutes · {activity.points} points
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
