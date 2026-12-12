"use client";

import React, { useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { isValidTeamName, normalizeTeamId, recalculateEventScores } from "@/lib/pdf-parser";
import { downloadSampleEventPdf } from "@/lib/sample-pdfs";
import { EVENT_LABELS, type EventKey, type EventTeamScore, type EventUploadData } from "@/lib/types";

interface AdminEventUploaderProps {
  eventKey: EventKey;
  existingData?: EventUploadData;
  onSave: (data: EventUploadData) => Promise<void>;
  onClear: (eventKey: EventKey) => Promise<void>;
  nextStepLabel?: string;
  onNextStep?: () => void;
}

export function AdminEventUploader({
  eventKey,
  existingData,
  onSave,
  onClear,
  nextStepLabel,
  onNextStep,
}: AdminEventUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [maxScoreInput, setMaxScoreInput] = useState<string>(
    existingData?.detectedMaxScore ? String(existingData.detectedMaxScore) : ""
  );
  const [draftTeams, setDraftTeams] = useState<EventTeamScore[] | null>(null);
  const [draftFileName, setDraftFileName] = useState<string>("");
  const [draftMaxScore, setDraftMaxScore] = useState<number>(10);
  const [newTeamId, setNewTeamId] = useState<string>("");
  const [newTeamScore, setNewTeamScore] = useState<string>("");

  const displayTeams = draftTeams ?? existingData?.teams ?? [];
  const displayFileName = draftTeams ? draftFileName : existingData?.fileName;
  const label = EVENT_LABELS[eventKey];

  async function analyzeFile(file: File) {
    setError(null);
    setSuccessMsg(null);
    setIsAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (maxScoreInput.trim()) {
        formData.append("maxScore", maxScoreInput.trim());
      }

      const res = await fetch("/api/parse-pdf", {
        method: "POST",
        body: formData,
      });
      const payload = await res.json();

      if (!res.ok) {
        setError(payload.error || "Failed to analyze PDF.");
        return;
      }

      const teams: EventTeamScore[] = payload.teams;
      const detectedMax: number = payload.detectedMaxScore ?? 10;

      setDraftTeams(teams);
      setDraftFileName(payload.fileName || file.name);
      setDraftMaxScore(detectedMax);
      setMaxScoreInput(String(detectedMax));

      setIsSaving(true);
      await onSave({
        event: eventKey,
        fileName: payload.fileName || file.name,
        uploadedAt: new Date().toISOString(),
        detectedMaxScore: detectedMax,
        teams,
      });
      setDraftTeams(null);
      setSuccessMsg(
        `Analyzed ${teams.length} teams from "${file.name}" and saved normalized (/10) scores.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload PDF.");
    } finally {
      setIsAnalyzing(false);
      setIsSaving(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void analyzeFile(file);
    }
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void analyzeFile(file);
    }
  }

  async function handleRecalculateMax() {
    const parsedMax = Number(maxScoreInput);
    if (!Number.isFinite(parsedMax) || parsedMax <= 0) {
      setError("Enter a valid positive Max Score (e.g. 10, 20, 50, 100).");
      return;
    }
    if (displayTeams.length === 0) return;

    setError(null);
    setIsSaving(true);
    try {
      const updated = recalculateEventScores(displayTeams, parsedMax);
      await onSave({
        event: eventKey,
        fileName: displayFileName || `${eventKey}.pdf`,
        uploadedAt: new Date().toISOString(),
        detectedMaxScore: parsedMax,
        teams: updated,
      });
      setDraftMaxScore(parsedMax);
      setDraftTeams(null);
      setSuccessMsg(`Recalculated all ${updated.length} team scores out of ${parsedMax} → /10.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to recalculate.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleScoreEdit(teamId: string, newScore10: number) {
    if (!Number.isFinite(newScore10)) return;
    const clamped = Math.max(0, Math.min(10, Math.round(newScore10 * 100) / 100));
    const updated = displayTeams.map((t) =>
      t.teamId === teamId ? { ...t, scoreOutOf10: clamped } : t
    );
    setIsSaving(true);
    try {
      await onSave({
        event: eventKey,
        fileName: displayFileName || `${eventKey}.pdf`,
        uploadedAt: new Date().toISOString(),
        detectedMaxScore: existingData?.detectedMaxScore ?? draftMaxScore,
        teams: updated,
      });
      setSuccessMsg(`Updated ${teamId} score to ${clamped.toFixed(2)} / 10.`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddTeamRow(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedId = newTeamId.trim();
    const parsedScore = Number(newTeamScore);
    if (!trimmedId) {
      setError("Enter a Team ID (e.g. COD26-T01).");
      return;
    }
    if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 10) {
      setError("Enter a valid score between 0 and 10.");
      return;
    }

    const normalizedId = normalizeTeamId(trimmedId);
    const rounded = Math.round(parsedScore * 100) / 100;
    const filtered = displayTeams.filter((t) => t.teamId !== normalizedId);
    const updated: EventTeamScore[] = [
      ...filtered,
      {
        teamId: normalizedId,
        teamName: `Team ${normalizedId}`,
        rawScore: rounded,
        maxScore: 10,
        scoreOutOf10: rounded,
      },
    ].sort((a, b) => a.teamId.localeCompare(b.teamId));

    setIsSaving(true);
    try {
      await onSave({
        event: eventKey,
        fileName: displayFileName || `${eventKey}-manual.pdf`,
        uploadedAt: new Date().toISOString(),
        detectedMaxScore: existingData?.detectedMaxScore ?? draftMaxScore,
        teams: updated,
      });
      setNewTeamId("");
      setNewTeamScore("");
      setSuccessMsg(`Added ${normalizedId} (${rounded.toFixed(2)} / 10).`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteTeamRow(teamId: string) {
    const updated = displayTeams.filter((t) => t.teamId !== teamId);
    setIsSaving(true);
    try {
      await onSave({
        event: eventKey,
        fileName: displayFileName || `${eventKey}.pdf`,
        uploadedAt: new Date().toISOString(),
        detectedMaxScore: existingData?.detectedMaxScore ?? draftMaxScore,
        teams: updated,
      });
      setSuccessMsg(`Removed ${teamId} from ${label}.`);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="ww-category-badge">Event Scroll • {label}</span>
          <h2 className="mt-2 font-cinzel text-2xl font-bold tracking-wide ww-gold-title">
            {label} PDF Analysis
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Upload the {label} result PDF containing Team IDs (e.g.{" "}
            <code className="text-ww-gold-bright">COD26-T01</code>) and scores.
            Scores are automatically normalized to <strong className="text-ww-gold-light">/10</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => downloadSampleEventPdf(eventKey)}
            className="btn-ww-secondary !px-4 !py-2.5 !text-xs"
          >
            <Download className="h-4 w-4 text-ww-gold" />
            Sample {label} PDF
          </button>
          {existingData && (
            <button
              type="button"
              onClick={() => void onClear(eventKey)}
              className="inline-flex items-center gap-2 rounded-sm border border-red-500/35 bg-red-950/30 px-4 py-2.5 font-cinzel text-xs font-bold uppercase tracking-wider text-red-300 transition hover:border-red-400 hover:bg-red-900/40"
            >
              <Trash2 className="h-4 w-4" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`ww-card-static cursor-pointer p-8 text-center transition-all ${
          isDragging
            ? "border-ww-gold-bright bg-ww-gold/10 shadow-[0_0_30px_rgba(231,202,122,0.25)]"
            : "hover:border-ww-gold-bright/60"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-ww-gold-border bg-ww-elevated/80 text-ww-gold-bright shadow-[0_0_20px_rgba(197,160,89,0.2)]">
          {isAnalyzing ? (
            <Loader2 className="h-7 w-7 animate-spin" />
          ) : (
            <Upload className="h-7 w-7" />
          )}
        </div>

        <h3 className="mt-4 font-cinzel text-lg font-bold text-ww-gold-light">
          {isAnalyzing
            ? `Analyzing ${label} Scroll...`
            : existingData
            ? `Replace ${label} PDF File`
            : `Drop ${label} PDF Here or Click to Browse`}
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Accepts <span className="text-slate-200">.pdf</span> with Team ID column (
          <code className="text-ww-gold">COD26-T01</code>,{" "}
          <code className="text-ww-gold">COD26-T02</code>, ...) and marks/points
        </p>

        {existingData && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-950/40 px-4 py-1.5 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              Loaded: <strong>{existingData.fileName}</strong> ({existingData.teams.length}{" "}
              teams)
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded border border-emerald-500/40 bg-emerald-950/35 px-4 py-3 text-sm text-emerald-200">
          <Sparkles className="h-4 w-4 shrink-0 text-ww-gold-bright" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Extracted Teams Table + Manual Add */}
      <div className="ww-card-static overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ww-gold-border/60 bg-ww-surface/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <FileText className="h-4 w-4 text-ww-gold" />
            <span className="font-cinzel text-sm font-bold tracking-wider text-ww-gold-light">
              Extracted {label} Scores ({displayTeams.length} Teams)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {displayTeams.length > 0 && (
              <>
                <label className="text-xs text-slate-400" htmlFor={`max-${eventKey}`}>
                  PDF Max Marks:
                </label>
                <input
                  id={`max-${eventKey}`}
                  type="number"
                  min={1}
                  step="any"
                  value={maxScoreInput}
                  onChange={(e) => setMaxScoreInput(e.target.value)}
                  placeholder="10"
                  className="ww-input w-20 px-2.5 py-1 text-center text-xs"
                />
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleRecalculateMax()}
                  className="inline-flex items-center gap-1.5 rounded border border-ww-gold-border bg-ww-elevated px-3 py-1.5 font-cinzel text-[11px] font-bold uppercase tracking-wider text-ww-gold-bright transition hover:border-ww-gold-bright hover:bg-ww-gold/15 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isSaving ? "animate-spin" : ""}`} />
                  Normalize /10
                </button>
              </>
            )}
            {onNextStep && nextStepLabel && displayTeams.length > 0 && (
              <button
                type="button"
                onClick={onNextStep}
                className="btn-ww-primary !px-3.5 !py-1.5 !text-[11px]"
              >
                {nextStepLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Quick Manual Add Team Row */}
        <form
          onSubmit={(e) => void handleAddTeamRow(e)}
          className="flex flex-wrap items-center gap-2.5 border-b border-ww-gold-border/30 bg-ww-void/50 px-5 py-3"
        >
          <span className="font-cinzel text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Quick Add Team:
          </span>
          <input
            type="text"
            value={newTeamId}
            onChange={(e) => setNewTeamId(e.target.value)}
            placeholder="Team ID (e.g. COD26-T01)"
            className="ww-input w-44 px-3 py-1.5 font-mono text-xs"
          />
          <input
            type="number"
            min={0}
            max={10}
            step={0.01}
            value={newTeamScore}
            onChange={(e) => setNewTeamScore(e.target.value)}
            placeholder="Score /10"
            className="ww-input w-28 px-3 py-1.5 font-mono text-xs"
          />
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1 rounded border border-ww-gold-border bg-ww-elevated px-3 py-1.5 font-cinzel text-[11px] font-bold uppercase tracking-wider text-ww-gold-bright transition hover:border-ww-gold-bright hover:bg-ww-gold/15 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add / Update
          </button>
        </form>

        {displayTeams.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ww-gold-border/40 bg-ww-void/70 font-cinzel text-[11px] uppercase tracking-widest text-ww-gold">
                  <th className="px-5 py-3">#</th>
                  <th className="px-5 py-3">Team ID</th>
                  <th className="px-5 py-3">Team Name</th>
                  <th className="px-5 py-3 text-right">Raw Score</th>
                  <th className="px-5 py-3 text-right">Normalized (/10)</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ww-gold-border/20">
                {displayTeams.map((team, idx) => (
                  <tr
                    key={team.teamId}
                    className="transition-colors hover:bg-ww-elevated/60"
                  >
                    <td className="px-5 py-3 font-mono text-xs text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-5 py-3 font-mono font-semibold text-ww-gold-bright">
                      {team.teamId}
                    </td>
                    <td className="px-5 py-3 text-slate-300">
                      {isValidTeamName(team.teamName, team.teamId)
                        ? team.teamName
                        : "—"}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-slate-300">
                      {team.rawScore} / {team.maxScore}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.01}
                        defaultValue={team.scoreOutOf10}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val !== team.scoreOutOf10) {
                            void handleScoreEdit(team.teamId, val);
                          }
                        }}
                        className="ww-input w-20 px-2 py-1 text-right font-mono text-sm font-bold text-ww-gold-light"
                      />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteTeamRow(team.teamId)}
                        title={`Remove ${team.teamId}`}
                        className="rounded p-1.5 text-slate-400 transition hover:bg-red-950/50 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
