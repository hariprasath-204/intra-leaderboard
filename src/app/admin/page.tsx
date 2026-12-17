"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bug,
  CheckCircle2,
  ClipboardList,
  Code2,
  Crown,
  Database,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  MessageSquare,
  Radio,
  Rocket,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { AdminCertificateManager } from "@/components/AdminCertificateManager";
import { AdminEventUploader } from "@/components/AdminEventUploader";
import { AdminFeedbackList } from "@/components/AdminFeedbackList";
import { AdminFeedbackQuestions } from "@/components/AdminFeedbackQuestions";
import { AdminLaunchPanel } from "@/components/AdminLaunchPanel";
import { AdminLeaderboard } from "@/components/AdminLeaderboard";
import { AdminParticipantsUploader } from "@/components/AdminParticipantsUploader";
import {
  loadAllFeedbacks,
  loadAllIndividualCertificates,
  loadCertificateTemplate,
  loadFeedbackQuestions,
  loadParticipants,
} from "@/lib/feedback-store";
import { buildLeaderboard } from "@/lib/pdf-parser";
import {
  createEmptyState,
  isFirebaseConfigured,
  launchCategoryWinnersState,
  launchWinnersState,
  loadCodathonState,
  saveCodathonState,
  subscribeCodathonState,
  unlaunchCategoryWinnersState,
  unlaunchWinnersState,
  upsertEventUpload,
} from "@/lib/store";
import type {
  CategoryKey,
  CertificateTemplateConfig,
  CodathonState,
  EventKey,
  EventUploadData,
  FeedbackQuestion,
  FeedbackSubmission,
  IndividualCertificate,
  LeaderboardEntry,
  ParticipantRecord,
} from "@/lib/types";

type AdminMenu =
  | "overview"
  | "quiz"
  | "coding"
  | "debugging"
  | "leaderboard"
  | "launch"
  | "participants"
  | "questions"
  | "certificates"
  | "feedbacks";

export default function AdminPage() {
  const [activeMenu, setActiveMenu] = useState<AdminMenu>("overview");
  const [state, setState] = useState<CodathonState>(createEmptyState);
  const [isLoaded, setIsLoaded] = useState(false);
  const [participants, setParticipants] = useState<ParticipantRecord[]>([]);
  const [certTemplate, setCertTemplate] =
    useState<CertificateTemplateConfig | null>(null);
  const [individualCerts, setIndividualCerts] = useState<
    IndividualCertificate[]
  >([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackSubmission[]>([]);
  const [feedbackQuestions, setFeedbackQuestions] = useState<
    FeedbackQuestion[]
  >([]);

  useEffect(() => {
    let mounted = true;
    void loadCodathonState().then((loaded) => {
      if (mounted) {
        setState(loaded);
        setIsLoaded(true);
      }
    });
    void Promise.all([
      loadParticipants(),
      loadCertificateTemplate(),
      loadAllIndividualCertificates(),
      loadAllFeedbacks(),
      loadFeedbackQuestions(),
    ]).then(([parts, tpl, indCerts, fbs, qs]) => {
      if (mounted) {
        setParticipants(parts);
        setCertTemplate(tpl);
        setIndividualCerts(indCerts);
        setFeedbacks(fbs);
        setFeedbackQuestions(qs);
      }
    });
    const unsub = subscribeCodathonState((updated) => {
      if (mounted) {
        setState(updated);
      }
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  async function handleSaveEvent(eventKey: EventKey, upload: EventUploadData) {
    const next = await upsertEventUpload(state, eventKey, upload);
    setState(next);
  }

  async function handleClearEvent(eventKey: EventKey) {
    const nextEvents = { ...state.events };
    delete nextEvents[eventKey];
    const leaderboard = buildLeaderboard(nextEvents);
    const nextState: CodathonState = {
      ...state,
      events: nextEvents,
      leaderboard,
      top3: state.isLaunched ? leaderboard.slice(0, 3) : state.top3,
      updatedAt: new Date().toISOString(),
    };
    await saveCodathonState(nextState);
    setState(nextState);
  }

  async function handleResetAll() {
    const empty = createEmptyState();
    await saveCodathonState(empty);
    setState(empty);
  }

  async function handleLaunch() {
    const next = await launchWinnersState(state);
    setState(next);
  }

  async function handleUnlaunch() {
    const next = await unlaunchWinnersState(state);
    setState(next);
  }

  async function handleLaunchCategory(
    category: CategoryKey,
    categoryLeaderboard: LeaderboardEntry[]
  ) {
    const next = await launchCategoryWinnersState(
      state,
      category,
      categoryLeaderboard
    );
    setState(next);
  }

  async function handleUnlaunchCategory(category: CategoryKey) {
    const next = await unlaunchCategoryWinnersState(state, category);
    setState(next);
  }

  const uploadedCount = (["quiz", "coding", "debugging"] as EventKey[]).filter(
    (k) => Boolean(state.events[k])
  ).length;
  const topLeader = state.leaderboard[0];
  const top3 = state.leaderboard.slice(0, 3);

  const navGroups: Array<{
    groupLabel: string;
    items: Array<{
      id: AdminMenu;
      label: string;
      icon: React.ReactNode;
      done?: boolean;
      badge?: string;
    }>;
  }> = [
    {
      groupLabel: "EVENT & SETUP",
      items: [
        {
          id: "overview",
          label: "Overview",
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
      ],
    },
    {
      groupLabel: "EVENT PDF UPLOADS",
      items: [
        {
          id: "quiz",
          label: "Quiz PDF",
          icon: <HelpCircle className="h-4 w-4" />,
          done: Boolean(state.events.quiz),
        },
        {
          id: "coding",
          label: "Coding PDF",
          icon: <Code2 className="h-4 w-4" />,
          done: Boolean(state.events.coding),
        },
        {
          id: "debugging",
          label: "Debugging PDF",
          icon: <Bug className="h-4 w-4" />,
          done: Boolean(state.events.debugging),
        },
      ],
    },
    {
      groupLabel: "RESULTS & STAGE",
      items: [
        {
          id: "leaderboard",
          label: "Leaderboard",
          icon: <Trophy className="h-4 w-4" />,
          badge:
            state.leaderboard.length > 0
              ? String(state.leaderboard.length)
              : undefined,
        },
        {
          id: "launch",
          label: "Launch Winner",
          icon: <Rocket className="h-4 w-4" />,
          done: state.isLaunched,
        },
      ],
    },
    {
      groupLabel: "FEEDBACK & E-CERTIFICATES",
      items: [
        {
          id: "participants",
          label: "Participants CSV",
          icon: <Users className="h-4 w-4" />,
          badge:
            participants.length > 0 ? String(participants.length) : undefined,
        },
        {
          id: "questions",
          label: "Feedback Questions",
          icon: <ClipboardList className="h-4 w-4" />,
          badge:
            feedbackQuestions.length > 0
              ? String(feedbackQuestions.length)
              : undefined,
        },
        {
          id: "certificates",
          label: "E-Certificates",
          icon: <Award className="h-4 w-4" />,
          done: Boolean(certTemplate?.imageDataUrl),
        },
        {
          id: "feedbacks",
          label: "Feedbacks",
          icon: <MessageSquare className="h-4 w-4" />,
          badge: feedbacks.length > 0 ? String(feedbacks.length) : undefined,
        },
      ],
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-ww-void text-[#e6e8ed] lg:flex-row">
      {/* Left Control Center Sidebar */}
      <aside className="w-full shrink-0 border-b border-ww-gold-border/25 bg-[#090b10] lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex h-full flex-col justify-between p-4">
          <div>
            {/* Brand Title */}
            <div className="flex items-center gap-2.5 border-b border-ww-gold-border/20 pb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded border border-ww-gold-border/50 bg-ww-gold/10 text-[#ffd700]">
                <Crown className="h-4 w-4" />
              </div>
              <span className="font-cinzel text-xs font-extrabold uppercase tracking-[0.16em] text-[#ffd700]">
                Admin Control Center
              </span>
            </div>

            {/* Grouped Navigation */}
            <nav className="mt-5 space-y-5" aria-label="Admin Navigation">
              {navGroups.map((group) => (
                <div key={group.groupLabel}>
                  <p className="px-2.5 font-cinzel text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                    {group.groupLabel}
                  </p>
                  <div className="mt-2 space-y-1">
                    {group.items.map((item) => {
                      const isActive = activeMenu === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveMenu(item.id)}
                          className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition-all ${
                            isActive
                              ? "border-ww-gold-bright/50 bg-ww-gold/10 font-semibold text-ww-gold-light shadow-[0_0_16px_rgba(197,160,89,0.12)]"
                              : "border-transparent text-slate-300 hover:bg-white/[0.04] hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={
                                isActive ? "text-[#ffd700]" : "text-slate-400"
                              }
                            >
                              {item.icon}
                            </span>
                            <span>{item.label}</span>
                          </span>
                          {item.done && (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          )}
                          {!item.done && item.badge && (
                            <span className="rounded bg-ww-gold/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#ffd700]">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>

          {/* Bottom Stage Links */}
          <div className="mt-6 space-y-2 border-t border-ww-gold-border/20 pt-4">
            <Link
              href="/button"
              target="_blank"
              className="flex w-full items-center justify-between rounded border border-ww-gold-border/40 bg-ww-gold/10 px-3 py-2 font-cinzel text-[11px] font-bold uppercase tracking-wider text-[#ffd700] transition hover:bg-ww-gold/20"
            >
              <span>/button Remote</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/winners"
              target="_blank"
              className="flex w-full items-center justify-between rounded border border-white/10 bg-white/[0.02] px-3 py-2 font-cinzel text-[11px] font-bold uppercase tracking-wider text-slate-300 transition hover:border-ww-gold-border/50 hover:text-white"
            >
              <span>/winners Stage</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/feedback"
              target="_blank"
              className="flex w-full items-center justify-between rounded border border-white/10 bg-white/[0.02] px-3 py-2 font-cinzel text-[11px] font-bold uppercase tracking-wider text-slate-300 transition hover:border-ww-gold-border/50 hover:text-white"
            >
              <span>/feedback Form</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/"
              target="_blank"
              className="flex w-full items-center justify-between rounded border border-white/10 bg-white/[0.02] px-3 py-2 font-cinzel text-[11px] font-bold uppercase tracking-wider text-slate-300 transition hover:border-ww-gold-border/50 hover:text-white"
            >
              <span>Landing Page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void handleResetAll()}
              className="flex w-full items-center justify-center gap-2 rounded border border-red-500/25 bg-red-950/20 px-3 py-2 font-cinzel text-[10px] font-bold uppercase tracking-wider text-red-300 transition hover:border-red-400/60 hover:bg-red-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Reset All Data
            </button>
          </div>
        </div>
      </aside>

      {/* Main Command Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Command Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-ww-gold-border/25 bg-[#090b10]/90 px-6 py-4">
          <div>
            <h1 className="font-cinzel text-xl font-black uppercase tracking-[0.12em] text-[#ffd700] sm:text-2xl">
              Competition Command Center
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              CODATHON 2K26 • Ayya Nadar Janaki Ammal College, Sivakasi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded border border-ww-gold-border/35 bg-ww-surface px-3 py-1.5 font-cinzel text-[10px] font-bold uppercase tracking-wider text-slate-300">
              <Database
                className={`h-3.5 w-3.5 ${
                  isFirebaseConfigured ? "text-emerald-400" : "text-[#ffd700]"
                }`}
              />
              <span>
                {isFirebaseConfigured ? "Firebase Live" : "Local Sync"}
              </span>
            </div>

            <div
              className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 font-cinzel text-[10px] font-bold uppercase tracking-wider ${
                state.isLaunched
                  ? "border-emerald-500/45 bg-emerald-950/35 text-emerald-300"
                  : "border-ww-gold-border/35 bg-ww-surface text-ww-gold-light"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              <span>{state.isLaunched ? "Stage Live" : "Standby"}</span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-5 sm:p-7">
          {!isLoaded ? (
            <div className="ww-card-static p-12 text-center font-cinzel text-sm text-ww-gold">
              Loading Command Center...
            </div>
          ) : activeMenu === "overview" ? (
            <div className="space-y-6">
              {/* Row 1: 4 Stat KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="ww-card-static rounded-md p-5">
                  <p className="font-cinzel text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    Total Teams
                  </p>
                  <p className="mt-2 font-mono text-3xl font-black text-[#ffd700]">
                    {state.leaderboard.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Merged across events
                  </p>
                </div>

                <div className="ww-card-static rounded-md p-5">
                  <p className="font-cinzel text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    Events Analyzed
                  </p>
                  <p className="mt-2 font-mono text-3xl font-black text-emerald-400">
                    {uploadedCount} / 3
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Quiz, Coding &amp; Debugging
                  </p>
                </div>

                <div className="ww-card-static rounded-md p-5">
                  <p className="font-cinzel text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    Top Final Score
                  </p>
                  <p className="mt-2 font-mono text-3xl font-black text-[#ffd700]">
                    {topLeader ? topLeader.finalScoreOutOf10.toFixed(2) : "0.00"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {topLeader ? `Leader: ${topLeader.teamId}` : "Awaiting PDFs"}
                  </p>
                </div>

                <div className="ww-card-static rounded-md p-5">
                  <p className="font-cinzel text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    Stage Reveal
                  </p>
                  <p className="mt-2 font-mono text-3xl font-black text-[#ffd700]">
                    {state.revealedCount ?? 0} / 3
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {state.isLaunched ? "Controlled via /button" : "Not launched yet"}
                  </p>
                </div>
              </div>

              {/* Row 2: 2 Status Panels */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Left: Event PDF Status */}
                <div className="ww-card-static rounded-md p-5 lg:col-span-5">
                  <div className="flex items-center justify-between border-b border-ww-gold-border/25 pb-3">
                    <h2 className="font-cinzel text-sm font-bold uppercase tracking-[0.16em] text-[#ffd700]">
                      Event PDF Status
                    </h2>
                    <span className="font-mono text-xs text-slate-400">
                      {uploadedCount}/3 Ready
                    </span>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {(["quiz", "coding", "debugging"] as EventKey[]).map(
                      (key) => {
                        const ev = state.events[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setActiveMenu(key)}
                            className="flex w-full items-center justify-between rounded border border-ww-gold-border/25 bg-ww-void/70 px-4 py-3 text-left transition hover:border-ww-gold-bright/50"
                          >
                            <span className="font-cinzel text-xs font-bold uppercase tracking-wider text-slate-200">
                              {key} Event (/10)
                            </span>
                            <span
                              className={`font-mono text-xs font-bold ${
                                ev ? "text-emerald-400" : "text-amber-400"
                              }`}
                            >
                              {ev ? `${ev.teams.length} Teams` : "Pending"}
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Right: Top 3 Podium Telemetry */}
                <div className="ww-card-static rounded-md p-5 lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-ww-gold-border/25 pb-3">
                    <h2 className="font-cinzel text-sm font-bold uppercase tracking-[0.16em] text-[#ffd700]">
                      Top 3 Podium Standings
                    </h2>
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-950/35 px-3 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                      {state.isLaunched ? "Stage: LAUNCHED" : "Stage: READY"}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[0, 1, 2].map((idx) => {
                      const row = top3[idx];
                      return (
                        <div
                          key={idx}
                          className="rounded border border-ww-gold-border/25 bg-ww-void/70 p-3.5"
                        >
                          <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
                            {idx === 0 ? "1st Place" : idx === 1 ? "2nd Place" : "3rd Place"}
                          </p>
                          <p className="mt-1.5 font-mono text-lg font-black text-white">
                            {row ? row.teamId : "—"}
                          </p>
                          <p className="mt-1 font-mono text-xs font-bold text-[#ffd700]">
                            {row ? `${row.finalScoreOutOf10.toFixed(2)} / 10` : "0.00 / 10"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Row 3: 4 Quick Action Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    menu: "quiz" as AdminMenu,
                    title: "Quiz PDF",
                    desc: "Upload & normalize Quiz scores.",
                  },
                  {
                    menu: "coding" as AdminMenu,
                    title: "Coding PDF",
                    desc: "Upload & normalize Coding scores.",
                  },
                  {
                    menu: "debugging" as AdminMenu,
                    title: "Debugging PDF",
                    desc: "Upload & normalize Debugging scores.",
                  },
                  {
                    menu: "launch" as AdminMenu,
                    title: "Launch Winner",
                    desc: "Publish Top 3 to stage & /button.",
                  },
                ].map((card) => (
                  <button
                    key={card.menu}
                    type="button"
                    onClick={() => setActiveMenu(card.menu)}
                    className="ww-card flex items-center justify-between rounded-md p-5 text-left"
                  >
                    <div>
                      <h3 className="font-cinzel text-sm font-extrabold uppercase tracking-wider text-white">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">{card.desc}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#ffd700]" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {(activeMenu === "quiz" ||
                activeMenu === "coding" ||
                activeMenu === "debugging") && (
                <AdminEventUploader
                  key={activeMenu}
                  eventKey={activeMenu}
                  existingData={state.events[activeMenu]}
                  onSave={(data) => handleSaveEvent(activeMenu, data)}
                  onClear={handleClearEvent}
                  nextStepLabel={
                    activeMenu === "quiz"
                      ? "Next: Coding PDF"
                      : activeMenu === "coding"
                      ? "Next: Debugging PDF"
                      : "View Leaderboard"
                  }
                  onNextStep={() =>
                    setActiveMenu(
                      activeMenu === "quiz"
                        ? "coding"
                        : activeMenu === "coding"
                        ? "debugging"
                        : "leaderboard"
                    )
                  }
                />
              )}

              {activeMenu === "leaderboard" && (
                <AdminLeaderboard
                  leaderboard={state.leaderboard}
                  events={state.events}
                  participants={participants}
                  onGoToLaunch={() => setActiveMenu("launch")}
                />
              )}

              {activeMenu === "launch" && (
                <AdminLaunchPanel
                  state={state}
                  participants={participants}
                  onLaunch={handleLaunch}
                  onUnlaunch={handleUnlaunch}
                  onLaunchCategory={handleLaunchCategory}
                  onUnlaunchCategory={handleUnlaunchCategory}
                />
              )}

              {activeMenu === "participants" && (
                <AdminParticipantsUploader
                  participants={participants}
                  onChange={setParticipants}
                />
              )}

              {activeMenu === "questions" && (
                <AdminFeedbackQuestions
                  questions={feedbackQuestions}
                  onChange={setFeedbackQuestions}
                />
              )}

              {activeMenu === "certificates" && (
                <AdminCertificateManager
                  template={certTemplate}
                  individualCerts={individualCerts}
                  participants={participants}
                  onTemplateChange={setCertTemplate}
                  onIndividualCertsChange={setIndividualCerts}
                />
              )}

              {activeMenu === "feedbacks" && (
                <AdminFeedbackList
                  feedbacks={feedbacks}
                  onChange={setFeedbacks}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
