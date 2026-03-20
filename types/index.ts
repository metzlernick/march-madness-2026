export type Region = 'East' | 'West' | 'South' | 'Midwest';

export type RoundName =
  | 'Round of 64'
  | 'Round of 32'
  | 'Sweet 16'
  | 'Elite 8'
  | 'Final Four'
  | 'Championship';

export type GameId = string;

export type ParticipantName = 'Greg' | 'Jane' | 'Julie' | 'Kevin' | 'Maria' | 'Nick';

export const PARTICIPANTS: ParticipantName[] = [
  'Greg', 'Jane', 'Julie', 'Kevin', 'Maria', 'Nick',
];

export interface Team {
  name: string;        // ESPN displayName — used as canonical key
  shortName: string;   // ESPN shortDisplayName
  seed: number;
  region: Region;
  espnId: string;
}

export interface TournamentGame {
  id: GameId;
  round: RoundName;
  region: Region | null;
  slotA: string;  // team name OR "Winner of <gameId>"
  slotB: string;
}

// A participant's picks: gameId -> picked team name
export type BracketPicks = Record<GameId, string>;

// All picks for all participants
export type AllPicks = Partial<Record<ParticipantName, BracketPicks>>;

// Game results: gameId -> winning team name
export type Results = Record<GameId, string>;

export interface ParticipantScore {
  name: ParticipantName;
  totalScore: number;
  correctPicks: number;
  totalPicks: number;        // games with a result so far
  possibleRemaining: number; // games not yet decided where they have a pick
  totalPicksMade: number;    // out of 63
}

export interface LeaderboardData {
  rankings: ParticipantScore[];
  lastUpdated: string | null;
}

// ESPN API shapes
export interface ESPNTeam {
  id: string;
  displayName: string;
  shortDisplayName: string;
  location: string;
  name: string;
}

export interface ESPNCompetitor {
  id: string;
  uid: string;
  team: ESPNTeam;
  curatedRank: { current: number };
  score: string;
  winner?: boolean;
}

export interface ESPNCompetition {
  id: string;
  competitors: ESPNCompetitor[];
  status: {
    type: {
      completed: boolean;
      state: 'pre' | 'in' | 'post';
      name: string;
    };
  };
  notes?: Array<{ headline: string }>;
}

export interface ESPNEvent {
  id: string;
  name: string;
  competitions: ESPNCompetition[];
}

export interface ESPNScoreboard {
  events: ESPNEvent[];
}

// ESPN bracket API shapes (for setup)
export interface ESPNBracketTeam {
  id: string;
  displayName: string;
  shortDisplayName: string;
  seed: number;
}

export interface ESPNBracketSlot {
  seed: number;
  team?: ESPNBracketTeam;
  displayName?: string;
}
