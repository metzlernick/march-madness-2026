import { NextResponse } from 'next/server';
import { checkAdminAuth } from '@/lib/auth';
import { importBracketFromESPN } from '@/lib/espn';
import { saveTeams, saveGames } from '@/lib/redis';

export async function POST(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { teams, games } = await importBracketFromESPN();

    if (teams.length < 4) {
      return NextResponse.json(
        { error: 'Could not import teams from ESPN. Try again or check ESPN API.' },
        { status: 502 }
      );
    }

    await Promise.all([saveTeams(teams), saveGames(games)]);

    return NextResponse.json({
      success: true,
      teamsImported: teams.length,
      gamesCreated: games.length,
    });
  } catch (err) {
    console.error('Setup error:', err);
    return NextResponse.json(
      { error: 'Import failed', details: String(err) },
      { status: 500 }
    );
  }
}
