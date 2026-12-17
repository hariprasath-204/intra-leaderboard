export type EventKey = "quiz" | "coding" | "debugging";

export type CategoryKey = "ug" | "pg";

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
  ugLaunched?: boolean;
  ugRevealedCount?: number;
  ugTop3?: LeaderboardEntry[];
  pgLaunched?: boolean;
  pgRevealedCount?: number;
  pgTop3?: LeaderboardEntry[];
  updatedAt: string;
}

export const EVENT_LABELS: Record<EventKey, string> = {
  quiz: "Quiz",
  coding: "Coding",
  debugging: "Debugging",
};

export interface ParticipantRecord {
  rollNo: string;
  name: string;
  email: string;
  mobile: string;
  teamId: string;
  college: string;
  department: string;
  memberSlot: 1 | 2;
}

export type CertificateFieldKey =
  | "name"
  | "rollNo"
  | "teamId"
  | "department"
  | "college"
  | "award";

export interface CertificateFieldPlacement {
  key: CertificateFieldKey;
  label: string;
  enabled: boolean;
  xPercent: number;
  yPercent: number;
  fontSize: number;
  color: string;
  fontFamily: "Cinzel" | "Orbitron" | "Georgia" | "Arial";
  align: "center" | "left" | "right";
}

export interface CertificateTemplateConfig {
  imageDataUrl: string;
  width: number;
  height: number;
  fields: CertificateFieldPlacement[];
  updatedAt: string;
}

export interface IndividualCertificate {
  rollNo: string;
  imageDataUrl: string;
  fileName: string;
  uploadedAt: string;
}

export type FeedbackQuestionType = "text" | "rating" | "choice";

export interface FeedbackQuestion {
  id: string;
  label: string;
  type: FeedbackQuestionType;
  required: boolean;
  options?: string[];
}

export interface FeedbackSubmission {
  rollNo: string;
  name: string;
  email: string;
  mobile: string;
  teamId: string;
  college: string;
  department: string;
  rating: number;
  feedback: string;
  customAnswers?: Record<string, string>;
  award: string;
  emailSent: boolean;
  emailStatus?: string;
  submittedAt: string;
}
