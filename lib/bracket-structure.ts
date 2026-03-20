import { GameId, Region, RoundName, TournamentGame } from '@/types';

export const REGIONS: Region[] = ['East', 'West', 'South', 'Midwest'];

// Seed matchups in Round of 64 (top half → g1/g2, bottom half → g3/g4)
// Traditional bracket pairings
const R64_MATCHUPS: [number, number][] = [
  [1, 16], [8, 9],   // → r32 g1
  [5, 12], [4, 13],  // → r32 g2
  [6, 11], [3, 14],  // → r32 g3
  [7, 10], [2, 15],  // → r32 g4
];

// Maps seed pair to which r32 slot feeds into
const R64_PAIR_TO_R32_SLOT: Record<string, { r32Game: string; slot: 'A' | 'B' }> = {
  '1v16': { r32Game: 'g1', slot: 'A' },
  '8v9':  { r32Game: 'g1', slot: 'B' },
  '5v12': { r32Game: 'g2', slot: 'A' },
  '4v13': { r32Game: 'g2', slot: 'B' },
  '6v11': { r32Game: 'g3', slot: 'A' },
  '3v14': { r32Game: 'g3', slot: 'B' },
  '7v10': { r32Game: 'g4', slot: 'A' },
  '2v15': { r32Game: 'g4', slot: 'B' },
};

// r32 games feed into s16
const R32_TO_S16: Record<string, { s16Game: string; slot: 'A' | 'B' }> = {
  g1: { s16Game: 'g1', slot: 'A' },
  g2: { s16Game: 'g1', slot: 'B' },
  g3: { s16Game: 'g2', slot: 'A' },
  g4: { s16Game: 'g2', slot: 'B' },
};

// s16 games feed into e8
const S16_TO_E8: Record<string, { slot: 'A' | 'B' }> = {
  g1: { slot: 'A' },
  g2: { slot: 'B' },
};

// Final Four pairings (traditional: East vs West, South vs Midwest)
const FF_PAIRINGS: [Region, Region][] = [
  ['East', 'West'],
  ['South', 'Midwest'],
];

function r64Id(region: Region, seedA: number, seedB: number): GameId {
  return `r64_${region.toLowerCase()}_${seedA}v${seedB}`;
}
function r32Id(region: Region, g: string): GameId {
  return `r32_${region.toLowerCase()}_${g}`;
}
function s16Id(region: Region, g: string): GameId {
  return `s16_${region.toLowerCase()}_${g}`;
}
function e8Id(region: Region): GameId {
  return `e8_${region.toLowerCase()}_g1`;
}
function ffId(r1: Region, r2: Region): GameId {
  return `ff_${r1.toLowerCase()}_vs_${r2.toLowerCase()}`;
}
export const CHAMP_ID: GameId = 'champ';

export function buildTournamentGames(
  teamsByRegionSeed: Map<string, string> // "East_1" -> team name
): TournamentGame[] {
  const games: TournamentGame[] = [];

  for (const region of REGIONS) {
    // Round of 64
    for (const [seedA, seedB] of R64_MATCHUPS) {
      const teamA = teamsByRegionSeed.get(`${region}_${seedA}`) ?? `${region} ${seedA}-seed`;
      const teamB = teamsByRegionSeed.get(`${region}_${seedB}`) ?? `${region} ${seedB}-seed`;
      games.push({
        id: r64Id(region, seedA, seedB),
        round: 'Round of 64',
        region,
        slotA: teamA,
        slotB: teamB,
      });
    }

    // Round of 32
    for (const g of ['g1', 'g2', 'g3', 'g4']) {
      const pairsForSlot = R64_MATCHUPS.filter((_, i) => {
        const pairKey = `${R64_MATCHUPS[i][0]}v${R64_MATCHUPS[i][1]}`;
        return R64_PAIR_TO_R32_SLOT[pairKey]?.r32Game === g;
      });
      const [pairA, pairB] = pairsForSlot;
      games.push({
        id: r32Id(region, g),
        round: 'Round of 32',
        region,
        slotA: `Winner of ${r64Id(region, pairA[0], pairA[1])}`,
        slotB: `Winner of ${r64Id(region, pairB[0], pairB[1])}`,
      });
    }

    // Sweet 16
    for (const g of ['g1', 'g2']) {
      const r32Games = g === 'g1' ? ['g1', 'g2'] : ['g3', 'g4'];
      games.push({
        id: s16Id(region, g),
        round: 'Sweet 16',
        region,
        slotA: `Winner of ${r32Id(region, r32Games[0])}`,
        slotB: `Winner of ${r32Id(region, r32Games[1])}`,
      });
    }

    // Elite 8
    games.push({
      id: e8Id(region),
      round: 'Elite 8',
      region,
      slotA: `Winner of ${s16Id(region, 'g1')}`,
      slotB: `Winner of ${s16Id(region, 'g2')}`,
    });
  }

  // Final Four
  for (const [r1, r2] of FF_PAIRINGS) {
    games.push({
      id: ffId(r1, r2),
      round: 'Final Four',
      region: null,
      slotA: `Winner of ${e8Id(r1)}`,
      slotB: `Winner of ${e8Id(r2)}`,
    });
  }

  // Championship
  games.push({
    id: CHAMP_ID,
    round: 'Championship',
    region: null,
    slotA: `Winner of ${ffId('East', 'West')}`,
    slotB: `Winner of ${ffId('South', 'Midwest')}`,
  });

  return games;
}

// All 63 scored game IDs in bracket order
export function getScoredGameIds(): GameId[] {
  const ids: GameId[] = [];
  for (const region of REGIONS) {
    for (const [seedA, seedB] of R64_MATCHUPS) {
      ids.push(r64Id(region, seedA, seedB));
    }
    for (const g of ['g1', 'g2', 'g3', 'g4']) ids.push(r32Id(region, g));
    for (const g of ['g1', 'g2']) ids.push(s16Id(region, g));
    ids.push(e8Id(region));
  }
  for (const [r1, r2] of FF_PAIRINGS) ids.push(ffId(r1, r2));
  ids.push(CHAMP_ID);
  return ids;
}

export const SCORED_GAME_IDS = getScoredGameIds(); // 63 total

// Given a gameId, return the two upstream gameIds that feed into its slots
export function getParentGameIds(
  gameId: GameId,
  games: TournamentGame[]
): [GameId | null, GameId | null] {
  const game = games.find((g) => g.id === gameId);
  if (!game) return [null, null];
  const parseSlot = (slot: string): GameId | null => {
    const match = slot.match(/^Winner of (.+)$/);
    return match ? match[1] : null;
  };
  return [parseSlot(game.slotA), parseSlot(game.slotB)];
}

// ESPN round label → our RoundName
export const ESPN_ROUND_MAP: Record<string, RoundName> = {
  '1st Round':    'Round of 64',
  '2nd Round':    'Round of 32',
  'Sweet 16':     'Sweet 16',
  'Elite Eight':  'Elite 8',
  'Final Four':   'Final Four',
  'Championship': 'Championship',
};

// ESPN region label → Region
export const ESPN_REGION_MAP: Record<string, Region> = {
  East: 'East', West: 'West', South: 'South', Midwest: 'Midwest',
};
