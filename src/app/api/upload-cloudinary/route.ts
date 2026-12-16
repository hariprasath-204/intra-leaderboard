import crypto from "crypto";
import { NextResponse } from "next/server";

interface UploadPayload {
  dataUrl: string;
  folder?: string;
  publicId?: string;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<UploadPayload>;
    const dataUrl = body.dataUrl ?? "";
    const folder = body.folder?.trim() || "codathon2k26/certificates";
    const publicId = body.publicId?.trim();

    if (!dataUrl.startsWith("data:image/")) {
      return NextResponse.json(
        { ok: false, error: "Valid image data URL is required." },
        { status: 400 }
      );
    }

    const cloudName =
      process.env.CLOUDINARY_CLOUD_NAME?.trim() ||
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();

    if (!cloudName || (!uploadPreset && (!apiKey || !apiSecret))) {
      return NextResponse.json({
        ok: false,
        skipped: true,
        message:
          "Cloudinary env vars (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured yet. Using Firestore fallback.",
      });
    }

    const form = new FormData();
    form.append("file", dataUrl);
    form.append("folder", folder);
    if (publicId) {
      form.append("public_id", publicId);
    }

    if (apiKey && apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const paramsToSign: Record<string, string> = { folder, timestamp };
      if (publicId) paramsToSign.public_id = publicId;

      const sortedStr = Object.keys(paramsToSign)
        .sort()
        .map((k) => `${k}=${paramsToSign[k]}`)
        .join("&");

      const signature = crypto
        .createHash("sha1")
        .update(`${sortedStr}${apiSecret}`)
        .digest("hex");

      form.append("api_key", apiKey);
      form.append("timestamp", timestamp);
      form.append("signature", signature);
    } else if (uploadPreset) {
      form.append("upload_preset", uploadPreset);
    }

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: "POST", body: form }
    );

    const data = (await res.json()) as {
      secure_url?: string;
      width?: number;
      height?: number;
      error?: { message?: string };
    };

    if (!res.ok || !data.secure_url) {
      return NextResponse.json(
        {
          ok: false,
          error: data.error?.message || "Cloudinary upload failed.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      url: data.secure_url,
      width: data.width,
      height: data.height,
    });
  } catch (err) {
    console.error("Cloudinary upload error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Upload failed.",
      },
      { status: 500 }
    );
  }
}
