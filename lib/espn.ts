import {
  GameId,
  Region,
  RoundName,
  Team,
  TournamentGame,
  ESPNEvent,
  ESPNScoreboard,
} from '@/types';
import {
  buildTournamentGames,
  ESPN_REGION_MAP,
  ESPN_ROUND_MAP,
  CHAMP_ID,
} from './bracket-structure';
import {
  saveESPNResults,
  getESPNEventIdMap,
  cacheESPNEventId,
  getEffectiveResults,
} from './redis';
import { TEAMS_2026 } from '@/data/teams-2026';

// ── ESPN bracket import (one-time setup) ─────────────────────────────────────

const ESPN_SCOREBOARD_URL =
  'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard?groups=100&limit=200';

export async function importBracketFromESPN(): Promise<{
  teams: Team[];
  games: TournamentGame[];
}> {
  // Use the hardcoded 2026 bracket (exact ESPN displayNames, sourced March 20-21 2026)
  const teams = TEAMS_2026;

  // Build game structure from team map
  const teamMap = new Map<string, string>();
  for (const t of teams) {
    teamMap.set(`${t.region}_${t.seed}`, t.name);
  }
  const games = buildTournamentGames(teamMap);

  return { teams, games };
}

// ── ESPN results fetch (on-demand) ───────────────────────────────────────────

export async function fetchAndSaveESPNResults(
  games: TournamentGame[]
): Promise<number> {
  const res = await fetch(ESPN_SCOREBOARD_URL, { cache: 'no-store' });
  if (!res.ok) return 0;
  const data = (await res.json()) as ESPNScoreboard;

  // Load previously cached event→gameId mappings and current results
  const [eventIdMap, currentResults] = await Promise.all([
    getESPNEventIdMap(),
    getEffectiveResults(),
  ]);

  const updates: Record<GameId, string> = {};
  const newMappings: Array<[string, GameId]> = [];

  for (const event of data.events ?? []) {
    const comp = event.competitions[0];
    if (!comp?.status.type.completed) continue;

    // Find winner
    const winnerComp =
      comp.competitors.find((c) => c.winner) ??
      comp.competitors.reduce((a, b) =>
        parseInt(a.score) > parseInt(b.score) ? a : b
      );
    const winnerName = winnerComp?.team?.displayName;
    if (!winnerName) continue;

    // Resolve game ID (cached or compute)
    let gameId: GameId | null = eventIdMap[event.id] ?? null;

    if (!gameId) {
      gameId = resolveGameId(event, games, currentResults);
      if (gameId) {
        newMappings.push([event.id, gameId]);
      }
    }

    if (gameId) {
      updates[gameId] = winnerName;
    }
  }

  // Cache new event→gameId mappings
  for (const [eid, gid] of newMappings) {
    await cacheESPNEventId(eid, gid);
  }

  await saveESPNResults(updates);
  return Object.keys(updates).length;
}

// ── Game ID resolution ────────────────────────────────────────────────────────

function parseHeadline(notes: Array<{ headline: string }> | undefined): {
  region: Region | null;
  round: RoundName | null;
} {
  const headline = notes?.[0]?.headline ?? '';
  const regionMatch = headline.match(/(East|West|South|Midwest)\s+Region/i);
  const roundMatch = headline.match(
    /(1st Round|2nd Round|Sweet 16|Elite Eight|Final Four|Championship)/i
  );

  // Normalize capitalization
  const regionStr = regionMatch
    ? regionMatch[1].charAt(0).toUpperCase() + regionMatch[1].slice(1).toLowerCase()
    : null;
  // Special case: Midwest
  const region =
    regionStr && regionStr.toLowerCase() === 'midwest'
      ? 'Midwest'
      : (regionStr as Region | null);

  const roundRaw = roundMatch ? roundMatch[1] : null;
  const round = roundRaw
    ? ESPN_ROUND_MAP[normalizeRoundLabel(roundRaw)] ?? null
    : null;

  return {
    region: region && ESPN_REGION_MAP[region] ? region : null,
    round,
  };
}

function normalizeRoundLabel(raw: string): string {
  // ESPN uses mixed case
  const map: Record<string, string> = {
    '1st round':    '1st Round',
    '2nd round':    '2nd Round',
    'sweet 16':     'Sweet 16',
    'elite eight':  'Elite Eight',
    'final four':   'Final Four',
    'championship': 'Championship',
  };
  return map[raw.toLowerCase()] ?? raw;
}

function resolveGameId(
  event: ESPNEvent,
  games: TournamentGame[],
  currentResults: Record<GameId, string>
): GameId | null {
  const comp = event.competitions[0];
  const { region, round } = parseHeadline(comp.notes);

  if (!round) return null;

  const teamNames = comp.competitors.map((c) => c.team?.displayName).filter(Boolean) as string[];
  const seeds = comp.competitors
    .map((c) => c.curatedRank?.current)
    .filter((s): s is number => !!s)
    .sort((a, b) => a - b);

  if (round === 'Round of 64' && region && seeds.length === 2) {
    return `r64_${region.toLowerCase()}_${seeds[0]}v${seeds[1]}`;
  }

  if (round === 'Round of 32' && region) {
    return resolveByTeamTrace(teamNames, region, 'Round of 32', games, currentResults);
  }

  if (round === 'Sweet 16' && region) {
    return resolveByTeamTrace(teamNames, region, 'Sweet 16', games, currentResults);
  }

  if (round === 'Elite 8' && region) {
    return `e8_${region.toLowerCase()}_g1`;
  }

  if (round === 'Final Four') {
    return resolveFinalFourGame(teamNames, games, currentResults);
  }

  if (round === 'Championship') {
    return CHAMP_ID;
  }

  return null;
}

function resolveByTeamTrace(
  teamNames: string[],
  region: Region,
  round: RoundName,
  games: TournamentGame[],
  results: Record<GameId, string>
): GameId | null {
  // Find all games of this round in this region
  const candidates = games.filter((g) => g.round === round && g.region === region);

  for (const candidate of candidates) {
    const [slotATeam, slotBTeam] = resolveSlotTeams(candidate, games, results);
    const names = [slotATeam, slotBTeam].filter(Boolean);
    if (
      teamNames.every((n) => names.some((m) => m && teamsMatch(n, m))) &&
      names.length >= 2
    ) {
      return candidate.id;
    }
  }
  return null;
}

function resolveFinalFourGame(
  teamNames: string[],
  games: TournamentGame[],
  results: Record<GameId, string>
): GameId | null {
  const ffGames = games.filter((g) => g.round === 'Final Four');
  for (const game of ffGames) {
    const [a, b] = resolveSlotTeams(game, games, results);
    const names = [a, b].filter(Boolean);
    if (teamNames.every((n) => names.some((m) => m && teamsMatch(n, m)))) {
      return game.id;
    }
  }
  return null;
}

// Recursively trace a game's slot back to team names using stored results
function resolveSlotTeams(
  game: TournamentGame,
  games: TournamentGame[],
  results: Record<GameId, string>
): [string | null, string | null] {
  const resolveSlot = (slot: string): string | null => {
    const match = slot.match(/^Winner of (.+)$/);
    if (!match) return slot; // it's a direct team name
    const priorGameId = match[1];
    return results[priorGameId] ?? null;
  };
  return [resolveSlot(game.slotA), resolveSlot(game.slotB)];
}

function teamsMatch(a: string, b: string): boolean {
  return a.toLowerCase().trim() === b.toLowerCase().trim();
}
