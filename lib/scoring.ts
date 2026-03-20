import {
  AllPicks,
  BracketPicks,
  GameId,
  LeaderboardData,
  ParticipantName,
  ParticipantScore,
  PARTICIPANTS,
  Results,
} from '@/types';
import { SCORED_GAME_IDS } from './bracket-structure';

export function scoreParticipant(
  name: ParticipantName,
  picks: BracketPicks,
  results: Results
): ParticipantScore {
  let totalScore = 0;
  let correctPicks = 0;
  let totalPicks = 0;
  let possibleRemaining = 0;
  let totalPicksMade = 0;

  for (const gameId of SCORED_GAME_IDS) {
    const result = results[gameId];
    const picked = picks[gameId];

    if (picked) totalPicksMade++;

    if (!result) {
      if (picked) possibleRemaining++;
      continue;
    }

    totalPicks++;
    if (picked && picked === result) {
      totalScore += 1;
      correctPicks++;
    }
  }

  return {
    name,
    totalScore,
    correctPicks,
    totalPicks,
    possibleRemaining,
    totalPicksMade,
  };
}

export function computeLeaderboard(
  allPicks: AllPicks,
  results: Results,
  lastUpdated: string | null
): LeaderboardData {
  const rankings = PARTICIPANTS.map((name) =>
    scoreParticipant(name, allPicks[name] ?? {}, results)
  ).sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return b.possibleRemaining - a.possibleRemaining;
  });

  return { rankings, lastUpdated };
}
