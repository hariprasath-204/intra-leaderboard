import type {
  EventKey,
  EventTeamScore,
  EventUploadData,
  HogwartsHouse,
  LeaderboardEntry,
} from "./types";

const HOUSES: HogwartsHouse[] = [
  "gryffindor",
  "slytherin",
  "ravenclaw",
  "hufflepuff",
];

/**
 * Round a number to 2 decimal places safely.
 */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Clamp a score to [0, 10] and round to 2 decimals.
 */
export function normalizeTo10(rawScore: number, maxScore: number): number {
  if (!Number.isFinite(rawScore) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return 0;
  }
  const scaled = (rawScore / maxScore) * 10;
  return round2(Math.max(0, Math.min(10, scaled)));
}

/**
 * Normalize team ID strings such as "cod26-t01", "COD26_T1", or "COD26 T01"
 * into consistent uppercase "COD26-T01" format.
 */
export function normalizeTeamId(rawId: string): string {
  const cleaned = rawId.trim().toUpperCase().replace(/[\s_]+/g, "-");
  const codMatch = cleaned.match(/^COD(\d+)-?T0*(\d+)$/);
  if (codMatch) {
    const year = codMatch[1];
    const num = codMatch[2].padStart(2, "0");
    return `COD${year}-T${num}`;
  }
  const shortMatch = cleaned.match(/^T0*(\d+)$/);
  if (shortMatch) {
    return `COD26-T${shortMatch[1].padStart(2, "0")}`;
  }
  return cleaned;
}

function getHouseForTeam(teamId: string): HogwartsHouse {
  let hash = 0;
  for (let i = 0; i < teamId.length; i++) {
    hash = (hash * 31 + teamId.charCodeAt(i)) >>> 0;
  }
  return HOUSES[hash % HOUSES.length];
}

interface RawParsedRow {
  teamId: string;
  teamName: string;
  rawScore: number;
  explicitMax?: number;
}

/**
 * Parse extracted PDF text into normalized /10 team scores.
 * Supports:
 * - "COD26-T01  Team Name  8.5 / 10"
 * - "COD26-T01 | Team Name | 42/50"
 * - "COD26-T01  8.5"
 * - "1  COD26-T01  Phoenix  9.2"
 */
export function parsePdfTextToScores(
  text: string,
  overrideMaxScore?: number
): { teams: EventTeamScore[]; detectedMaxScore: number } {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\u00a0/g, " ").trim())
    .filter(Boolean);

  // Check if a header row defines column positions (e.g. "Team ID | Team Name | ... | final-score")
  const teamIdRegex = /\b(COD\d*[-_\s]?T\d+|TEAM[-_\s]?\d+)\b/i;
  let finalScoreColOffsetFromEnd: number | undefined;
  let headerMax: number | undefined;
  for (const line of lines.slice(0, 12)) {
    if (teamIdRegex.test(line)) break;

    const m =
      line.match(/(?:out\s*of|max(?:imum)?(?:\s*marks|\s*score)?|total)\s*[:\-/]?\s*(\d+(?:\.\d+)?)/i) ??
      line.match(/\/\s*(\d+(?:\.\d+)?)\b/);
    if (m) {
      const parsed = Number(m[1]);
      if (parsed > 0 && parsed <= 1000) {
        headerMax = parsed;
      }
    }

    if (/team[\s_-]*id/i.test(line) && /(final[\s_-]*score|score)/i.test(line)) {
      const cols = line
        .split(/\s*\|\s*|\s{2,}|\t+/)
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);
      const scoreIdx = cols.findIndex((c) => /final[\s_-]*score/.test(c));
      const fallbackIdx =
        scoreIdx >= 0 ? scoreIdx : cols.findIndex((c) => /score/.test(c));
      if (fallbackIdx >= 0) {
        finalScoreColOffsetFromEnd = cols.length - 1 - fallbackIdx;
      }
    }
  }

  const rows: RawParsedRow[] = [];

  for (const line of lines) {
    const idMatch = line.match(teamIdRegex);
    if (!idMatch) continue;

    const teamId = normalizeTeamId(idMatch[1]);
    const idIndex = idMatch.index ?? 0;
    const afterId = line.slice(idIndex + idMatch[0].length).trim();
    if (!afterId) continue;

    // If header told us the exact final-score column offset from the right, try column-split first
    if (finalScoreColOffsetFromEnd !== undefined) {
      const cols = afterId
        .split(/\s*\|\s*|\s{2,}|\t+/)
        .map((c) => c.trim())
        .filter(Boolean);
      const targetIdx = cols.length - 1 - finalScoreColOffsetFromEnd;
      if (targetIdx >= 0 && targetIdx < cols.length) {
        const scoreCell = cols[targetIdx];
        const cellSlash = scoreCell.match(
          /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/
        );
        const cellNum = scoreCell.match(/^(\d+(?:\.\d+)?)\s*(%)?$/);
        const nameCandidate =
          targetIdx > 0 && !/^\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?$/.test(cols[0])
            ? cols[0]
            : "";
        if (cellSlash) {
          rows.push({
            teamId,
            teamName: cleanTeamName(nameCandidate),
            rawScore: Number(cellSlash[1]),
            explicitMax: Number(cellSlash[2]),
          });
          continue;
        }
        if (cellNum) {
          rows.push({
            teamId,
            teamName: cleanTeamName(nameCandidate),
            rawScore: Number(cellNum[1]),
            explicitMax: cellNum[2] === "%" ? 100 : undefined,
          });
          continue;
        }
      }
    }

    // Try matching "score / max" at the end of the line
    const slashMatch = afterId.match(
      /^(.*?)\s+(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?:\s*(?:pts|points|marks)?)?$/i
    );
    if (slashMatch) {
      const teamName = cleanTeamName(slashMatch[1]);
      const rawScore = Number(slashMatch[2]);
      const explicitMax = Number(slashMatch[3]);
      if (Number.isFinite(rawScore) && explicitMax > 0) {
        rows.push({ teamId, teamName, rawScore, explicitMax });
      }
      continue;
    }

    // Try matching trailing percentage or plain number (e.g., "Phoenix Coders 8.5" or "8.5")
    const numMatch = afterId.match(
      /^(?:(.*?)\s+)?(\d+(?:\.\d+)?)\s*(%|pts|points|marks)?$/i
    );
    if (numMatch) {
      const teamName = cleanTeamName(numMatch[1] ?? "");
      const rawScore = Number(numMatch[2]);
      const isPercent = numMatch[3] === "%";
      if (Number.isFinite(rawScore)) {
        rows.push({
          teamId,
          teamName,
          rawScore,
          explicitMax: isPercent ? 100 : undefined,
        });
      }
    }
  }

  // Deduplicate by teamId (keep latest occurrence)
  const dedupedMap = new Map<string, RawParsedRow>();
  for (const row of rows) {
    dedupedMap.set(row.teamId, row);
  }
  const deduped = Array.from(dedupedMap.values());

  // Determine max score
  let detectedMaxScore = 10;
  if (overrideMaxScore && overrideMaxScore > 0) {
    detectedMaxScore = overrideMaxScore;
  } else {
    const explicitMaxes = deduped
      .map((r) => r.explicitMax)
      .filter((v): v is number => typeof v === "number" && v > 0);
    if (explicitMaxes.length > 0) {
      detectedMaxScore = Math.max(...explicitMaxes);
    } else if (headerMax && headerMax > 0) {
      detectedMaxScore = headerMax;
    } else {
      const maxRaw = deduped.reduce((acc, r) => Math.max(acc, r.rawScore), 0);
      if (maxRaw > 10 && maxRaw <= 20) detectedMaxScore = 20;
      else if (maxRaw > 20 && maxRaw <= 25) detectedMaxScore = 25;
      else if (maxRaw > 25 && maxRaw <= 30) detectedMaxScore = 30;
      else if (maxRaw > 30 && maxRaw <= 50) detectedMaxScore = 50;
      else if (maxRaw > 50 && maxRaw <= 100) detectedMaxScore = 100;
      else if (maxRaw > 100) detectedMaxScore = Math.ceil(maxRaw / 10) * 10;
      else detectedMaxScore = 10;
    }
  }

  const teams: EventTeamScore[] = deduped
    .map((row) => {
      const maxForRow =
        overrideMaxScore && overrideMaxScore > 0
          ? overrideMaxScore
          : row.explicitMax ?? detectedMaxScore;
      return {
        teamId: row.teamId,
        teamName: row.teamName || `Team ${row.teamId}`,
        rawScore: round2(row.rawScore),
        maxScore: round2(maxForRow),
        scoreOutOf10: normalizeTo10(row.rawScore, maxForRow),
      };
    })
    .sort((a, b) => a.teamId.localeCompare(b.teamId));

  return { teams, detectedMaxScore };
}

export function isValidTeamName(name: string | undefined, teamId: string): boolean {
  if (!name) return false;
  const cleaned = name.trim();
  if (!cleaned || cleaned === `Team ${teamId}`) return false;
  if (/^[\d\s.,/%+-]+$/.test(cleaned)) return false;
  if (/\bQ\d+[:\s]/i.test(cleaned) || /\d+\s*\/\s*\d+/.test(cleaned)) {
    return false;
  }
  return true;
}

function cleanTeamName(raw: string): string {
  const cleaned = raw
    .replace(/^[\|\-–—:,\t\s]+/, "")
    .replace(/[\|\-–—:,\t\s]+$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (!isValidTeamName(cleaned, "")) return "";
  return cleaned;
}

/**
 * Re-normalize an existing event's teams when the admin changes maxScore.
 */
export function recalculateEventScores(
  teams: EventTeamScore[],
  newMaxScore: number
): EventTeamScore[] {
  const safeMax = newMaxScore > 0 ? newMaxScore : 10;
  return teams.map((team) => ({
    ...team,
    maxScore: round2(safeMax),
    scoreOutOf10: normalizeTo10(team.rawScore, safeMax),
  }));
}

/**
 * Merge Quiz, Coding, and Debugging /10 scores into a sorted leaderboard.
 * - Total is /30 (quiz + coding + debugging)
 * - Final Score is /10 (total / 3)
 * - Sorted top to bottom by Final Score (/10) descending.
 */
export function buildLeaderboard(
  events: Partial<Record<EventKey, EventUploadData>>
): LeaderboardEntry[] {
  const teamMap = new Map<
    string,
    {
      teamId: string;
      teamName: string;
      quiz: number;
      coding: number;
      debugging: number;
    }
  >();

  const eventOrder: EventKey[] = ["quiz", "coding", "debugging"];

  for (const key of eventOrder) {
    const eventData = events[key];
    if (!eventData) continue;
    for (const item of eventData.teams) {
      const existing = teamMap.get(item.teamId) ?? {
        teamId: item.teamId,
        teamName: item.teamName || `Team ${item.teamId}`,
        quiz: 0,
        coding: 0,
        debugging: 0,
      };
      if (
        item.teamName &&
        !item.teamName.startsWith("Team COD") &&
        existing.teamName.startsWith("Team COD")
      ) {
        existing.teamName = item.teamName;
      } else if (item.teamName && existing.teamName === `Team ${item.teamId}`) {
        existing.teamName = item.teamName;
      }
      existing[key] = round2(item.scoreOutOf10);
      teamMap.set(item.teamId, existing);
    }
  }

  const entries: LeaderboardEntry[] = Array.from(teamMap.values()).map(
    (team) => {
      const totalOutOf30 = round2(team.quiz + team.coding + team.debugging);
      const finalScoreOutOf10 = round2(totalOutOf30 / 3);
      return {
        rank: 0,
        teamId: team.teamId,
        teamName: team.teamName,
        quiz: team.quiz,
        coding: team.coding,
        debugging: team.debugging,
        totalOutOf30,
        finalScoreOutOf10,
        house: getHouseForTeam(team.teamId),
      };
    }
  );

  entries.sort((a, b) => {
    if (b.finalScoreOutOf10 !== a.finalScoreOutOf10) {
      return b.finalScoreOutOf10 - a.finalScoreOutOf10;
    }
    if (b.totalOutOf30 !== a.totalOutOf30) {
      return b.totalOutOf30 - a.totalOutOf30;
    }
    if (b.coding !== a.coding) {
      return b.coding - a.coding;
    }
    if (b.debugging !== a.debugging) {
      return b.debugging - a.debugging;
    }
    return a.teamId.localeCompare(b.teamId);
  });

  return entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
