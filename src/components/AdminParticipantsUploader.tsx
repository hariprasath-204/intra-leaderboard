"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Search,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { parseParticipantsCsv, validateEmail } from "@/lib/participants-csv";
import { saveParticipants } from "@/lib/feedback-store";
import type { ParticipantRecord } from "@/lib/types";

interface AdminParticipantsUploaderProps {
  participants: ParticipantRecord[];
  onChange: (next: ParticipantRecord[]) => void;
}

export function AdminParticipantsUploader({
  participants,
  onChange,
}: AdminParticipantsUploaderProps) {
  const [query, setQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const invalidCount = useMemo(
    () => participants.filter((p) => !validateEmail(p.email).valid).length,
    [participants]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter(
      (p) =>
        p.rollNo.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.teamId.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
    );
  }, [participants, query]);

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setIsSaving(true);
    try {
      const text = await file.text();
      const parsed = parseParticipantsCsv(text);
      if (parsed.length === 0) {
        setErrorMsg(
          "No participant rows found. Please check that the CSV matches your team export format."
        );
        return;
      }
      await saveParticipants(parsed);
      onChange(parsed);
      setStatusMsg(
        `Saved ${parsed.length} participants from "${file.name}" to Firebase.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to parse or save CSV."
      );
    } finally {
      setIsSaving(false);
      e.target.value = "";
    }
  }

  async function handleEmailFix(rollNo: string, nextEmail: string) {
    const updated = participants.map((p) =>
      p.rollNo === rollNo ? { ...p, email: nextEmail.trim() } : p
    );
    onChange(updated);
    await saveParticipants(updated);
  }

  async function handleDeleteParticipant(rollNo: string) {
    setIsSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const updated = participants.filter((p) => p.rollNo !== rollNo);
      await saveParticipants(updated);
      onChange(updated);
      setStatusMsg(`Removed participant ${rollNo} from Firebase.`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteAllParticipants() {
    if (participants.length === 0) return;
    setIsSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await saveParticipants([]);
      onChange([]);
      setStatusMsg("Deleted all participants from Firebase.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="ww-card-static rounded-md p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="ww-category-badge">Participant Directory</span>
            <h2 className="mt-2 font-cinzel text-xl font-extrabold uppercase tracking-wider text-[#ffd700]">
              Upload Participants CSV
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Upload your registration CSV (`Team ID`, `College`, `Department`,
              `Member 1 &amp; 2 Name / Roll No / Email / Mobile`). Participants
              can enter their Roll No on `/feedback` to auto-fill and edit
              their details.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="btn-ww-primary cursor-pointer !px-4 !py-2.5 !text-xs">
              <Upload className="h-4 w-4" />
              <span>{isSaving ? "Uploading..." : "Upload CSV File"}</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleCsvUpload(e)}
                className="hidden"
              />
            </label>

            {participants.length > 0 && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleDeleteAllParticipants()}
                className="inline-flex items-center gap-1.5 rounded border border-red-500/40 bg-red-950/30 px-4 py-2.5 font-cinzel text-xs font-bold uppercase tracking-wider text-red-300 transition hover:border-red-400 hover:bg-red-950/50 disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete All Users</span>
              </button>
            )}
          </div>
        </div>

        {statusMsg && (
          <div className="mt-4 flex items-center gap-2 rounded border border-emerald-500/40 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded border border-ww-gold-border/30 bg-ww-void/70 p-3.5">
            <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Total Participants
            </p>
            <p className="mt-1 flex items-center gap-2 font-mono text-2xl font-black text-[#ffd700]">
              <Users className="h-5 w-5" />
              {participants.length}
            </p>
          </div>
          <div className="rounded border border-ww-gold-border/30 bg-ww-void/70 p-3.5">
            <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Valid Emails
            </p>
            <p className="mt-1 font-mono text-2xl font-black text-emerald-400">
              {participants.length - invalidCount}
            </p>
          </div>
          <div className="rounded border border-ww-gold-border/30 bg-ww-void/70 p-3.5">
            <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Flagged Emails
            </p>
            <p
              className={`mt-1 font-mono text-2xl font-black ${
                invalidCount > 0 ? "text-amber-400" : "text-slate-400"
              }`}
            >
              {invalidCount}
            </p>
          </div>
        </div>
      </div>

      {participants.length > 0 ? (
        <div className="ww-card-static overflow-hidden rounded-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ww-gold-border/30 bg-ww-surface/80 px-5 py-3.5">
            <span className="flex items-center gap-2 font-cinzel text-xs font-bold uppercase tracking-wider text-ww-gold-light">
              <FileSpreadsheet className="h-4 w-4" />
              Showing {filtered.length} of {participants.length} Participants
            </span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search roll no, name, team..."
                className="ww-input py-1.5 pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          <div className="max-h-[480px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-ww-void">
                <tr className="border-b border-ww-gold-border/40 font-cinzel text-[10px] uppercase tracking-widest text-ww-gold">
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Email (Editable)</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ww-gold-border/20">
                {filtered.map((p) => {
                  const emailCheck = validateEmail(p.email);
                  return (
                    <tr
                      key={p.rollNo}
                      className={
                        emailCheck.valid ? "" : "bg-amber-950/20"
                      }
                    >
                      <td className="px-4 py-2.5 font-mono font-bold text-ww-gold-bright">
                        {p.rollNo}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-100">
                        {p.name}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {p.teamId}
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">
                        {p.department}
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="email"
                          defaultValue={p.email}
                          onBlur={(e) => {
                            if (e.target.value.trim() !== p.email) {
                              void handleEmailFix(p.rollNo, e.target.value);
                            }
                          }}
                          className={`ww-input w-full min-w-[190px] px-2.5 py-1 text-xs sm:w-56 ${
                            !emailCheck.valid
                              ? "!border-amber-400 text-amber-200"
                              : ""
                          }`}
                        />
                        {!emailCheck.valid && (
                          <p className="mt-1 flex items-center gap-1 text-[10px] text-amber-300">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span>
                              {emailCheck.reason}
                              {emailCheck.suggestion
                                ? ` Try ${emailCheck.suggestion}`
                                : ""}
                            </span>
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-300">
                        {p.mobile}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleDeleteParticipant(p.rollNo)}
                          className="rounded border border-red-500/30 p-1.5 text-red-300 transition hover:border-red-400 hover:bg-red-950/40 disabled:opacity-40"
                          title={`Delete ${p.rollNo}`}
                          aria-label={`Delete ${p.rollNo}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
