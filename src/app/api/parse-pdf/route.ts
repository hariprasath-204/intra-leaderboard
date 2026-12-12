import { NextResponse } from "next/server";
import { extractText } from "unpdf";
import { parsePdfTextToScores } from "@/lib/pdf-parser";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const maxScoreRaw = formData.get("maxScore");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a valid PDF file." },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Only .pdf files are supported." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(arrayBuffer);

    const { text } = await extractText(uint8, { mergePages: true });
    const fullText = Array.isArray(text) ? text.join("\n") : String(text ?? "");

    const overrideMax =
      typeof maxScoreRaw === "string" && maxScoreRaw.trim() !== ""
        ? Number(maxScoreRaw)
        : undefined;

    const { teams, detectedMaxScore } = parsePdfTextToScores(
      fullText,
      overrideMax
    );

    if (teams.length === 0) {
      return NextResponse.json(
        {
          error:
            "No team rows were detected. Ensure the PDF contains a Team ID column (e.g. COD26-T01) and numeric scores.",
          rawPreview: fullText.slice(0, 600),
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      fileName: file.name,
      detectedMaxScore,
      teams,
      rawPreview: fullText.slice(0, 600),
    });
  } catch (error) {
    console.error("PDF parse error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Failed to analyze PDF: ${error.message}`
            : "Failed to analyze PDF.",
      },
      { status: 500 }
    );
  }
}
