import Link from 'next/link';
import { getTeams, getGames, getAllPicks } from '@/lib/redis';
import { BracketPicks, ParticipantName, PARTICIPANTS } from '@/types';
import AdminPicksForm from '@/components/AdminPicksForm';

export default async function PicksPage() {
  const [teams, games, allPicksRaw] = await Promise.all([
    getTeams(),
    getGames(),
    getAllPicks(),
  ]);

  if (games.length === 0) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 py-12">
          <Link href="/admin" className="text-blue-600 hover:underline text-sm">← Admin</Link>
          <div className="mt-8 bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
            <p className="text-amber-800 font-medium">Run Setup first to import the bracket.</p>
            <Link href="/admin/setup" className="text-blue-600 underline text-sm mt-2 block">
              Go to Setup
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Ensure all participants have an entry
  const allPicks = Object.fromEntries(
    PARTICIPANTS.map((name) => [name, allPicksRaw[name] ?? {}])
  ) as Record<ParticipantName, BracketPicks>;

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/admin" className="text-blue-600 hover:underline text-sm">← Admin</Link>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Enter Bracket Picks</h1>
        <p className="text-gray-500 text-sm mb-6">
          Select each participant, then click team buttons to record their picks. Picks save automatically.
        </p>
        <AdminPicksForm teams={teams} games={games} initialPicks={allPicks} />
      </div>
    </main>
  );
}
