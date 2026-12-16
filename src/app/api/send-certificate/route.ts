import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

interface SendCertificatePayload {
  to: string;
  name: string;
  rollNo: string;
  teamId?: string;
  award?: string;
  imageDataUrl: string;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<SendCertificatePayload>;
    const to = body.to?.trim() ?? "";
    const name = body.name?.trim() ?? "Participant";
    const rollNo = body.rollNo?.trim() ?? "CODATHON";
    const teamId = body.teamId?.trim() ?? "";
    const award = body.award?.trim() ?? "Certificate of Participation";
    const imageDataUrl = body.imageDataUrl ?? "";

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) {
      return NextResponse.json(
        { ok: false, error: "Valid recipient email address is required." },
        { status: 400 }
      );
    }

    if (
      !imageDataUrl.startsWith("data:image/") &&
      !imageDataUrl.startsWith("https://")
    ) {
      return NextResponse.json(
        { ok: false, error: "Valid certificate image URL is required." },
        { status: 400 }
      );
    }

    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const smtpPort = Number(process.env.SMTP_PORT || "465");
    const smtpFrom =
      process.env.SMTP_FROM?.trim() ||
      (smtpUser ? `Codathon 2K26 <${smtpUser}>` : "");

    if (!smtpUser || !smtpPass) {
      return NextResponse.json({
        ok: false,
        skipped: true,
        message:
          "SMTP credentials (SMTP_USER / SMTP_PASS) are not configured yet. Your feedback was saved and your certificate is ready to download below.",
      });
    }

    let attachment: {
      filename: string;
      content?: Buffer;
      path?: string;
      contentType?: string;
    };

    if (imageDataUrl.startsWith("https://")) {
      attachment = {
        filename: `Codathon2K26_Certificate_${rollNo}.png`,
        path: imageDataUrl,
      };
    } else {
      const match = imageDataUrl.match(
        /^data:image\/(png|jpeg|jpg);base64,(.+)$/i
      );
      if (!match) {
        return NextResponse.json(
          { ok: false, error: "Unsupported certificate image format." },
          { status: 400 }
        );
      }

      const ext = match[1].toLowerCase() === "png" ? "png" : "jpg";
      const buffer = Buffer.from(match[2], "base64");
      attachment = {
        filename: `Codathon2K26_Certificate_${rollNo}.${ext}`,
        content: buffer,
        contentType: ext === "png" ? "image/png" : "image/jpeg",
      };
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: smtpFrom,
      to,
      subject: `Codathon 2K26 E-Certificate — ${name} (${rollNo})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0b0e14; color: #e6e8ed; padding: 28px; border-radius: 10px; border: 1px solid #c5a059;">
          <h2 style="color: #ffd700; margin-top: 0;">One Day Intra Codathon 2K26</h2>
          <p>Dear <strong>${name}</strong> (${rollNo}${teamId ? ` • ${teamId}` : ""}),</p>
          <p>Thank you for submitting your valuable feedback for <strong>Codathon 2K26</strong>!</p>
          <p>Please find attached your official <strong>${award}</strong> E-Certificate.</p>
          <p style="margin-top: 24px; font-size: 12px; color: #94a3b8;">
            Department of Computer Application (UG &amp; PG)<br/>
            Ayya Nadar Janaki Ammal College, Sivakasi
          </p>
        </div>
      `,
      attachments: [attachment],
    });

    return NextResponse.json({
      ok: true,
      message: `E-Certificate sent to ${to}`,
    });
  } catch (err) {
    console.error("Failed to send certificate email:", err);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error ? err.message : "Failed to send email.",
      },
      { status: 500 }
    );
  }
}
