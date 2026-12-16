"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  FileDown,
  Loader2,
  Mail,
  Search,
  Send,
  Star,
} from "lucide-react";
import { BinaryBackground } from "@/components/BinaryBackground";
import { CircuitBackground } from "@/components/CircuitBackground";
import { EventHeading } from "@/components/EventHeading";
import { MagicalBackdrop } from "@/components/MagicalBackdrop";
import {
  downloadCertificateAsPdf,
  renderCertificateFromTemplate,
} from "@/lib/certificate-renderer";
import {
  loadCertificateTemplate,
  loadFeedbackQuestions,
  loadIndividualCertificate,
  loadParticipants,
  saveFeedback,
} from "@/lib/feedback-store";
import { normalizeRollNo, validateEmail } from "@/lib/participants-csv";
import { loadCodathonState } from "@/lib/store";
import type {
  CertificateTemplateConfig,
  CodathonState,
  FeedbackQuestion,
  ParticipantRecord,
} from "@/lib/types";

export default function FeedbackPage() {
  const [participants, setParticipants] = useState<ParticipantRecord[]>([]);
  const [template, setTemplate] = useState<CertificateTemplateConfig | null>(
    null
  );
  const [codathonState, setCodathonState] = useState<CodathonState | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);

  const [rollInput, setRollInput] = useState("");
  const [matchedFromCsv, setMatchedFromCsv] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);

  const [name, setName] = useState("");
  const [teamId, setTeamId] = useState("");
  const [college, setCollege] = useState("");
  const [department, setDepartment] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");

  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [questions, setQuestions] = useState<FeedbackQuestion[]>([]);
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>(
    {}
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [certificateUrl, setCertificateUrl] = useState<string | null>(null);
  const [emailNotice, setEmailNotice] = useState<{
    sent: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    void Promise.all([
      loadParticipants(),
      loadCertificateTemplate(),
      loadCodathonState(),
      loadFeedbackQuestions(),
    ]).then(([parts, tpl, state, qs]) => {
      if (mounted) {
        setParticipants(parts);
        setTemplate(tpl);
        setCodathonState(state);
        setQuestions(qs);
        setIsLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const participantMap = useMemo(() => {
    const map = new Map<string, ParticipantRecord>();
    for (const p of participants) {
      map.set(normalizeRollNo(p.rollNo), p);
    }
    return map;
  }, [participants]);

  function handleRollChange(raw: string) {
    const normalized = raw.toUpperCase();
    setRollInput(normalized);
    const match = participantMap.get(normalizeRollNo(normalized));
    if (match) {
      setMatchedFromCsv(true);
      setName(match.name);
      setTeamId(match.teamId);
      setCollege(match.college);
      setDepartment(match.department);
      setEmail(match.email);
      setMobile(match.mobile);
    } else {
      if (matchedFromCsv) {
        setName("");
        setTeamId("");
        setCollege("");
        setDepartment("");
        setEmail("");
        setMobile("");
      }
      setMatchedFromCsv(false);
    }
  }

  const emailCheck = useMemo(() => validateEmail(email), [email]);

  const computedAward = useMemo(() => {
    const upperTeam = teamId.trim().toUpperCase();
    const top3 = codathonState?.top3 ?? [];
    const hit = top3.find((t) => t.teamId.toUpperCase() === upperTeam);
    if (hit?.rank === 1) return "1st Place • Champion";
    if (hit?.rank === 2) return "2nd Place • Runner-Up";
    if (hit?.rank === 3) return "3rd Place • Laureate";
    return "Certificate of Participation";
  }, [codathonState, teamId]);

  function handleNextStep() {
    setSubmitError(null);
    const rollNo = normalizeRollNo(rollInput);
    if (!rollNo) {
      setSubmitError("Please enter your Roll No.");
      return;
    }
    if (!name.trim()) {
      setSubmitError("Please enter your Full Name.");
      return;
    }
    if (!emailCheck.valid) {
      setSubmitError(
        emailCheck.reason ?? "Please enter a valid email address before continuing."
      );
      return;
    }
    setStep(2);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const rollNo = normalizeRollNo(rollInput);
    if (!rollNo) {
      setSubmitError("Please enter your Roll No.");
      return;
    }
    if (!name.trim()) {
      setSubmitError("Please enter your Name.");
      return;
    }
    if (!emailCheck.valid) {
      setSubmitError(
        emailCheck.reason ?? "Please fix your email address before submitting."
      );
      return;
    }

    for (const q of questions) {
      if (q.required && !(customAnswers[q.id] ?? "").trim()) {
        setSubmitError(`Please answer: "${q.label}"`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      // 1. Check for individual certificate override first, otherwise render template
      const individual = await loadIndividualCertificate(rollNo);
      let finalCertUrl = individual?.imageDataUrl ?? "";

      if (!finalCertUrl) {
        if (!template?.imageDataUrl) {
          setSubmitError(
            "Certificate template is not uploaded in /admin yet. Please contact the coordinator."
          );
          return;
        }
        finalCertUrl = await renderCertificateFromTemplate(template, {
          name: name.trim(),
          rollNo,
          teamId: teamId.trim().toUpperCase(),
          department: department.trim(),
          college: college.trim(),
          award: computedAward,
        });
      }

      // 2. Send email via /api/send-certificate
      const res = await fetch("/api/send-certificate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: email.trim(),
          name: name.trim(),
          rollNo,
          teamId: teamId.trim().toUpperCase(),
          award: computedAward,
          imageDataUrl: finalCertUrl,
        }),
      });
      const mailData = (await res.json()) as {
        ok?: boolean;
        skipped?: boolean;
        message?: string;
        error?: string;
      };

      const emailSent = Boolean(mailData.ok);
      const statusText =
        mailData.message ??
        mailData.error ??
        (emailSent
          ? `E-Certificate sent to ${email.trim()}`
          : "Certificate generated and ready to download below.");

      // 3. Save feedback in Firestore
      const labeledAnswers: Record<string, string> = {};
      for (const q of questions) {
        const val = (customAnswers[q.id] ?? "").trim();
        if (val) labeledAnswers[q.label] = val;
      }

      await saveFeedback({
        rollNo,
        name: name.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        teamId: teamId.trim().toUpperCase(),
        college: college.trim(),
        department: department.trim(),
        rating,
        feedback: feedback.trim(),
        ...(Object.keys(labeledAnswers).length > 0
          ? { customAnswers: labeledAnswers }
          : {}),
        award: computedAward,
        emailSent,
        emailStatus: statusText,
        submittedAt: new Date().toISOString(),
      });

      setCertificateUrl(finalCertUrl);
      setEmailNotice({ sent: emailSent, text: statusText });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Failed to process feedback and certificate."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function downloadPng() {
    if (!certificateUrl) return;
    const a = document.createElement("a");
    a.href = certificateUrl;
    a.download = `Codathon2K26_Certificate_${normalizeRollNo(rollInput)}.png`;
    a.click();
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-ww-void px-3 py-5 text-[#e6e8ed] sm:px-4 sm:py-8">
      <MagicalBackdrop burstKey={certificateUrl ? 1 : 0} />
      <CircuitBackground />
      <BinaryBackground />

      <main className="relative z-20 mx-auto max-w-2xl space-y-5 sm:space-y-6">
        <div className="text-center">
          <EventHeading text="ONE DAY INTRA CODATHON 2K26" />
          <h1 className="mt-2 font-cinzel text-xl font-black uppercase tracking-[0.12em] text-[#ffd700] sm:text-3xl sm:tracking-[0.16em]">
            Feedback &amp; E-Certificate
          </h1>
          <p className="mt-1.5 px-2 text-xs text-slate-400 sm:text-sm">
            Enter your Roll No to verify your details, rate our website, and
            receive your official E-Certificate.
          </p>
        </div>

        {isLoading ? (
          <div className="ww-card-static p-6 text-center font-cinzel text-xs uppercase tracking-widest text-ww-gold-light sm:p-8">
            Loading Participant Directory...
          </div>
        ) : certificateUrl ? (
          <div className="ww-card-static space-y-4 rounded-md p-4 text-center sm:space-y-5 sm:p-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-950/35 px-4 py-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Feedback Recorded &amp; E-Certificate Ready!</span>
            </div>

            {emailNotice && (
              <div
                className={`flex items-center justify-center gap-2 rounded border px-4 py-2.5 text-xs ${
                  emailNotice.sent
                    ? "border-emerald-500/35 bg-emerald-950/25 text-emerald-200"
                    : "border-amber-500/35 bg-amber-950/25 text-amber-200"
                }`}
              >
                <Mail className="h-4 w-4 shrink-0" />
                <span>{emailNotice.text}</span>
              </div>
            )}

            <div className="overflow-hidden rounded border border-ww-gold-border/50 bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={certificateUrl}
                alt="Your Codathon 2K26 E-Certificate"
                className="block h-auto w-full"
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
              <button
                type="button"
                onClick={downloadPng}
                className="btn-ww-primary w-full justify-center !px-5 !py-3 !text-xs sm:w-auto"
              >
                <Download className="h-4 w-4" />
                Download PNG
              </button>
              <button
                type="button"
                onClick={() =>
                  void downloadCertificateAsPdf(
                    certificateUrl,
                    `Codathon2K26_Certificate_${normalizeRollNo(rollInput)}.pdf`
                  )
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded border border-ww-gold-border bg-ww-surface px-5 py-3 font-cinzel text-xs font-bold uppercase tracking-wider text-ww-gold-light transition hover:border-ww-gold-bright sm:w-auto"
              >
                <FileDown className="h-4 w-4" />
                Download PDF
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="ww-card-static space-y-5 rounded-md p-4 sm:p-6"
          >
            {/* 2-Page Step Indicator */}
            <div className="grid grid-cols-2 gap-2 rounded border border-ww-gold-border/30 bg-ww-void/70 p-1.5 text-center font-cinzel text-[11px] font-bold uppercase tracking-wider">
              <div
                className={`rounded py-2 transition ${
                  step === 1
                    ? "bg-ww-gold/20 text-[#ffd700] shadow-[0_0_12px_rgba(255,215,0,0.15)]"
                    : "text-emerald-400"
                }`}
              >
                {step === 1 ? "1. Personal Info" : "✓ 1. Personal Info"}
              </div>
              <div
                className={`rounded py-2 transition ${
                  step === 2
                    ? "bg-ww-gold/20 text-[#ffd700] shadow-[0_0_12px_rgba(255,215,0,0.15)]"
                    : "text-slate-500"
                }`}
              >
                2. Feedback Form
              </div>
            </div>

            {step === 1 ? (
              <>
                {/* Page 1: Roll No Lookup & Editable Personal Details */}
                <div>
                  <label className="block font-cinzel text-xs font-bold uppercase tracking-wider text-[#ffd700]">
                    1. Enter Your Roll No
                  </label>
              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ww-gold" />
                <input
                  type="text"
                  required
                  value={rollInput}
                  onChange={(e) => handleRollChange(e.target.value)}
                  placeholder="e.g. 24UCS021"
                  className={`ww-input w-full py-2.5 pl-10 pr-4 font-mono text-sm uppercase ${
                    rollInput.trim()
                      ? matchedFromCsv
                        ? "!border-emerald-400/70"
                        : "!border-red-400 bg-red-950/20 text-red-100"
                      : ""
                  }`}
                />
              </div>
              {rollInput.trim() && (
                matchedFromCsv ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Participant found! Review and edit your details below if
                      needed.
                    </span>
                  </p>
                ) : (
                  <div className="mt-2 flex items-center gap-2 rounded border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs text-red-200">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>
                      <strong>Roll No not found:</strong> &ldquo;
                      {rollInput.trim()}&rdquo; is not in the registered list.
                      Please check your Roll No or enter your details manually.
                    </span>
                  </div>
                )
              )}
            </div>

            {/* Step 2: Editable Details */}
            <div className="grid grid-cols-1 gap-4 border-t border-ww-gold-border/25 pt-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-cinzel font-bold uppercase tracking-wider text-slate-300">
                  Full Name *
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  className="ww-input w-full px-3 py-2 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-cinzel font-bold uppercase tracking-wider text-slate-300">
                  Team ID
                </span>
                <input
                  type="text"
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value.toUpperCase())}
                  placeholder="COD26-T01"
                  className="ww-input w-full px-3 py-2 font-mono text-sm uppercase"
                />
              </label>

              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-cinzel font-bold uppercase tracking-wider text-slate-300">
                  Email Address (for E-Certificate) *
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`ww-input w-full px-3 py-2 text-sm ${
                    email && !emailCheck.valid
                      ? "!border-red-400 bg-red-950/20 text-red-200"
                      : ""
                  }`}
                />
                {email && !emailCheck.valid && (
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs text-red-200">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                      <span>
                        <strong>Wrong Email Detected:</strong>{" "}
                        {emailCheck.reason}
                      </span>
                    </span>
                    {emailCheck.suggestion && (
                      <button
                        type="button"
                        onClick={() => setEmail(emailCheck.suggestion!)}
                        className="rounded border border-amber-400/60 bg-amber-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 hover:bg-amber-500/30"
                      >
                        Fix to {emailCheck.suggestion}
                      </button>
                    )}
                  </div>
                )}
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-cinzel font-bold uppercase tracking-wider text-slate-300">
                  Department
                </span>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Department"
                  className="ww-input w-full px-3 py-2 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-cinzel font-bold uppercase tracking-wider text-slate-300">
                  Mobile
                </span>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="Mobile Number"
                  className="ww-input w-full px-3 py-2 font-mono text-sm"
                />
              </label>

              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-cinzel font-bold uppercase tracking-wider text-slate-300">
                  College / Institution
                </span>
                <input
                  type="text"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="College Name"
                  className="ww-input w-full px-3 py-2 text-sm"
                />
              </label>
            </div>

            {submitError && (
              <div className="flex items-center gap-2 rounded border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleNextStep}
              disabled={Boolean(email) && !emailCheck.valid}
              className="btn-ww-primary w-full !py-4 !text-sm disabled:opacity-50"
            >
              <span>Next: Feedback Form</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </>
        ) : (
          <>
            {/* Page 2: Summary Bar + Feedback Form */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-ww-gold-border/30 bg-ww-void/70 px-4 py-2.5 text-xs">
              <div>
                <p className="font-semibold text-white">
                  {name} <span className="font-mono text-[#ffd700]">({normalizeRollNo(rollInput)})</span>
                </p>
                <p className="text-[11px] text-slate-400">{email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmitError(null);
                  setStep(1);
                }}
                className="inline-flex items-center gap-1 rounded border border-ww-gold-border/40 px-2.5 py-1 font-cinzel text-[10px] font-bold uppercase tracking-wider text-ww-gold-light hover:border-ww-gold-bright"
              >
                <ArrowLeft className="h-3 w-3" />
                Edit Info
              </button>
            </div>

            {/* Rating & Feedback */}
            <div className="space-y-4">
              <div>
                <p className="font-cinzel text-xs font-bold uppercase tracking-wider text-[#ffd700]">
                  2. Rate Our Website &amp; Event Experience
                </p>
                <div className="mt-2 flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="rounded p-1 transition hover:scale-110"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`h-7 w-7 ${
                          star <= rating
                            ? "fill-[#ffd700] text-[#ffd700] drop-shadow-[0_0_8px_rgba(255,215,0,0.6)]"
                            : "text-slate-600"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 font-mono text-xs text-slate-300">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-cinzel font-bold uppercase tracking-wider text-slate-300">
                  Your Feedback / Suggestions
                </span>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Share your thoughts about Codathon 2K26 and this website..."
                  className="ww-input w-full px-3 py-2 text-sm"
                />
              </label>

              {questions.length > 0 && (
                <div className="space-y-4 border-t border-ww-gold-border/20 pt-4">
                  <p className="font-cinzel text-xs font-bold uppercase tracking-wider text-[#ffd700]">
                    3. Event Questions
                  </p>
                  {questions.map((q) => {
                    const ans = customAnswers[q.id] ?? "";
                    return (
                      <div key={q.id} className="space-y-1.5 text-xs">
                        <label className="block font-semibold text-slate-200">
                          {q.label}
                          {q.required && (
                            <span className="ml-1 text-amber-400">*</span>
                          )}
                        </label>
                        {q.type === "text" ? (
                          <input
                            type="text"
                            required={q.required}
                            value={ans}
                            onChange={(e) =>
                              setCustomAnswers((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                            placeholder="Type your answer..."
                            className="ww-input w-full px-3 py-2 text-sm"
                          />
                        ) : q.type === "rating" ? (
                          <div className="flex items-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() =>
                                  setCustomAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: String(n),
                                  }))
                                }
                                className="rounded p-0.5"
                              >
                                <Star
                                  className={`h-6 w-6 ${
                                    n <= Number(ans || 0)
                                      ? "fill-[#ffd700] text-[#ffd700]"
                                      : "text-slate-600"
                                  }`}
                                />
                              </button>
                            ))}
                            <span className="ml-2 font-mono text-xs text-slate-400">
                              {ans ? `${ans} / 5` : "Select"}
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {(q.options ?? []).map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setCustomAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: opt,
                                  }))
                                }
                                className={`rounded border px-3 py-1.5 text-xs transition ${
                                  ans === opt
                                    ? "border-ww-gold-bright bg-ww-gold/20 font-bold text-[#ffd700]"
                                    : "border-ww-gold-border/30 bg-ww-void/60 text-slate-300 hover:border-ww-gold-bright/50"
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {submitError && (
              <div className="flex items-center gap-2 rounded border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setSubmitError(null);
                  setStep(1);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded border border-ww-gold-border/50 bg-ww-surface px-5 py-4 font-cinzel text-xs font-bold uppercase tracking-wider text-slate-200 transition hover:border-ww-gold-bright"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting || (Boolean(email) && !emailCheck.valid)}
                className="btn-ww-primary flex-1 !py-4 !text-sm disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating &amp; Sending E-Certificate...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Submit Feedback &amp; Get E-Certificate</span>
                  </>
                )}
              </button>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500">
              <Award className="h-3.5 w-3.5 text-ww-gold" />
              <span>Certificate Award: {computedAward}</span>
            </p>
          </>
        )}
          </form>
        )}
      </main>
    </div>
  );
}
