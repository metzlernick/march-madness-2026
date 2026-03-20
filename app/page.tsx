import { getAllPicks, getEffectiveResults, getLastUpdated, getGames } from '@/lib/redis';
import { fetchAndSaveESPNResults } from '@/lib/espn';
import { computeLeaderboard } from '@/lib/scoring';
import Leaderboard from '@/components/Leaderboard';
import RefreshButton from '@/components/RefreshButton';
import Link from 'next/link';

export const revalidate = 300; // Revalidate every 5 minutes

export default async function Home() {
  // Fetch fresh ESPN results server-side on each revalidation
  let games = [];
  try {
    games = await getGames();
    if (games.length > 0) {
      await fetchAndSaveESPNResults(games);
    }
  } catch {
    // ESPN fetch can fail silently — we show whatever is cached
  }

  const [allPicks, results, lastUpdated] = await Promise.all([
    getAllPicks(),
    getEffectiveResults(),
    getLastUpdated(),
  ]);

  const leaderboardData = computeLeaderboard(allPicks, results, lastUpdated);
  const isSetup = games.length > 0;

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">March Madness 2026</h1>
            <p className="text-gray-500 text-sm mt-1">1 point per correct pick · 6 players</p>
          </div>
          <div className="flex gap-3 items-center">
            <RefreshButton />
            <Link
              href="/admin"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Admin
            </Link>
          </div>
        </div>

        {!isSetup ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
            <p className="text-amber-800 font-medium text-lg">Bracket not set up yet.</p>
            <p className="text-amber-600 text-sm mt-2">
              Go to{' '}
              <Link href="/admin/setup" className="underline font-medium">
                Admin → Setup
              </Link>{' '}
              to import the 2026 tournament from ESPN.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <Leaderboard data={leaderboardData} />
          </div>
        )}

        {/* Individual bracket links */}
        {isSetup && (
          <div className="mt-6 grid grid-cols-3 sm:grid-cols-6 gap-3">
            {['Greg', 'Jane', 'Julie', 'Kevin', 'Maria', 'Nick'].map((name) => (
              <Link
                key={name}
                href={`/bracket/${name.toLowerCase()}`}
                className="bg-white border border-gray-200 rounded-lg p-3 text-center text-sm font-medium text-gray-700 hover:bg-blue-50 hover:border-blue-300 transition-colors"
              >
                {name}
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
