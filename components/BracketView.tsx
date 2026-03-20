import { BracketPicks, Region, Results, TournamentGame } from '@/types';
import { REGIONS } from '@/lib/bracket-structure';

interface Props {
  participantName: string;
  picks: BracketPicks;
  results: Results;
  games: TournamentGame[];
}

type PickStatus = 'correct' | 'incorrect' | 'pending' | 'no-pick';

function getStatus(gameId: string, picks: BracketPicks, results: Results): PickStatus {
  const pick = picks[gameId];
  const result = results[gameId];
  if (!pick) return 'no-pick';
  if (!result) return 'pending';
  return pick === result ? 'correct' : 'incorrect';
}

function statusClass(status: PickStatus): string {
  switch (status) {
    case 'correct':   return 'bg-green-50 border-green-300 text-green-800';
    case 'incorrect': return 'bg-red-50 border-red-300 text-red-500 line-through';
    case 'pending':   return 'bg-blue-50 border-blue-200 text-blue-800';
    case 'no-pick':   return 'bg-gray-50 border-gray-200 text-gray-400 italic';
  }
}

function PickCell({
  gameId,
  picks,
  results,
  label,
}: {
  gameId: string;
  picks: BracketPicks;
  results: Results;
  label?: string;
}) {
  const pick = picks[gameId] ?? '—';
  const result = results[gameId];
  const status = getStatus(gameId, picks, results);

  return (
    <div className={`border rounded px-2 py-1 text-xs ${statusClass(status)}`}>
      {label && <span className="text-gray-400 mr-1">{label}:</span>}
      <span className="font-medium">{pick}</span>
      {status === 'incorrect' && result && (
        <span className="ml-1 text-green-600 no-underline" style={{ textDecoration: 'none' }}>
          ({result})
        </span>
      )}
    </div>
  );
}

function RegionSection({
  region,
  games,
  picks,
  results,
}: {
  region: Region;
  games: TournamentGame[];
  picks: BracketPicks;
  results: Results;
}) {
  const r = region.toLowerCase();

  const rounds = [
    {
      label: 'R64',
      ids: [
        `r64_${r}_1v16`, `r64_${r}_8v9`, `r64_${r}_5v12`, `r64_${r}_4v13`,
        `r64_${r}_6v11`, `r64_${r}_3v14`, `r64_${r}_7v10`, `r64_${r}_2v15`,
      ],
    },
    {
      label: 'R32',
      ids: [`r32_${r}_g1`, `r32_${r}_g2`, `r32_${r}_g3`, `r32_${r}_g4`],
    },
    {
      label: 'S16',
      ids: [`s16_${r}_g1`, `s16_${r}_g2`],
    },
    {
      label: 'E8',
      ids: [`e8_${r}_g1`],
    },
  ];

  const regionGames = games.filter((g) => g.region === region);

  // Count correct for this region
  let correct = 0;
  let total = 0;
  for (const round of rounds) {
    for (const id of round.ids) {
      if (results[id]) {
        total++;
        if (picks[id] === results[id]) correct++;
      }
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-gray-800">{region} Region</h3>
        {total > 0 && (
          <span className="text-xs text-gray-500">
            {correct}/{total} correct
          </span>
        )}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {rounds.map(({ label, ids }) => (
          <div key={label}>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">
              {label}
            </p>
            <div className="flex flex-col gap-1">
              {ids.map((id) => {
                const game = regionGames.find((g) => g.id === id);
                // Show seed matchup as sublabel for R64
                const sublabel =
                  label === 'R64' && game
                    ? game.slotA.split(' ')[0] // short team name
                    : undefined;
                return (
                  <PickCell
                    key={id}
                    gameId={id}
                    picks={picks}
                    results={results}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BracketView({ participantName, picks, results, games }: Props) {
  // Compute overall score
  let totalScore = 0;
  let totalDecided = 0;
  for (const [gameId, winner] of Object.entries(results)) {
    totalDecided++;
    if (picks[gameId] === winner) totalScore++;
  }
  const totalPicksMade = Object.keys(picks).length;

  return (
    <div>
      {/* Score banner */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">{participantName}&apos;s Bracket</h2>
          <p className="text-sm text-gray-500 mt-0.5">{totalPicksMade} / 63 picks entered</p>
        </div>
        <div className="text-right">
          <div className="text-4xl font-black text-blue-600">{totalScore}</div>
          <div className="text-xs text-gray-400">pts ({totalDecided > 0 ? totalDecided : '–'} decided)</div>
        </div>
      </div>

      {/* Regional brackets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {REGIONS.map((region) => (
          <RegionSection
            key={region}
            region={region}
            games={games}
            picks={picks}
            results={results}
          />
        ))}
      </div>

      {/* Final Four + Championship */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-bold text-gray-800 mb-3">Final Four &amp; Championship</h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">
              East vs West
            </p>
            <PickCell gameId="ff_east_vs_west" picks={picks} results={results} />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">
              South vs Midwest
            </p>
            <PickCell gameId="ff_south_vs_midwest" picks={picks} results={results} />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">
              Champion
            </p>
            <PickCell gameId="champ" picks={picks} results={results} />
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-green-100 border border-green-300 inline-block" />
          Correct
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-red-100 border border-red-300 inline-block" />
          Incorrect
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-blue-100 border border-blue-200 inline-block" />
          Pending
        </span>
      </div>
    </div>
  );
}
