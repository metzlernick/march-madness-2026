import { NextResponse } from 'next/server';
import { checkAdminAuth } from '@/lib/auth';
import { savePick } from '@/lib/redis';
import { ParticipantName, PARTICIPANTS } from '@/types';

interface PickBody {
  participantName: ParticipantName;
  gameId: string;
  teamName: string;
}

export async function PUT(request: Request) {
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: PickBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { participantName, gameId, teamName } = body;

  if (!PARTICIPANTS.includes(participantName)) {
    return NextResponse.json({ error: 'Invalid participant' }, { status: 400 });
  }
  if (!gameId || typeof gameId !== 'string') {
    return NextResponse.json({ error: 'Invalid gameId' }, { status: 400 });
  }
  if (!teamName || typeof teamName !== 'string') {
    return NextResponse.json({ error: 'Invalid teamName' }, { status: 400 });
  }

  await savePick(participantName, gameId, teamName);
  return NextResponse.json({ success: true });
}
