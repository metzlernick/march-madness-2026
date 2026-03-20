'use client';

import { useCallback, useRef, useState } from 'react';
import { BracketPicks, ParticipantName, PARTICIPANTS, Region, Team, TournamentGame } from '@/types';
import { REGIONS } from '@/lib/bracket-structure';

interface Props {
  teams: Team[];
  games: TournamentGame[];
  initialPicks: Record<ParticipantName, BracketPicks>;
}

const REGION_ROUNDS = [
  { label: 'R64', gameIds: (r: string) => [
    `r64_${r}_1v16`, `r64_${r}_8v9`, `r64_${r}_5v12`, `r64_${r}_4v13`,
    `r64_${r}_6v11`, `r64_${r}_3v14`, `r64_${r}_7v10`, `r64_${r}_2v15`,
  ]},
  { label: 'R32', gameIds: (r: string) => [`r32_${r}_g1`, `r32_${r}_g2`, `r32_${r}_g3`, `r32_${r}_g4`] },
  { label: 'S16', gameIds: (r: string) => [`s16_${r}_g1`, `s16_${r}_g2`] },
  { label: 'E8',  gameIds: (r: string) => [`e8_${r}_g1`] },
];

const FF_GAMES = [
  { id: 'ff_east_vs_west',     label: 'East vs West' },
  { id: 'ff_south_vs_midwest', label: 'South vs Midwest' },
  { id: 'champ',               label: 'Champion' },
];

// Get the two team options for a given game based on current picks
function getTeamOptions(
  gameId: string,
  games: TournamentGame[],
  picks: BracketPicks
): string[] {
  const game = games.find((g) => g.id === gameId);
  if (!game) return [];

  const resolveSlot = (slot: string): string | null => {
    if (!slot.startsWith('Winner of ')) return slot;
    const priorId = slot.replace('Winner of ', '');
    return picks[priorId] ?? null;
  };

  const a = resolveSlot(game.slotA);
  const b = resolveSlot(game.slotB);
  return [a, b].filter((t): t is string => t !== null);
}

function GamePicker({
  gameId,
  label,
  games,
  picks,
  onPick,
}: {
  gameId: string;
  label?: string;
  games: TournamentGame[];
  picks: BracketPicks;
  onPick: (gameId: string, team: string) => void;
}) {
  const options = getTeamOptions(gameId, games, picks);
  const current = picks[gameId];

  if (options.length === 0) {
    return (
      <div className="text-[11px] text-gray-400 italic border border-dashed border-gray-200 rounded px-2 py-1">
        {label ?? '–'} (enter upstream picks first)
      </div>
    );
  }

  return (
    <div>
      {label && <div className="text-[10px] text-gray-400 mb-0.5">{label}</div>}
      <div className="flex gap-1 flex-wrap">
        {options.map((team) => (
          <button
            key={team}
            onClick={() => onPick(gameId, team)}
            className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
              current === team
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white border-gray-300 text-gray-700 hover:border-blue-400 hover:text-blue-700'
            }`}
          >
            {team}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AdminPicksForm({ teams, games, initialPicks }: Props) {
  const [selectedParticipant, setSelectedParticipant] = useState<ParticipantName>('Greg');
  const [allPicks, setAllPicks] = useState<Record<ParticipantName, BracketPicks>>(initialPicks);
  const [password, setPassword] = useState('');
  const [saveStatus, setSaveStatus] = useState<Record<string, 'saving' | 'saved' | 'error'>>({});
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const picks = allPicks[selectedParticipant] ?? {};
  const pickCount = Object.keys(picks).length;

  const savePick = useCallback(
    async (gameId: string, teamName: string) => {
      if (!password) return;
      setSaveStatus((s) => ({ ...s, [gameId]: 'saving' }));
      try {
        const res = await fetch('/api/admin/picks', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${password}`,
          },
          body: JSON.stringify({
            participantName: selectedParticipant,
            gameId,
            teamName,
          }),
        });
        setSaveStatus((s) => ({ ...s, [gameId]: res.ok ? 'saved' : 'error' }));
      } catch {
        setSaveStatus((s) => ({ ...s, [gameId]: 'error' }));
      }
    },
    [password, selectedParticipant]
  );

  function handlePick(gameId: string, team: string) {
    // Update local state immediately
    setAllPicks((prev) => ({
      ...prev,
      [selectedParticipant]: { ...prev[selectedParticipant], [gameId]: team },
    }));

    // Debounce the save
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => savePick(gameId, team), 400);
  }

  return (
    <div>
      {/* Password + participant selector */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Admin Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Required to save"
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Participant</label>
          <div className="flex gap-2 flex-wrap">
            {PARTICIPANTS.map((name) => {
              const count = Object.keys(allPicks[name] ?? {}).length;
              return (
                <button
                  key={name}
                  onClick={() => setSelectedParticipant(name)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                    selectedParticipant === name
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : count === 63
                      ? 'bg-green-50 border-green-300 text-green-800'
                      : 'bg-white border-gray-300 text-gray-700 hover:border-blue-400'
                  }`}
                >
                  {name}
                  <span className={`ml-1 text-xs ${selectedParticipant === name ? 'text-blue-200' : 'text-gray-400'}`}>
                    {count}/63
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {!password && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4 text-sm text-amber-800">
          Enter the admin password above to save picks.
        </div>
      )}

      {/* Pick count */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-gray-800">
          {selectedParticipant}&apos;s Bracket
        </h2>
        <span
          className={`text-sm font-medium ${
            pickCount === 63 ? 'text-green-600' : 'text-gray-500'
          }`}
        >
          {pickCount}/63 picks {pickCount === 63 ? '✓' : ''}
        </span>
      </div>

      {/* Regional picks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {REGIONS.map((region) => {
          const r = region.toLowerCase();
          return (
            <div key={region} className="bg-white border border-gray-200 rounded-xl p-4">
              <h3 className="font-semibold text-gray-700 mb-3 text-sm">{region} Region</h3>
              <div className="grid grid-cols-4 gap-3">
                {REGION_ROUNDS.map(({ label, gameIds }) => (
                  <div key={label}>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">
                      {label}
                    </p>
                    <div className="flex flex-col gap-2">
                      {gameIds(r).map((gid) => (
                        <GamePicker
                          key={gid}
                          gameId={gid}
                          games={games}
                          picks={picks}
                          onPick={handlePick}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Final Four + Championship */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h3 className="font-semibold text-gray-700 mb-3 text-sm">Final Four &amp; Championship</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {FF_GAMES.map(({ id, label }) => (
            <div key={id}>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">
                {label}
              </p>
              <GamePicker gameId={id} games={games} picks={picks} onPick={handlePick} />
            </div>
          ))}
        </div>
      </div>

      {/* Save status indicator */}
      {Object.values(saveStatus).some((s) => s === 'error') && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
          Some picks failed to save. Check your password and try clicking again.
        </div>
      )}
    </div>
  );
}
