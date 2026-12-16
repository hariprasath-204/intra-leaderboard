"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardList,
  Plus,
  Trash2,
} from "lucide-react";
import { saveFeedbackQuestions } from "@/lib/feedback-store";
import type { FeedbackQuestion, FeedbackQuestionType } from "@/lib/types";

interface AdminFeedbackQuestionsProps {
  questions: FeedbackQuestion[];
  onChange: (next: FeedbackQuestion[]) => void;
}

export function AdminFeedbackQuestions({
  questions,
  onChange,
}: AdminFeedbackQuestionsProps) {
  const [label, setLabel] = useState("");
  const [type, setType] = useState<FeedbackQuestionType>("text");
  const [optionsText, setOptionsText] = useState("");
  const [required, setRequired] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function persist(next: FeedbackQuestion[], msg: string) {
    setIsSaving(true);
    setStatusMsg(null);
    try {
      await saveFeedbackQuestions(next);
      onChange(next);
      setStatusMsg(msg);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) return;

    const options =
      type === "choice"
        ? optionsText
            .split(",")
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined;

    if (type === "choice" && (!options || options.length < 2)) {
      setStatusMsg("Please enter at least 2 comma-separated choices.");
      return;
    }

    const newQ: FeedbackQuestion = {
      id: `q_${Date.now()}`,
      label: trimmed,
      type,
      required,
      ...(options ? { options } : {}),
    };

    await persist([...questions, newQ], `Added question "${trimmed}".`);
    setLabel("");
    setOptionsText("");
  }

  async function handleDelete(id: string) {
    await persist(
      questions.filter((q) => q.id !== id),
      "Removed question."
    );
  }

  async function handleToggleRequired(id: string) {
    await persist(
      questions.map((q) => (q.id === id ? { ...q, required: !q.required } : q)),
      "Updated question requirement."
    );
  }

  async function handleMove(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    const copy = [...questions];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    await persist(copy, "Updated question order.");
  }

  return (
    <div className="space-y-6">
      <div className="ww-card-static rounded-md p-6">
        <span className="ww-category-badge">Feedback Form Builder</span>
        <h2 className="mt-2 font-cinzel text-xl font-extrabold uppercase tracking-wider text-[#ffd700]">
          Custom Feedback Questions
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Questions added here appear automatically on `/feedback` right after
          the participant verifies their Roll No and rates the website.
        </p>

        <form
          onSubmit={(e) => void handleAdd(e)}
          className="mt-5 grid grid-cols-1 gap-3 border-t border-ww-gold-border/25 pt-5 sm:grid-cols-12"
        >
          <div className="sm:col-span-6">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Question Text *
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. How was the event coordination?"
              className="ww-input w-full px-3 py-2 text-xs"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Answer Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as FeedbackQuestionType)}
              className="ww-input w-full px-3 py-2 text-xs"
            >
              <option value="text">Text Answer</option>
              <option value="rating">1–5 Star Rating</option>
              <option value="choice">Multiple Choice</option>
            </select>
          </div>

          <div className="flex items-end gap-2 sm:col-span-3">
            <label className="flex cursor-pointer items-center gap-1.5 rounded border border-ww-gold-border/30 bg-ww-void/70 px-3 py-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
              />
              <span>Required</span>
            </label>
            <button
              type="submit"
              disabled={isSaving}
              className="btn-ww-primary flex-1 !px-3 !py-2 !text-xs disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </div>

          {type === "choice" && (
            <div className="sm:col-span-12">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Choices (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                placeholder="e.g. Excellent, Good, Average, Needs Improvement"
                className="ww-input w-full px-3 py-2 text-xs"
              />
            </div>
          )}
        </form>

        {statusMsg && (
          <div className="mt-4 flex items-center gap-2 rounded border border-emerald-500/40 bg-emerald-950/30 px-4 py-2 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}
      </div>

      {questions.length === 0 ? (
        <div className="ww-card-static rounded-md p-10 text-center">
          <ClipboardList className="mx-auto h-9 w-9 text-ww-gold/60" />
          <p className="mt-3 font-cinzel text-sm font-bold text-ww-gold-light">
            No Custom Questions Added Yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Currently `/feedback` uses the default Website Star Rating &amp;
            Feedback box. Add custom questions above anytime.
          </p>
        </div>
      ) : (
        <div className="ww-card-static divide-y divide-ww-gold-border/20 overflow-hidden rounded-md">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-ww-gold">
                    Q{idx + 1}.
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {q.label}
                  </span>
                  {q.required && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      Required
                    </span>
                  )}
                </div>
                <p className="mt-1 font-mono text-[11px] text-slate-400">
                  Type: {q.type.toUpperCase()}
                  {q.options && q.options.length > 0
                    ? ` • Options: ${q.options.join(", ")}`
                    : ""}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0 || isSaving}
                  onClick={() => void handleMove(idx, -1)}
                  className="rounded border border-ww-gold-border/30 p-1.5 text-slate-300 hover:border-ww-gold-bright disabled:opacity-30"
                  title="Move Up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === questions.length - 1 || isSaving}
                  onClick={() => void handleMove(idx, 1)}
                  className="rounded border border-ww-gold-border/30 p-1.5 text-slate-300 hover:border-ww-gold-bright disabled:opacity-30"
                  title="Move Down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleToggleRequired(q.id)}
                  className="rounded border border-ww-gold-border/30 px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:border-ww-gold-bright"
                >
                  {q.required ? "Make Optional" : "Make Required"}
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleDelete(q.id)}
                  className="rounded border border-red-500/30 p-1.5 text-red-300 hover:bg-red-950/40"
                  title="Delete Question"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
