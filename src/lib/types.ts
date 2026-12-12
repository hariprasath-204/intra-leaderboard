export type EventKey = "quiz" | "coding" | "debugging";

export type HogwartsHouse =
  | "gryffindor"
  | "slytherin"
  | "ravenclaw"
  | "hufflepuff";

export interface EventTeamScore {
  teamId: string;
  teamName: string;
  rawScore: number;
  maxScore: number;
  scoreOutOf10: number;
}

export interface EventUploadData {
  event: EventKey;
  fileName: string;
  uploadedAt: string;
  detectedMaxScore: number;
  teams: EventTeamScore[];
}

export interface LeaderboardEntry {
  rank: number;
  teamId: string;
  teamName: string;
  quiz: number;
  coding: number;
  debugging: number;
  totalOutOf30: number;
  finalScoreOutOf10: number;
  house: HogwartsHouse;
}

export interface CodathonState {
  events: Partial<Record<EventKey, EventUploadData>>;
  leaderboard: LeaderboardEntry[];
  isLaunched: boolean;
  launchedAt?: string;
  revealedCount?: number;
  top3: LeaderboardEntry[];
  updatedAt: string;
}

export const EVENT_LABELS: Record<EventKey, string> = {
  quiz: "Quiz",
  coding: "Coding",
  debugging: "Debugging",
};
