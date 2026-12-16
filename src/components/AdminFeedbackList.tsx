"use client";

import React, { useMemo } from "react";
import { Download, MailCheck, MessageSquare, Star } from "lucide-react";
import type { FeedbackSubmission } from "@/lib/types";

interface AdminFeedbackListProps {
  feedbacks: FeedbackSubmission[];
}

export function AdminFeedbackList({ feedbacks }: AdminFeedbackListProps) {
  const avgRating = useMemo(() => {
    if (feedbacks.length === 0) return 0;
    const sum = feedbacks.reduce((acc, f) => acc + f.rating, 0);
    return sum / feedbacks.length;
  }, [feedbacks]);

  function exportCsv() {
    if (feedbacks.length === 0) return;
    const headers = [
      "Roll No",
      "Name",
      "Team ID",
      "Email",
      "Rating",
      "Award",
      "Email Sent",
      "Feedback",
      "Submitted At",
    ];
    const rows = feedbacks.map((f) => [
      f.rollNo,
      `"${f.name.replace(/"/g, '""')}"`,
      f.teamId,
      f.email,
      f.rating,
      `"${f.award.replace(/"/g, '""')}"`,
      f.emailSent ? "Yes" : "No",
      `"${[
        f.feedback,
        ...(f.customAnswers
          ? Object.entries(f.customAnswers).map(([k, v]) => `${k}: ${v}`)
          : []),
      ]
        .filter(Boolean)
        .join(" | ")
        .replace(/"/g, '""')}"`,
      f.submittedAt,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "codathon2k26_feedbacks.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="ww-category-badge">Event Telemetry</span>
          <h2 className="mt-2 font-cinzel text-xl font-extrabold uppercase tracking-wider text-[#ffd700]">
            Participant Feedbacks &amp; Ratings
          </h2>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={feedbacks.length === 0}
          className="btn-ww-primary !px-4 !py-2 !text-xs disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="ww-card-static rounded-md p-4">
          <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Total Feedbacks
          </p>
          <p className="mt-1 font-mono text-2xl font-black text-[#ffd700]">
            {feedbacks.length}
          </p>
        </div>
        <div className="ww-card-static rounded-md p-4">
          <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Average Rating
          </p>
          <p className="mt-1 flex items-center gap-2 font-mono text-2xl font-black text-emerald-400">
            <Star className="h-5 w-5 fill-emerald-400" />
            {avgRating.toFixed(1)} / 5
          </p>
        </div>
        <div className="ww-card-static rounded-md p-4">
          <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Emails Sent
          </p>
          <p className="mt-1 flex items-center gap-2 font-mono text-2xl font-black text-slate-100">
            <MailCheck className="h-5 w-5 text-ww-gold" />
            {feedbacks.filter((f) => f.emailSent).length}
          </p>
        </div>
      </div>

      {feedbacks.length === 0 ? (
        <div className="ww-card-static rounded-md p-10 text-center">
          <MessageSquare className="mx-auto h-9 w-9 text-ww-gold/60" />
          <p className="mt-3 font-cinzel text-sm font-bold text-ww-gold-light">
            No Feedbacks Submitted Yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Share `/feedback` with participants so they can verify their details,
            rate the event, and receive their E-Certificate.
          </p>
        </div>
      ) : (
        <div className="ww-card-static overflow-hidden rounded-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-ww-gold-border/40 bg-ww-void/80 font-cinzel text-[10px] uppercase tracking-widest text-ww-gold">
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Feedback</th>
                  <th className="px-4 py-3">Email Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ww-gold-border/20">
                {feedbacks.map((f) => (
                  <tr key={f.rollNo}>
                    <td className="px-4 py-3 font-mono font-bold text-ww-gold-bright">
                      {f.rollNo}
                    </td>
                    <td className="px-4 py-3 text-slate-100">{f.name}</td>
                    <td className="px-4 py-3 text-slate-300">{f.email}</td>
                    <td className="px-4 py-3 font-mono font-bold text-[#ffd700]">
                      {"★".repeat(f.rating)}
                      <span className="text-slate-600">
                        {"★".repeat(Math.max(0, 5 - f.rating))}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-slate-300">
                      <p>{f.feedback || "—"}</p>
                      {f.customAnswers &&
                        Object.keys(f.customAnswers).length > 0 && (
                          <div className="mt-1 space-y-0.5 border-t border-ww-gold-border/20 pt-1 text-[11px] text-slate-400">
                            {Object.entries(f.customAnswers).map(([q, a]) => (
                              <p key={q}>
                                <span className="text-ww-gold-light">{q}:</span>{" "}
                                {a}
                              </p>
                            ))}
                          </div>
                        )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                          f.emailSent
                            ? "bg-emerald-950/50 text-emerald-300"
                            : "bg-amber-950/50 text-amber-300"
                        }`}
                      >
                        {f.emailSent ? "Sent" : "Downloaded"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
