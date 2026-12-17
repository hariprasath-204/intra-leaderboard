import type { CategoryKey, LeaderboardEntry, ParticipantRecord } from "./types";

/** Parses a single CSV line respecting quoted values and escaped quotes. */
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function normalizeRollNo(raw: string): string {
  return raw.trim().toUpperCase();
}

/**
 * Classifies a participant as "ug" or "pg" from Roll No (e.g. 24U/25U -> ug, 26P -> pg),
 * falling back to department text if needed.
 */
export function detectCategoryFromRollNo(
  rollNo: string,
  department?: string
): CategoryKey {
  const clean = normalizeRollNo(rollNo);
  if (/^\d{2}P/i.test(clean)) return "pg";
  if (/^\d{2}U/i.test(clean)) return "ug";
  if (department && /\b(pg|mca|m\.?\s*sc)\b/i.test(department)) return "pg";
  return "ug";
}

/** Builds a Team ID -> "ug" | "pg" lookup map from uploaded CSV participants. */
export function buildTeamCategoryMap(
  participants: ParticipantRecord[]
): Map<string, CategoryKey> {
  const map = new Map<string, CategoryKey>();
  for (const p of participants) {
    const teamKey = p.teamId.trim().toUpperCase();
    if (!teamKey) continue;
    const cat = detectCategoryFromRollNo(p.rollNo, p.department);
    if (cat === "pg") {
      map.set(teamKey, "pg");
    } else if (!map.has(teamKey)) {
      map.set(teamKey, "ug");
    }
  }
  return map;
}

/** Filters and re-ranks leaderboard entries for a specific category ("ug" or "pg"). */
export function filterLeaderboardByCategory(
  leaderboard: LeaderboardEntry[],
  participants: ParticipantRecord[],
  category: CategoryKey
): LeaderboardEntry[] {
  const teamMap = buildTeamCategoryMap(participants);
  const filtered = leaderboard.filter((row) => {
    const cat = teamMap.get(row.teamId.trim().toUpperCase()) ?? "ug";
    return cat === category;
  });
  return filtered.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));
}

const DOMAIN_TYPO_MAP: Record<string, string> = {
  "anjaconline.o4g": "anjaconline.org",
  "anjaconline.con": "anjaconline.org",
  "anjaconline.ogr": "anjaconline.org",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.co": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "outlok.com": "outlook.com",
};

/** Validates an email address and detects common domain/TLD typos like `.o4g`. */
export function validateEmail(email: string): {
  valid: boolean;
  reason?: string;
  suggestion?: string;
} {
  const trimmed = email.trim();
  if (!trimmed) {
    return { valid: false, reason: "Email address is required." };
  }

  const basicRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!basicRegex.test(trimmed)) {
    return {
      valid: false,
      reason: "Invalid email format (example: name@domain.com).",
    };
  }

  const [localPart, domainRaw] = trimmed.split("@");
  const domain = domainRaw.toLowerCase();

  if (DOMAIN_TYPO_MAP[domain]) {
    const fixedDomain = DOMAIN_TYPO_MAP[domain];
    return {
      valid: false,
      reason: `Possible typo in domain "${domain}".`,
      suggestion: `${localPart}@${fixedDomain}`,
    };
  }

  const domainParts = domain.split(".");
  const tld = domainParts[domainParts.length - 1];
  if (/\d/.test(tld)) {
    return {
      valid: false,
      reason: `Domain ending ".${tld}" contains numbers and looks incorrect.`,
    };
  }

  return { valid: true };
}

/**
 * Parses team registration CSV into individual participant records keyed by Roll No.
 * Supports:
 * Team ID, College / Institution Name, Department,
 * Member 1 Name, Member 1 Roll No, Member 1 Email, Member 1 Mobile,
 * Member 2 Name, Member 2 Roll No, Member 2 Email, Member 2 Mobile
 */
export function parseParticipantsCsv(csvText: string): ParticipantRecord[] {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const colIndex = (needle: string, fallback: number) => {
    const idx = headers.findIndex((h) => h.includes(needle));
    return idx >= 0 ? idx : fallback;
  };

  const iTeamId = colIndex("team id", 0);
  const iCollege = colIndex("college", 1);
  const iDept = colIndex("department", 2);
  const iM1Name = colIndex("member 1 name", 3);
  const iM1Roll = colIndex("member 1 roll", 4);
  const iM1Email = colIndex("member 1 email", 5);
  const iM1Mobile = colIndex("member 1 mobile", 6);
  const iM2Name = colIndex("member 2 name", 7);
  const iM2Roll = colIndex("member 2 roll", 8);
  const iM2Email = colIndex("member 2 email", 9);
  const iM2Mobile = colIndex("member 2 mobile", 10);

  const byRoll = new Map<string, ParticipantRecord>();

  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvLine(lines[r]);
    if (cols.length < 5) continue;

    const teamId = (cols[iTeamId] ?? "").trim().toUpperCase();
    const college = (cols[iCollege] ?? "").trim();
    const department = (cols[iDept] ?? "").trim();

    const members: Array<{
      slot: 1 | 2;
      name: string;
      rollNo: string;
      email: string;
      mobile: string;
    }> = [
      {
        slot: 1,
        name: cols[iM1Name] ?? "",
        rollNo: cols[iM1Roll] ?? "",
        email: cols[iM1Email] ?? "",
        mobile: cols[iM1Mobile] ?? "",
      },
      {
        slot: 2,
        name: cols[iM2Name] ?? "",
        rollNo: cols[iM2Roll] ?? "",
        email: cols[iM2Email] ?? "",
        mobile: cols[iM2Mobile] ?? "",
      },
    ];

    for (const m of members) {
      const rollNo = normalizeRollNo(m.rollNo);
      if (!rollNo) continue;
      byRoll.set(rollNo, {
        rollNo,
        name: m.name.trim(),
        email: m.email.trim(),
        mobile: m.mobile.trim(),
        teamId,
        college,
        department,
        memberSlot: m.slot,
      });
    }
  }

  return Array.from(byRoll.values());
}
