import { jsPDF } from "jspdf";
import type {
  CertificateFieldKey,
  CertificateTemplateConfig,
} from "./types";

export interface CertificateRenderData {
  name: string;
  rollNo: string;
  teamId: string;
  department: string;
  college: string;
  award: string;
}

/**
 * Loads an image file and scales it to maxWidth (default 1400px) so it stays
 * well within Firestore's document size limit while remaining crisp.
 */
export async function fileToOptimizedDataUrl(
  file: File,
  maxWidth = 1400
): Promise<{ dataUrl: string; width: number; height: number }> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });

  const img = await loadImage(rawUrl);
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.round(img.width * scale);
  const height = Math.round(img.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { dataUrl: rawUrl, width: img.width, height: img.height };
  }
  ctx.drawImage(img, 0, 0, width, height);

  // Use JPEG 0.88 for large photos/templates to keep size compact (< 450KB)
  const jpegUrl = canvas.toDataURL("image/jpeg", 0.88);
  return { dataUrl: jpegUrl, width, height };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load certificate image."));
    img.src = src;
  });
}

export function formatDepartmentForCertificate(department: string): string {
  return department
    .trim()
    .replace(/^(?:department|dept\.?)\s+of\s+/i, "")
    .trim();
}

function resolveFieldValue(
  key: CertificateFieldKey,
  data: CertificateRenderData
): string {
  switch (key) {
    case "name":
      return data.name;
    case "rollNo":
      return data.rollNo;
    case "teamId":
      return data.teamId;
    case "department":
      return formatDepartmentForCertificate(data.department);
    case "college":
      return data.college;
    case "award":
      return data.award;
  }
}

/** Renders the template image with all enabled fields onto an offscreen canvas. */
export async function renderCertificateFromTemplate(
  template: CertificateTemplateConfig,
  data: CertificateRenderData
): Promise<string> {
  const img = await loadImage(template.imageDataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  ctx.drawImage(img, 0, 0, img.width, img.height);

  // Scale font sizes relative to a 1400px reference width
  const widthRatio = img.width / 1400;

  for (const field of template.fields) {
    if (!field.enabled) continue;
    const text = resolveFieldValue(field.key, data).trim();
    if (!text) continue;

    const x = (field.xPercent / 100) * img.width;
    const y = (field.yPercent / 100) * img.height;
    const fontSizePx = Math.max(10, Math.round(field.fontSize * widthRatio));

    ctx.font = `700 ${fontSizePx}px ${field.fontFamily}, serif`;
    ctx.fillStyle = field.color;
    ctx.textAlign = field.align;
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }

  return canvas.toDataURL("image/png", 0.95);
}

/** Downloads a certificate data URL as a landscape/portrait PDF matching its aspect ratio. */
export async function downloadCertificateAsPdf(
  imageDataUrl: string,
  fileName: string
): Promise<void> {
  const img = await loadImage(imageDataUrl);
  const orientation = img.width >= img.height ? "landscape" : "portrait";
  const pdf = new jsPDF({
    orientation,
    unit: "px",
    format: [img.width, img.height],
  });
  const format = imageDataUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
  pdf.addImage(imageDataUrl, format, 0, 0, img.width, img.height);
  pdf.save(fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`);
}
