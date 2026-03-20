import Link from 'next/link';
import { getGames, getEffectiveResults } from '@/lib/redis';
import { Redis } from '@upstash/redis';
import AdminResultsForm from '@/components/AdminResultsForm';
import { Results } from '@/types';

async function getESPNResults(): Promise<Results> {
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  });
  const raw = await redis.hgetall<Record<string, string>>('results:espn');
  return (raw ?? {}) as Results;
}

async function getOverrides(): Promise<Results> {
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  });
  const raw = await redis.hgetall<Record<string, string>>('results:overrides');
  return (raw ?? {}) as Results;
}

export default async function ResultsPage() {
  const [games, espnResults, overrides] = await Promise.all([
    getGames(),
    getESPNResults(),
    getOverrides(),
  ]);

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/admin" className="text-blue-600 hover:underline text-sm">← Admin</Link>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Override Results</h1>
        <p className="text-gray-500 text-sm mb-6">
          Correct any ESPN result that is wrong. Overrides take priority over ESPN data.
        </p>
        <AdminResultsForm games={games} espnResults={espnResults} overrides={overrides} />
      </div>
    </main>
  );
}
