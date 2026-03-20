import { Redis } from '@upstash/redis';
import {
  AllPicks,
  BracketPicks,
  GameId,
  ParticipantName,
  PARTICIPANTS,
  Results,
  Team,
  TournamentGame,
} from '@/types';

let redis: Redis;

function getRedis(): Redis {
  if (!redis) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });
  }
  return redis;
}

// ── Tournament setup ──────────────────────────────────────────────────────────

export async function saveTeams(teams: Team[]): Promise<void> {
  const r = getRedis();
  const map: Record<string, string> = {};
  for (const t of teams) {
    map[`${t.region}_${t.seed}`] = JSON.stringify(t);
  }
  await r.hset('tournament:teams', map);
}

export async function getTeams(): Promise<Team[]> {
  const r = getRedis();
  const raw = await r.hgetall<Record<string, string>>('tournament:teams');
  if (!raw) return [];
  return Object.values(raw).map((v) => JSON.parse(v) as Team);
}

export async function saveGames(games: TournamentGame[]): Promise<void> {
  const r = getRedis();
  await r.set('tournament:games', JSON.stringify(games));
}

export async function getGames(): Promise<TournamentGame[]> {
  const r = getRedis();
  const raw = await r.get<string>('tournament:games');
  if (!raw) return [];
  return typeof raw === 'string' ? JSON.parse(raw) : (raw as TournamentGame[]);
}

// ── Picks ─────────────────────────────────────────────────────────────────────

export async function savePick(
  name: ParticipantName,
  gameId: GameId,
  teamName: string
): Promise<void> {
  const r = getRedis();
  await r.hset(`picks:${name}`, { [gameId]: teamName });
}

export async function getPicksForParticipant(
  name: ParticipantName
): Promise<BracketPicks> {
  const r = getRedis();
  const raw = await r.hgetall<Record<string, string>>(`picks:${name}`);
  return raw ?? {};
}

export async function getAllPicks(): Promise<AllPicks> {
  const r = getRedis();
  const all: AllPicks = {};
  await Promise.all(
    PARTICIPANTS.map(async (name) => {
      const raw = await r.hgetall<Record<string, string>>(`picks:${name}`);
      all[name] = raw ?? {};
    })
  );
  return all;
}

// ── Results ───────────────────────────────────────────────────────────────────

export async function saveESPNResults(updates: Record<GameId, string>): Promise<void> {
  const r = getRedis();
  if (Object.keys(updates).length === 0) return;
  await r.hset('results:espn', updates);
  await r.set('results:last_updated', new Date().toISOString());
}

export async function setResultOverride(
  gameId: GameId,
  winnerName: string
): Promise<void> {
  const r = getRedis();
  await r.hset('results:overrides', { [gameId]: winnerName });
  await r.set('results:last_updated', new Date().toISOString());
}

export async function getEffectiveResults(): Promise<Results> {
  const r = getRedis();
  const [espn, overrides] = await Promise.all([
    r.hgetall<Record<string, string>>('results:espn'),
    r.hgetall<Record<string, string>>('results:overrides'),
  ]);
  return { ...(espn ?? {}), ...(overrides ?? {}) } as Results;
}

export async function getLastUpdated(): Promise<string | null> {
  const r = getRedis();
  return r.get<string>('results:last_updated');
}

// ── ESPN event ID cache ───────────────────────────────────────────────────────

export async function cacheESPNEventId(
  espnEventId: string,
  gameId: GameId
): Promise<void> {
  await getRedis().hset('espn:eventid_map', { [espnEventId]: gameId });
}

export async function getESPNEventIdMap(): Promise<Record<string, GameId>> {
  const r = getRedis();
  const raw = await r.hgetall<Record<string, string>>('espn:eventid_map');
  return (raw ?? {}) as Record<string, GameId>;
}
