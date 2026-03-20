import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { checkAdminAuth } from '@/lib/auth';
import { setResultOverride } from '@/lib/redis';

interface ResultBody {
  gameId: string;
  winnerName: string;
}

export async function PUT(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: ResultBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { gameId, winnerName } = body;
  if (!gameId || !winnerName) {
    return NextResponse.json({ error: 'Missing gameId or winnerName' }, { status: 400 });
  }

  await setResultOverride(gameId, winnerName);

  revalidatePath('/');
  revalidatePath('/bracket/[name]', 'page');

  return NextResponse.json({ success: true });
}
