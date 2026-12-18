import { useCallback } from 'react';
import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { _id?: string; name: string; mascot: string; members: string[] };
type TeamResponse = { teams: Team[] };

export default function Teams() {
  const load = useCallback((path: string) => getJson<TeamResponse>(path), []);
  const { data, loading, error } = useApiResource(load, '/api/teams');
  const teams = data?.teams ?? [];

  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      loading={loading}
      error={error}
      empty={teams.length === 0}
      emptyMessage="No teams have been created yet."
    >
      <ul className="list-group">
        {teams.map((team, index) => (
          <li className="list-group-item" key={team._id ?? `${team.name}-${index}`}>
            <strong>{team.name}</strong> · Mascot: {team.mascot} · {team.members.length} members
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
