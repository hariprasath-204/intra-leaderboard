import { jsPDF } from "jspdf";
import type { EventKey } from "./types";

const SAMPLE_TEAMS: Array<{
  teamId: string;
  teamName: string;
  quiz: number;
  coding: number;
  debugging: number;
}> = [
  { teamId: "COD26-T01", teamName: "Order of Phoenix", quiz: 9.2, coding: 9.6, debugging: 9.4 },
  { teamId: "COD26-T02", teamName: "Elder Wand Devs", quiz: 8.8, coding: 9.4, debugging: 9.1 },
  { teamId: "COD26-T03", teamName: "Lumos Logic", quiz: 9.0, coding: 8.7, debugging: 8.9 },
  { teamId: "COD26-T04", teamName: "Marauder Stack", quiz: 8.4, coding: 8.5, debugging: 8.2 },
  { teamId: "COD26-T05", teamName: "Horcrux Hackers", quiz: 7.9, coding: 8.3, debugging: 8.6 },
  { teamId: "COD26-T06", teamName: "Patronus Bytes", quiz: 8.1, coding: 7.8, debugging: 7.9 },
  { teamId: "COD26-T07", teamName: "Felix Felicis", quiz: 7.5, coding: 7.6, debugging: 8.0 },
  { teamId: "COD26-T08", teamName: "Golden Snitch", quiz: 7.2, coding: 7.4, debugging: 7.1 },
];

export function downloadSampleEventPdf(event: EventKey): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const titleMap: Record<EventKey, string> = {
    quiz: "INTRA-CODATHON 2K26 - QUIZ EVENT SCORES (/10)",
    coding: "INTRA-CODATHON 2K26 - CODING EVENT SCORES (/10)",
    debugging: "INTRA-CODATHON 2K26 - DEBUGGING EVENT SCORES (/10)",
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(titleMap[event], 40, 55);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Team ID        Team Name                  final-score (/10)", 40, 90);
  doc.line(40, 96, 540, 96);

  let y = 118;
  for (const row of SAMPLE_TEAMS) {
    const score = row[event];
    const line = `${row.teamId}   ${row.teamName.padEnd(26, " ")} ${score.toFixed(1)} / 10`;
    doc.text(line, 40, y);
    y += 24;
  }

  doc.save(`codathon-2k26-${event}-scores.pdf`);
}
