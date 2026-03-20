import Link from 'next/link';
import { LeaderboardData } from '@/types';

export default function Leaderboard({ data }: { data: LeaderboardData }) {
  const { rankings, lastUpdated } = data;

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div>
      {lastUpdated && (
        <p className="text-xs text-gray-400 mb-4">
          Scores last updated: {new Date(lastUpdated).toLocaleString()}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="pb-3 pr-4">Rank</th>
              <th className="pb-3 pr-4">Name</th>
              <th className="pb-3 pr-4 text-right">Points</th>
              <th className="pb-3 pr-4 text-right">Correct</th>
              <th className="pb-3 text-right">Possible Left</th>
            </tr>
          </thead>
          <tbody>
            {rankings.map((p, i) => {
              const hasPicks = p.totalPicksMade > 0;
              const isComplete = p.totalPicksMade === 63;

              return (
                <tr
                  key={p.name}
                  className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                    !hasPicks ? 'opacity-50' : ''
                  }`}
                >
                  <td className="py-4 pr-4 font-mono text-gray-400">
                    {medals[i] ?? `${i + 1}`}
                  </td>
                  <td className="py-4 pr-4">
                    <Link
                      href={`/bracket/${p.name.toLowerCase()}`}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      {p.name}
                    </Link>
                    {!hasPicks && (
                      <span className="ml-2 text-xs text-gray-400">(no picks yet)</span>
                    )}
                    {hasPicks && !isComplete && (
                      <span className="ml-2 text-xs text-amber-500">
                        ({p.totalPicksMade}/63 picks)
                      </span>
                    )}
                  </td>
                  <td className="py-4 pr-4 text-right font-bold text-lg">
                    {p.totalScore}
                  </td>
                  <td className="py-4 pr-4 text-right text-gray-600">
                    {p.totalPicks > 0
                      ? `${p.correctPicks}/${p.totalPicks}`
                      : '–'}
                  </td>
                  <td className="py-4 text-right text-green-600 font-medium">
                    +{p.possibleRemaining}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
