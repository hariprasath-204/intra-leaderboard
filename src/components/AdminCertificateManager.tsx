"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  ImagePlus,
  Move,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import {
  fileToOptimizedDataUrl,
  renderCertificateFromTemplate,
} from "@/lib/certificate-renderer";
import {
  createDefaultFieldPlacements,
  deleteAllIndividualCertificates,
  deleteCertificateTemplate,
  deleteIndividualCertificate,
  saveCertificateTemplate,
  saveIndividualCertificate,
} from "@/lib/feedback-store";
import { normalizeRollNo } from "@/lib/participants-csv";
import type {
  CertificateFieldKey,
  CertificateFieldPlacement,
  CertificateTemplateConfig,
  IndividualCertificate,
  ParticipantRecord,
} from "@/lib/types";

interface AdminCertificateManagerProps {
  template: CertificateTemplateConfig | null;
  individualCerts: IndividualCertificate[];
  participants: ParticipantRecord[];
  onTemplateChange: (next: CertificateTemplateConfig | null) => void;
  onIndividualCertsChange: (next: IndividualCertificate[]) => void;
}

export function AdminCertificateManager({
  template,
  individualCerts,
  participants,
  onTemplateChange,
  onIndividualCertsChange,
}: AdminCertificateManagerProps) {
  const [subTab, setSubTab] = useState<"template" | "individual">("template");
  const [draft, setDraft] = useState<CertificateTemplateConfig | null>(template);
  const [selectedField, setSelectedField] =
    useState<CertificateFieldKey>("name");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [targetRollNo, setTargetRollNo] = useState("");
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const draggingFieldRef = useRef<CertificateFieldKey | null>(null);

  const activeDraft = draft ?? template;

  const sampleParticipant = participants[0] ?? {
    rollNo: "24UCS021",
    name: "M. Athi Lingam",
    teamId: "COD26-T01",
    department: "Department of Computer Science",
    college: "Ayya Nadar Janaki Ammal College, Sivakasi",
  };

  useEffect(() => {
    let active = true;
    if (!activeDraft?.imageDataUrl) {
      return;
    }
    void renderCertificateFromTemplate(activeDraft, {
      name: sampleParticipant.name,
      rollNo: sampleParticipant.rollNo,
      teamId: sampleParticipant.teamId,
      department: sampleParticipant.department,
      college: sampleParticipant.college,
      award: "1st Place • Champion",
    }).then((url) => {
      if (active) setPreviewUrl(url);
    });
    return () => {
      active = false;
    };
  }, [
    activeDraft,
    sampleParticipant.name,
    sampleParticipant.rollNo,
    sampleParticipant.teamId,
    sampleParticipant.department,
    sampleParticipant.college,
  ]);

  async function uploadToCloudinary(
    dataUrl: string,
    publicId?: string
  ): Promise<{ url: string; viaCloudinary: boolean }> {
    try {
      const res = await fetch("/api/upload-cloudinary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataUrl,
          folder: "codathon2k26/certificates",
          ...(publicId ? { publicId } : {}),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        url?: string;
      };
      if (json.ok && json.url) {
        return { url: json.url, viaCloudinary: true };
      }
    } catch {
      // Fallback to optimized data URL
    }
    return { url: dataUrl, viaCloudinary: false };
  }

  async function handleTemplateImageUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    setIsSaving(true);
    try {
      const { dataUrl, width, height } = await fileToOptimizedDataUrl(
        file,
        1400
      );
      const uploaded = await uploadToCloudinary(dataUrl, "template");
      const next: CertificateTemplateConfig = {
        imageDataUrl: uploaded.url,
        width,
        height,
        fields: activeDraft?.fields ?? createDefaultFieldPlacements(),
        updatedAt: new Date().toISOString(),
      };
      setDraft(next);
      setStatusMsg(
        uploaded.viaCloudinary
          ? "Template uploaded to Cloudinary. Position your fields and click Save Template."
          : "Template loaded locally. Configure Cloudinary env vars for CDN storage."
      );
    } finally {
      setIsSaving(false);
      e.target.value = "";
    }
  }

  function updateField(
    key: CertificateFieldKey,
    patch: Partial<CertificateFieldPlacement>
  ) {
    if (!draft) return;
    setDraft({
      ...draft,
      fields: draft.fields.map((f) => (f.key === key ? { ...f, ...patch } : f)),
    });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const activeKey = draggingFieldRef.current;
    if (!activeKey || !draft || !previewContainerRef.current) return;
    const rect = previewContainerRef.current.getBoundingClientRect();
    const xPercent = Math.min(
      98,
      Math.max(2, ((e.clientX - rect.left) / rect.width) * 100)
    );
    const yPercent = Math.min(
      98,
      Math.max(2, ((e.clientY - rect.top) / rect.height) * 100)
    );
    updateField(activeKey, {
      xPercent: Math.round(xPercent * 10) / 10,
      yPercent: Math.round(yPercent * 10) / 10,
    });
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!draft || !previewContainerRef.current) return;
    if (draggingFieldRef.current) return;
    const rect = previewContainerRef.current.getBoundingClientRect();
    const xPercent = Math.min(
      98,
      Math.max(2, ((e.clientX - rect.left) / rect.width) * 100)
    );
    const yPercent = Math.min(
      98,
      Math.max(2, ((e.clientY - rect.top) / rect.height) * 100)
    );
    updateField(selectedField, {
      enabled: true,
      xPercent: Math.round(xPercent * 10) / 10,
      yPercent: Math.round(yPercent * 10) / 10,
    });
  }

  async function handleSaveTemplate() {
    if (!draft) return;
    setIsSaving(true);
    setStatusMsg(null);
    try {
      await saveCertificateTemplate(draft);
      onTemplateChange(draft);
      setStatusMsg("Certificate template & field positions saved to Firebase.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleIndividualUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    const rollNo = normalizeRollNo(targetRollNo);
    if (!file || !rollNo) return;

    setIsSaving(true);
    setStatusMsg(null);
    try {
      const { dataUrl } = await fileToOptimizedDataUrl(file, 1400);
      const uploaded = await uploadToCloudinary(dataUrl, `cert_${rollNo}`);
      const cert: IndividualCertificate = {
        rollNo,
        imageDataUrl: uploaded.url,
        fileName: file.name,
        uploadedAt: new Date().toISOString(),
      };
      await saveIndividualCertificate(cert);
      const nextList = [
        cert,
        ...individualCerts.filter((c) => c.rollNo !== rollNo),
      ];
      onIndividualCertsChange(nextList);
      setTargetRollNo("");
      setStatusMsg(
        `Uploaded custom certificate for Roll No ${rollNo}${
          uploaded.viaCloudinary ? " (stored on Cloudinary)" : ""
        }.`
      );
    } finally {
      setIsSaving(false);
      e.target.value = "";
    }
  }

  async function handleDeleteIndividual(rollNo: string) {
    setIsSaving(true);
    try {
      await deleteIndividualCertificate(rollNo);
      onIndividualCertsChange(
        individualCerts.filter((c) => c.rollNo !== rollNo)
      );
      setStatusMsg(`Deleted certificate for Roll No ${rollNo}.`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteTemplate() {
    setIsSaving(true);
    setStatusMsg(null);
    try {
      await deleteCertificateTemplate();
      setDraft(null);
      setPreviewUrl(null);
      onTemplateChange(null);
      setStatusMsg("Deleted certificate template from Firebase.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteAllIndividual() {
    if (individualCerts.length === 0) return;
    setIsSaving(true);
    setStatusMsg(null);
    try {
      await deleteAllIndividualCertificates();
      onIndividualCertsChange([]);
      setStatusMsg("Deleted all individual certificates from Firebase.");
    } finally {
      setIsSaving(false);
    }
  }

  const activeField = draft?.fields.find((f) => f.key === selectedField);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="ww-category-badge">E-Certificate Studio</span>
          <h2 className="mt-2 font-cinzel text-xl font-extrabold uppercase tracking-wider text-[#ffd700]">
            Certificate Template &amp; Individual Uploads
          </h2>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab("template")}
            className={`rounded border px-4 py-2 font-cinzel text-xs font-bold uppercase tracking-wider transition ${
              subTab === "template"
                ? "border-ww-gold-bright bg-ww-gold/15 text-[#ffd700]"
                : "border-ww-gold-border/30 bg-ww-surface text-slate-300"
            }`}
          >
            1. Auto Template Placer
          </button>
          <button
            type="button"
            onClick={() => setSubTab("individual")}
            className={`rounded border px-4 py-2 font-cinzel text-xs font-bold uppercase tracking-wider transition ${
              subTab === "individual"
                ? "border-ww-gold-bright bg-ww-gold/15 text-[#ffd700]"
                : "border-ww-gold-border/30 bg-ww-surface text-slate-300"
            }`}
          >
            2. Individual Overrides ({individualCerts.length})
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded border border-emerald-500/40 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {subTab === "template" ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Interactive Preview */}
          <div className="ww-card-static rounded-md p-5 xl:col-span-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-300">
                Click anywhere on the certificate (or drag the gold markers) to
                place the selected field:{" "}
                <strong className="text-[#ffd700]">
                  {activeField?.label ?? selectedField}
                </strong>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="btn-ww-primary cursor-pointer !px-3.5 !py-2 !text-xs">
                  <ImagePlus className="h-4 w-4" />
                  <span>
                    {activeDraft?.imageDataUrl
                      ? "Change Template"
                      : "Upload Template"}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void handleTemplateImageUpload(e)}
                    className="hidden"
                  />
                </label>

                {activeDraft?.imageDataUrl && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleDeleteTemplate()}
                    className="inline-flex items-center gap-1.5 rounded border border-red-500/40 bg-red-950/30 px-3.5 py-2 font-cinzel text-xs font-bold uppercase tracking-wider text-red-300 transition hover:border-red-400 hover:bg-red-950/50 disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete Template</span>
                  </button>
                )}
              </div>
            </div>

            {draft?.imageDataUrl ? (
              <div
                ref={previewContainerRef}
                onPointerMove={handlePointerMove}
                onPointerUp={() => {
                  draggingFieldRef.current = null;
                }}
                onClick={handleCanvasClick}
                className="relative w-full cursor-crosshair select-none overflow-hidden rounded border border-ww-gold-border/40 bg-black"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl ?? draft.imageDataUrl}
                  alt="Certificate Template Preview"
                  className="block w-full h-auto pointer-events-none"
                />

                {/* Draggable Crosshair Markers for Enabled Fields */}
                {draft.fields
                  .filter((f) => f.enabled)
                  .map((field) => {
                    const isSelected = field.key === selectedField;
                    return (
                      <button
                        key={field.key}
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedField(field.key);
                          draggingFieldRef.current = field.key;
                        }}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          left: `${field.xPercent}%`,
                          top: `${field.yPercent}%`,
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow transition ${
                          isSelected
                            ? "border-[#ffd700] bg-black/85 text-[#ffd700] ring-2 ring-[#ffd700]/40"
                            : "border-white/50 bg-black/70 text-white hover:border-[#ffd700]"
                        }`}
                      >
                        <Move className="h-2.5 w-2.5" />
                        <span>{field.label}</span>
                      </button>
                    );
                  })}
              </div>
            ) : (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded border border-dashed border-ww-gold-border/40 bg-ww-void/60 p-8 text-center">
                <Award className="h-10 w-10 text-ww-gold/60" />
                <p className="mt-3 font-cinzel text-sm font-bold text-ww-gold-light">
                  No Certificate Template Uploaded
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-400">
                  Upload a blank PNG or JPG certificate template. Then position
                  the Participant Name, Roll No, Department, and Award fields
                  directly on the image.
                </p>
              </div>
            )}
          </div>

          {/* Right: Field Controls */}
          <div className="ww-card-static flex flex-col justify-between rounded-md p-5 xl:col-span-4">
            <div className="space-y-4">
              <h3 className="font-cinzel text-sm font-bold uppercase tracking-wider text-[#ffd700]">
                Fields &amp; Styling
              </h3>

              <div className="space-y-2">
                {(draft?.fields ?? createDefaultFieldPlacements()).map((f) => (
                  <div
                    key={f.key}
                    onClick={() => setSelectedField(f.key)}
                    className={`flex cursor-pointer items-center justify-between rounded border px-3 py-2 text-xs transition ${
                      selectedField === f.key
                        ? "border-ww-gold-bright bg-ww-gold/10 text-white"
                        : "border-ww-gold-border/25 bg-ww-void/60 text-slate-300"
                    }`}
                  >
                    <span className="font-medium">{f.label}</span>
                    <input
                      type="checkbox"
                      checked={f.enabled}
                      disabled={!draft}
                      onChange={(e) =>
                        updateField(f.key, { enabled: e.target.checked })
                      }
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                ))}
              </div>

              {draft && activeField && (
                <div className="space-y-3 border-t border-ww-gold-border/25 pt-4 text-xs">
                  <p className="font-cinzel font-bold uppercase tracking-wider text-ww-gold-light">
                    Selected: {activeField.label}
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-400">X (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={activeField.xPercent}
                        onChange={(e) =>
                          updateField(activeField.key, {
                            xPercent: Number(e.target.value),
                          })
                        }
                        className="ww-input w-full px-2.5 py-1.5 font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-400">Y (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={activeField.yPercent}
                        onChange={(e) =>
                          updateField(activeField.key, {
                            yPercent: Number(e.target.value),
                          })
                        }
                        className="ww-input w-full px-2.5 py-1.5 font-mono"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-400">Font Size</span>
                      <input
                        type="number"
                        min={10}
                        max={120}
                        value={activeField.fontSize}
                        onChange={(e) =>
                          updateField(activeField.key, {
                            fontSize: Number(e.target.value),
                          })
                        }
                        className="ww-input w-full px-2.5 py-1.5 font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-400">Color</span>
                      <input
                        type="color"
                        value={activeField.color}
                        onChange={(e) =>
                          updateField(activeField.key, {
                            color: e.target.value,
                          })
                        }
                        className="h-8 w-full cursor-pointer rounded border border-ww-gold-border/40 bg-ww-void p-0.5"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-400">Font</span>
                      <select
                        value={activeField.fontFamily}
                        onChange={(e) =>
                          updateField(activeField.key, {
                            fontFamily: e.target
                              .value as CertificateFieldPlacement["fontFamily"],
                          })
                        }
                        className="ww-input w-full px-2 py-1.5"
                      >
                        <option value="Cinzel">Cinzel</option>
                        <option value="Orbitron">Orbitron</option>
                        <option value="Georgia">Georgia</option>
                        <option value="Arial">Arial</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-400">Align</span>
                      <select
                        value={activeField.align}
                        onChange={(e) =>
                          updateField(activeField.key, {
                            align: e.target
                              .value as CertificateFieldPlacement["align"],
                          })
                        }
                        className="ww-input w-full px-2 py-1.5"
                      >
                        <option value="center">Center</option>
                        <option value="left">Left</option>
                        <option value="right">Right</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!draft || isSaving}
              onClick={() => void handleSaveTemplate()}
              className="btn-ww-primary mt-6 w-full !py-3 !text-xs disabled:opacity-40"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? "Saving..." : "Save Template to Firebase"}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="ww-card-static rounded-md p-5">
            <h3 className="font-cinzel text-sm font-bold uppercase tracking-wider text-[#ffd700]">
              Upload Individual Certificate (Optional Override)
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              If a participant has a custom pre-made certificate uploaded here
              for their Roll No, it will be sent instead of the auto-generated
              template.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                type="text"
                list="participant-roll-list"
                value={targetRollNo}
                onChange={(e) => setTargetRollNo(e.target.value.toUpperCase())}
                placeholder="Enter Roll No (e.g. 24UCS021)"
                className="ww-input w-64 px-3 py-2 font-mono text-xs uppercase"
              />
              <datalist id="participant-roll-list">
                {participants.map((p) => (
                  <option key={p.rollNo} value={p.rollNo}>
                    {p.name} ({p.teamId})
                  </option>
                ))}
              </datalist>

              <label
                className={`btn-ww-primary cursor-pointer !px-4 !py-2 !text-xs ${
                  !targetRollNo.trim() ? "pointer-events-none opacity-40" : ""
                }`}
              >
                <Upload className="h-4 w-4" />
                <span>Upload Certificate Image</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={!targetRollNo.trim() || isSaving}
                  onChange={(e) => void handleIndividualUpload(e)}
                  className="hidden"
                />
              </label>

              {individualCerts.length > 0 && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleDeleteAllIndividual()}
                  className="inline-flex items-center gap-1.5 rounded border border-red-500/40 bg-red-950/30 px-4 py-2 font-cinzel text-xs font-bold uppercase tracking-wider text-red-300 transition hover:border-red-400 hover:bg-red-950/50 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete All Individual</span>
                </button>
              )}
            </div>
          </div>

          {individualCerts.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {individualCerts.map((cert) => (
                <div
                  key={cert.rollNo}
                  className="ww-card-static overflow-hidden rounded-md p-3"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cert.imageDataUrl}
                    alt={`Certificate ${cert.rollNo}`}
                    className="h-40 w-full rounded object-cover"
                  />
                  <div className="mt-3 flex items-center justify-between">
                    <div>
                      <p className="font-mono text-sm font-bold text-[#ffd700]">
                        {cert.rollNo}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {cert.fileName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteIndividual(cert.rollNo)}
                      className="rounded border border-red-500/30 p-1.5 text-red-300 hover:bg-red-950/40"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
