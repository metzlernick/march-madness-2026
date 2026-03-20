import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { fetchAndSaveESPNResults } from '@/lib/espn';
import { getGames } from '@/lib/redis';

export async function POST() {
  try {
    const games = await getGames();
    const updated = await fetchAndSaveESPNResults(games);

    revalidatePath('/');
    revalidatePath('/bracket/[name]', 'page');

    return NextResponse.json({ success: true, gamesUpdated: updated });
  } catch (err) {
    console.error('Refresh error:', err);
    return NextResponse.json(
      { error: 'Refresh failed', details: String(err) },
      { status: 500 }
    );
  }
}
