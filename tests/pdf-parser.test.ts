import assert from "node:assert/strict";
import test from "node:test";
import {
  buildLeaderboard,
  normalizeTeamId,
  normalizeTo10,
  parsePdfTextToScores,
} from "../src/lib/pdf-parser.ts";

test("normalizeTeamId normalizes COD26 team formats", () => {
  assert.equal(normalizeTeamId("cod26-t1"), "COD26-T01");
  assert.equal(normalizeTeamId("COD26_T04"), "COD26-T04");
  assert.equal(normalizeTeamId("T7"), "COD26-T07");
});

test("normalizeTo10 scales scores properly and clamps", () => {
  assert.equal(normalizeTo10(8.5, 10), 8.5);
  assert.equal(normalizeTo10(45, 50), 9);
  assert.equal(normalizeTo10(12, 10), 10);
});

test("parsePdfTextToScores extracts Team ID, Team Name, and /10 score", () => {
  const sample = `
    INTRA-CODATHON 2K26 - QUIZ SCORES (/10)
    COD26-T01  Order of Phoenix   9.2 / 10
    COD26-T02  Elder Wand Devs    8.8 / 10
    COD26-T03  Lumos Logic        9.0 / 10
  `;
  const result = parsePdfTextToScores(sample);
  assert.equal(result.detectedMaxScore, 10);
  assert.equal(result.teams.length, 3);
  assert.equal(result.teams[0].teamId, "COD26-T01");
  assert.equal(result.teams[0].teamName, "Order of Phoenix");
  assert.equal(result.teams[0].scoreOutOf10, 9.2);
});

test("parsePdfTextToScores auto-normalizes /50 scores to /10", () => {
  const sample = `
    CODATHON 2K26 CODING (Out of 50)
    COD26-T01  Alpha  45
    COD26-T02  Beta   40
  `;
  const result = parsePdfTextToScores(sample);
  assert.equal(result.detectedMaxScore, 50);
  assert.equal(result.teams[0].scoreOutOf10, 9);
  assert.equal(result.teams[1].scoreOutOf10, 8);
});

test("buildLeaderboard computes /30, /10 final score, and sorts top-to-bottom", () => {
  const lb = buildLeaderboard({
    quiz: {
      event: "quiz",
      fileName: "quiz.pdf",
      uploadedAt: "2026-12-12T00:00:00Z",
      detectedMaxScore: 10,
      teams: [
        { teamId: "COD26-T01", teamName: "Phoenix", rawScore: 9, maxScore: 10, scoreOutOf10: 9 },
        { teamId: "COD26-T02", teamName: "Elder", rawScore: 10, maxScore: 10, scoreOutOf10: 10 },
      ],
    },
    coding: {
      event: "coding",
      fileName: "coding.pdf",
      uploadedAt: "2026-12-12T00:00:00Z",
      detectedMaxScore: 10,
      teams: [
        { teamId: "COD26-T01", teamName: "Phoenix", rawScore: 8, maxScore: 10, scoreOutOf10: 8 },
        { teamId: "COD26-T02", teamName: "Elder", rawScore: 9, maxScore: 10, scoreOutOf10: 9 },
      ],
    },
    debugging: {
      event: "debugging",
      fileName: "debug.pdf",
      uploadedAt: "2026-12-12T00:00:00Z",
      detectedMaxScore: 10,
      teams: [
        { teamId: "COD26-T01", teamName: "Phoenix", rawScore: 7, maxScore: 10, scoreOutOf10: 7 },
        { teamId: "COD26-T02", teamName: "Elder", rawScore: 8, maxScore: 10, scoreOutOf10: 8 },
      ],
    },
  });

  assert.equal(lb.length, 2);
  assert.equal(lb[0].teamId, "COD26-T02");
  assert.equal(lb[0].rank, 1);
  assert.equal(lb[0].totalOutOf30, 27);
  assert.equal(lb[0].finalScoreOutOf10, 9);

  assert.equal(lb[1].teamId, "COD26-T01");
  assert.equal(lb[1].rank, 2);
  assert.equal(lb[1].totalOutOf30, 24);
  assert.equal(lb[1].finalScoreOutOf10, 8);
});

test("parsePdfTextToScores reads final-score column even with extra columns", () => {
  const sample = `
    Team ID  |  Team Name         |  Raw Marks  |  final-score  |  Status
    COD26-T01 |  Order of Phoenix  |  46/50      |  9.2          |  Pass
    COD26-T02 |  Elder Wand Devs   |  44/50      |  8.8          |  Pass
  `;
  const result = parsePdfTextToScores(sample);
  assert.equal(result.teams.length, 2);
  assert.equal(result.teams[0].teamId, "COD26-T01");
  assert.equal(result.teams[0].teamName, "Order of Phoenix");
  assert.equal(result.teams[0].scoreOutOf10, 9.2);
  assert.equal(result.teams[1].teamId, "COD26-T02");
  assert.equal(result.teams[1].scoreOutOf10, 8.8);
});

test("parsePdfTextToScores ignores numeric/question stats in teamName position", () => {
  const sample = `
    COD26-T01  5 0 0.75  9.2
    COD26-T02  Q1:2/3 (2/15)  8.5
  `;
  const result = parsePdfTextToScores(sample);
  assert.equal(result.teams.length, 2);
  assert.equal(result.teams[0].teamName, "Team COD26-T01");
  assert.equal(result.teams[0].scoreOutOf10, 9.2);
  assert.equal(result.teams[1].teamName, "Team COD26-T02");
  assert.equal(result.teams[1].scoreOutOf10, 8.5);
});
