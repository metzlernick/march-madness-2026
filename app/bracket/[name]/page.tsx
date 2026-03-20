import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  getPicksForParticipant,
  getEffectiveResults,
  getGames,
} from '@/lib/redis';
import { ParticipantName, PARTICIPANTS } from '@/types';
import BracketView from '@/components/BracketView';

export const revalidate = 300;

interface Props {
  params: Promise<{ name: string }>;
}

export default async function BracketPage({ params }: Props) {
  const { name } = await params;
  const normalized = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();

  if (!PARTICIPANTS.includes(normalized as ParticipantName)) {
    notFound();
  }

  const participantName = normalized as ParticipantName;

  const [picks, results, games] = await Promise.all([
    getPicksForParticipant(participantName),
    getEffectiveResults(),
    getGames(),
  ]);

  if (games.length === 0) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">Bracket not set up yet.</p>
          <Link href="/" className="text-blue-600 underline text-sm mt-2 block">
            ← Back
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/" className="text-blue-600 hover:underline text-sm">
            ← Leaderboard
          </Link>
        </div>

        <BracketView
          participantName={participantName}
          picks={picks}
          results={results}
          games={games}
        />
      </div>
    </main>
  );
}
