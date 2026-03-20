'use client';

import { useState } from 'react';
import { Results, TournamentGame } from '@/types';
import { useRouter } from 'next/navigation';

interface Props {
  games: TournamentGame[];
  espnResults: Results;
  overrides: Results;
}

export default function AdminResultsForm({ games, espnResults, overrides }: Props) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [pendingOverrides, setPendingOverrides] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  // Only show games that ESPN has results for, or have an override
  const decidedGames = games.filter(
    (g) => espnResults[g.id] || overrides[g.id] || pendingOverrides[g.id]
  );

  async function handleSave(gameId: string) {
    const winnerName = pendingOverrides[gameId];
    if (!winnerName || !password) return;

    setSaving((s) => ({ ...s, [gameId]: true }));
    try {
      const res = await fetch('/api/admin/results', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${password}`,
        },
        body: JSON.stringify({ gameId, winnerName }),
      });
      if (res.ok) {
        setSaved((s) => ({ ...s, [gameId]: true }));
        router.refresh();
      }
    } finally {
      setSaving((s) => ({ ...s, [gameId]: false }));
    }
  }

  const roundOrder = ['Round of 64', 'Round of 32', 'Sweet 16', 'Elite 8', 'Final Four', 'Championship'];

  const groupedByRound = roundOrder.map((round) => ({
    round,
    games: decidedGames.filter((g) => g.round === round),
  })).filter((g) => g.games.length > 0);

  return (
    <div>
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
        <label className="block text-xs font-medium text-gray-600 mb-1">Admin Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Required to save overrides"
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
        />
      </div>

      {decidedGames.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-center text-gray-500 text-sm">
          No completed games yet. Scores will appear here once ESPN reports results.
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByRound.map(({ round, games: roundGames }) => (
            <div key={round}>
              <h3 className="font-semibold text-gray-700 text-sm mb-2">{round}</h3>
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
                {roundGames.map((game) => {
                  const espnWinner = espnResults[game.id];
                  const override = overrides[game.id];
                  const effectiveWinner = override ?? espnWinner;
                  const pendingVal = pendingOverrides[game.id] ?? '';

                  return (
                    <div key={game.id} className="px-4 py-3 flex items-center gap-4 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-gray-400 font-mono">{game.id}</div>
                        <div className="text-sm font-medium text-gray-700 truncate">
                          {game.slotA.replace('Winner of ', '').replace(/r\d+_\w+_/, '')} vs{' '}
                          {game.slotB.replace('Winner of ', '').replace(/r\d+_\w+_/, '')}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {espnWinner && (
                          <span className="text-xs text-gray-500">
                            ESPN: <span className="font-medium text-gray-800">{espnWinner}</span>
                          </span>
                        )}
                        {override && (
                          <span className="text-xs bg-orange-50 border border-orange-200 text-orange-700 rounded px-2 py-0.5">
                            Override: {override}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder={effectiveWinner ?? 'Override winner'}
                          value={pendingVal}
                          onChange={(e) =>
                            setPendingOverrides((p) => ({ ...p, [game.id]: e.target.value }))
                          }
                          className="border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 w-44"
                        />
                        <button
                          onClick={() => handleSave(game.id)}
                          disabled={!pendingVal || !password || saving[game.id]}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white text-xs rounded transition-colors"
                        >
                          {saving[game.id] ? '…' : saved[game.id] ? 'Saved ✓' : 'Save'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
