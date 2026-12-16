import nodemailer from "nodemailer";
import { site } from "./site";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ─────────────────────────  Transport  ───────────────────────── */

function smtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

function defaultFrom() {
  const host = (process.env.SMTP_HOST ?? "").toLowerCase();
  const smtpUser = process.env.SMTP_USER ?? "";
  const fromRaw = process.env.MAIL_FROM ?? "";
  const fromAddress = fromRaw.match(/<([^>]+)>/)?.[1] ?? fromRaw.trim();
  const fromName = fromRaw.match(/^\s*"?([^"<]*)"?\s*</)?.[1]?.trim() || site.shortName;

  // Gmail only sends from the authenticated account, so force that address.
  if (host.includes("gmail.com") || host.includes("googlemail.com")) {
    return `"${fromName}" <${smtpUser || fromAddress || process.env.NOTIFICATION_EMAIL || "no-reply@localhost"}>`;
  }

  if (fromRaw) return fromRaw;
  return `"${fromName}" <${smtpUser || process.env.NOTIFICATION_EMAIL || "no-reply@localhost"}>`;
}

async function sendViaSmtp({
  to,
  subject,
  html,
  replyTo,
}: {
  to: string[];
  subject: string;
  html: string;
  replyTo?: string;
}) {
  const port = Number(process.env.SMTP_PORT);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: defaultFrom(),
    to,
    subject,
    html,
    ...(replyTo ? { replyTo } : {}),
  });
}

async function sendViaResend({
  apiKey,
  to,
  subject,
  html,
  replyTo,
}: {
  apiKey: string;
  to: string[];
  subject: string;
  html: string;
  replyTo?: string;
}) {
  const res = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? `"${site.shortName}" <onboarding@resend.dev>`,
      to,
      subject,
      html,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });

  if (!res.ok) {
    console.error("[website] Resend error:", res.status, await res.text());
    return false;
  }
  return true;
}

/**
 * Sends an email using the first configured provider:
 *   1) SMTP (SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS) — works with any mailbox
 *   2) Resend (RESEND_API_KEY)
 *   3) Log only (local preview / no env yet)
 */
async function deliver({
  kind,
  to,
  subject,
  html,
  replyTo,
  debug,
}: {
  kind: string;
  to: string[];
  subject: string;
  html: string;
  replyTo?: string;
  debug: unknown;
}) {
  if (to.length === 0) {
    console.info(`[website] ${kind} (no recipients configured):`, JSON.stringify(debug, null, 2));
    return { ok: true as const, skipped: true as const };
  }

  // Replies should always land in a real, monitored inbox.
  const resolvedReplyTo = replyTo ?? ((process.env.MAIL_REPLY_TO ?? "").trim() || site.email);

  if (smtpConfigured()) {
    try {
      await sendViaSmtp({ to, subject, html, replyTo: resolvedReplyTo || undefined });
      return { ok: true as const };
    } catch (error) {
      console.error("[website] SMTP send failed:", error);
      return {
        ok: false as const,
        message: "We could not deliver your message right now. Please WhatsApp us instead.",
      };
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    try {
      const ok = await sendViaResend({ apiKey, to, subject, html, replyTo: resolvedReplyTo || undefined });
      if (!ok) {
        return {
          ok: false as const,
          message: "We could not deliver your message right now. Please WhatsApp us instead.",
        };
      }
      return { ok: true as const };
    } catch (error) {
      console.error("[website] Resend request failed:", error);
      return {
        ok: false as const,
        message: "We could not deliver your message right now. Please WhatsApp us instead.",
      };
    }
  }

  console.info(`[website] ${kind} (email not configured):`, JSON.stringify(debug, null, 2));
  return { ok: true as const, skipped: true as const };
}

/* ─────────────────────────  Templates  ───────────────────────── */

type MailArgs = {
  subject: string;
  replyTo?: string;
  rows: Array<[label: string, value: string]>;
};

/** Notifies the admissions team about a website form submission. */
export async function sendNotification({ subject, replyTo, rows }: MailArgs) {
  const recipients = (process.env.NOTIFICATION_EMAIL ?? process.env.TRIAL_TO_EMAIL ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#17251f">
      <div style="background:#0f322a;padding:24px 28px">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#dbbc72">${escapeHtml(
          site.name
        )}</p>
        <h1 style="margin:8px 0 0;font-size:22px;font-weight:600;color:#faf5ea">${escapeHtml(subject)}</h1>
      </div>
      <table style="width:100%;border-collapse:collapse">
        ${rows
          .map(
            ([label, value]) => `
          <tr>
            <td style="padding:12px 28px;border-bottom:1px solid #eee5d3;font-size:12px;color:#6b786f;width:38%;vertical-align:top">${escapeHtml(
              label
            )}</td>
            <td style="padding:12px 28px;border-bottom:1px solid #eee5d3;font-size:13px;color:#17251f">${escapeHtml(
              value
            )}</td>
          </tr>`
          )
          .join("")}
      </table>
      <p style="padding:18px 28px;font-size:11px;color:#8f9a93">
        Sent automatically from the ${escapeHtml(site.name)} website.
      </p>
    </div>
  `;

  return deliver({
    kind: "Form submission",
    to: recipients,
    subject,
    html,
    replyTo,
    debug: { subject, replyTo, rows },
  });
}

/**
 * Sends the applicant a confirmation of their 3 free trial classes.
 */
export async function sendTrialConfirmation({
  email,
  name,
  course,
  preferredTime,
  reference,
}: {
  email: string;
  name: string;
  course: string;
  preferredTime: string;
  reference: string;
}) {
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#17251f">
      <div style="background:#0f322a;padding:26px 28px">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#dbbc72">${escapeHtml(
          site.name
        )}</p>
        <h1 style="margin:10px 0 0;font-size:24px;font-weight:600;color:#faf5ea">Your 3 free trial classes are confirmed</h1>
      </div>
      <div style="padding:24px 28px">
        <p style="margin:0 0 14px;font-size:14px;line-height:1.7">Assalamu alaikum ${escapeHtml(
          name
        )},</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.7">
          Thank you for requesting a free trial with ${escapeHtml(site.name)}. We have received your
          details and our admissions team will contact you on WhatsApp or at this email within one
          working day to confirm your teacher and class time.
        </p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:18px">
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:12px;color:#6b786f">Course</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:13px">${escapeHtml(
              course
            )}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:12px;color:#6b786f">Preferred time</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:13px">${escapeHtml(
              preferredTime
            )}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:12px;color:#6b786f">Reference</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:13px">${escapeHtml(
              reference
            )}</td>
          </tr>
        </table>
        <p style="margin:0 0 8px;font-size:13px;line-height:1.7">
          No payment details were taken. If you have any questions, reply to this email or message us on WhatsApp at
          <a href="https://wa.me/${site.whatsappNumber}" style="color:#96702f">+${escapeHtml(
            site.whatsappNumber
          )}</a>.
        </p>
        <p style="margin:18px 0 0;font-size:12px;color:#8f9a93">JazakAllahu khairan,<br />${escapeHtml(
          site.name
        )}</p>
      </div>
    </div>
  `;

  return deliver({
    kind: "Trial confirmation",
    to: [email],
    subject: `Your 3 free trial classes are confirmed — ${site.shortName}`,
    html,
    debug: { email, name, course, preferredTime, reference },
  });
}

/**
 * Confirms a paid plan request and explains the next payment step.
 */
export async function sendEnrollmentConfirmation({
  email,
  name,
  planName,
  schedule,
  price,
  reference,
}: {
  email: string;
  name: string;
  planName: string;
  schedule: string;
  price: string;
  reference: string;
}) {
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#17251f">
      <div style="background:#0f322a;padding:26px 28px">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#dbbc72">${escapeHtml(
          site.name
        )}</p>
        <h1 style="margin:10px 0 0;font-size:24px;font-weight:600;color:#faf5ea">Your plan request is received</h1>
      </div>
      <div style="padding:24px 28px">
        <p style="margin:0 0 14px;font-size:14px;line-height:1.7">Assalamu alaikum ${escapeHtml(
          name
        )},</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.7">
          Thank you for choosing ${escapeHtml(planName)}. Our admissions team will message you on
          WhatsApp within one working day to confirm payment details, your teacher and your first
          class — in shaa Allah.
        </p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:18px">
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:12px;color:#6b786f">Plan</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:13px">${escapeHtml(
              planName
            )}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:12px;color:#6b786f">Schedule</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:13px">${escapeHtml(
              schedule
            )}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:12px;color:#6b786f">Fee</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:13px">${escapeHtml(
              price
            )}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:12px;color:#6b786f">Reference</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee5d3;font-size:13px">${escapeHtml(
              reference
            )}</td>
          </tr>
        </table>
        <p style="margin:0;font-size:13px;line-height:1.7">
          Questions? Reply to this email or message us on WhatsApp at
          <a href="https://wa.me/${site.whatsappNumber}" style="color:#96702f">+${escapeHtml(
            site.whatsappNumber
          )}</a>.
        </p>
        <p style="margin:18px 0 0;font-size:12px;color:#8f9a93">JazakAllahu khairan,<br />${escapeHtml(
          site.name
        )}</p>
      </div>
    </div>
  `;

  return deliver({
    kind: "Plan confirmation",
    to: [email],
    subject: `Your ${planName} request — ${site.shortName}`,
    html,
    debug: { email, name, planName, schedule, price, reference },
  });
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

export function clean(value: unknown, max = 2000) {
  return String(value ?? "").trim().slice(0, max);
}
