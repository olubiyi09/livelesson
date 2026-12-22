/**
 * LiveLesson's email designs. Each template returns a subject, a plain-text
 * body (for clients that block HTML, and for previews) and an HTML body.
 *
 * Email HTML is not web HTML: Gmail and Outlook drop <style> blocks, web fonts
 * and most layout CSS. So the markup uses tables and inline styles, a system
 * font stack and no images (they are often blocked, and cost students data).
 *
 * No "server-only": scripts/create-staff.mts imports this file too.
 * Every value put into HTML goes through esc().
 */

export type EmailContent = { subject: string; text: string; html: string };

const C = {
  canvas: "#f6f4ee",
  card: "#ffffff",
  line: "#e4e0d4",
  ink: "#14181f",
  muted: "#59605a",
  brand: "#0f6b4a",
  brandSoft: "#e5f0ea",
  forest: "#0e2a20",
  forestText: "#cfe3da",
  sunSoft: "#fcefc9",
  sunInk: "#6b4a00",
};
const FONT = "Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
// For codes and passwords: every character the same width, and 0/O, 1/l easy to tell apart.
const MONO = "'SF Mono', Menlo, Consolas, 'Roboto Mono', 'Courier New', monospace";

export function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** First name for a greeting, e.g. "Mr. Tunde Adebayo" → "Mr. Tunde". Falls back to "there". */
function greetingName(name: string | undefined) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "there";
  return /^(mr|mrs|ms|miss|dr|prof)\.?$/i.test(parts[0]) && parts[1] ? `${parts[0]} ${parts[1]}` : parts[0];
}

function paragraph(html: string, extra = "") {
  return `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:24px;color:${C.ink};${extra}">${html}</p>`;
}

function smallPrint(html: string) {
  return `<p style="margin:0 0 12px;font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};">${html}</p>`;
}

/** A button made of a table cell, so it shows as a button in Outlook too. */
function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
  <tr><td style="border-radius:12px;background:${C.brand};">
    <a href="${esc(href)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:16px;font-weight:700;line-height:20px;color:#ffffff;text-decoration:none;border-radius:12px;">${esc(label)}</a>
  </td></tr>
</table>`;
}

/**
 * The frame every email shares: a dark green band with the name, a white card,
 * and a quiet footer saying why the email was sent.
 */
function layout({ preheader, heading, body, footer }: { preheader: string; heading: string; body: string; footer: string }) {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${esc(heading)}</title>
</head>
<body style="margin:0;padding:0;background:${C.canvas};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.canvas};">
  <tr><td align="center" style="padding:24px 12px 40px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
      <tr><td style="background:${C.forest};border-radius:16px 16px 0 0;padding:20px 28px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="width:32px;height:32px;background:${C.brand};border-radius:9px;text-align:center;vertical-align:middle;font-family:${FONT};font-size:17px;font-weight:800;line-height:32px;color:#ffffff;">L</td>
          <td style="padding-left:10px;font-family:${FONT};font-size:19px;font-weight:700;letter-spacing:-0.2px;color:#ffffff;">LiveLesson</td>
        </tr></table>
      </td></tr>
      <tr><td style="background:${C.card};border:1px solid ${C.line};border-top:0;border-radius:0 0 16px 16px;padding:32px 28px 20px;">
        <h1 style="margin:0 0 16px;font-family:${FONT};font-size:24px;line-height:30px;font-weight:700;letter-spacing:-0.3px;color:${C.ink};">${esc(heading)}</h1>
        ${body}
      </td></tr>
      <tr><td style="padding:20px 28px 0;">
        ${footer}
        <p style="margin:0;font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};">LiveLesson: live classes for JAMB, WAEC, NECO and GCE.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/* ---------------- Sign-in code ---------------- */

export function signInCodeEmail({ code, minutes }: { code: string; minutes: number }): EmailContent {
  const subject = `${code} is your LiveLesson code`;
  const text = [
    `Your LiveLesson sign-in code is: ${code}`,
    "",
    `Type it on the sign-in page. It works once and expires in ${minutes} minutes.`,
    "",
    "Never share this code. LiveLesson staff will never ask you for it.",
    "If you did not try to sign in, ignore this email: nobody can get in without the code.",
  ].join("\n");

  // The code panel is styled like an exam admission slip: dashed edge, warm paper.
  const body = `
${paragraph("Type this code on the sign-in page to continue.")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px;">
  <tr><td align="center" style="background:${C.sunSoft};border:2px dashed ${C.sunInk};border-radius:14px;padding:22px 12px 18px;">
    <div style="font-family:${FONT};font-size:13px;line-height:18px;font-weight:600;color:${C.sunInk};margin-bottom:6px;">Your sign-in code</div>
    <div style="font-family:${MONO};font-size:38px;line-height:46px;font-weight:700;letter-spacing:10px;color:${C.ink};padding-left:10px;">${esc(code)}</div>
    <div style="font-family:${FONT};font-size:13px;line-height:18px;color:${C.sunInk};margin-top:6px;">Expires in ${minutes} minutes · works once</div>
  </td></tr>
</table>
${paragraph(`<strong>Never share this code.</strong> LiveLesson staff will never ask you for it, by phone, WhatsApp or email.`, `font-size:15px;line-height:22px;`)}`;

  const footer = smallPrint("You got this email because someone tried to sign in to LiveLesson with this address. If it was not you, ignore it: nobody can get in without the code.");
  return {
    subject,
    text,
    html: layout({ preheader: `Your code is ${code}. It expires in ${minutes} minutes.`, heading: "Your sign-in code", body, footer }),
  };
}

/* ---------------- Staff temporary password ---------------- */

export function staffPasswordEmail({
  name,
  email,
  role,
  tempPassword,
  loginUrl,
  expiresInDays,
  kind,
}: {
  name?: string;
  email: string;
  role: "teacher" | "admin";
  tempPassword: string;
  loginUrl: string;
  expiresInDays: number;
  kind: "invite" | "reset";
}): EmailContent {
  const roleWord = role === "admin" ? "an admin" : "a teacher";
  const subject = kind === "invite" ? `You're invited to LiveLesson as ${roleWord}` : "Your new LiveLesson password";
  const intro =
    kind === "invite"
      ? `You have been added to LiveLesson as ${roleWord}. Log in with the temporary password below, then choose your own.`
      : "Your LiveLesson password was reset. Log in with the temporary password below, then choose a new one.";
  const days = `${expiresInDays} day${expiresInDays === 1 ? "" : "s"}`;

  const text = [
    `Hello ${greetingName(name)},`,
    "",
    intro,
    "",
    `Log in at: ${loginUrl}`,
    `Email: ${email}`,
    `Temporary password: ${tempPassword}`,
    "",
    `The temporary password works for ${days}. After you log in you will choose your own password, and this one stops working.`,
    "",
    "Teachers and admins log in only with their password, on the staff log-in page. Google and email codes do not work for staff accounts.",
    "If you were not expecting this email, ignore it and tell the LiveLesson team.",
  ].join("\n");

  const row = (label: string, value: string, mono = false) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid ${C.line};font-family:${FONT};font-size:14px;line-height:20px;color:${C.muted};width:42%;vertical-align:top;">${label}</td>
      <td style="padding:10px 0;border-bottom:1px solid ${C.line};font-family:${mono ? MONO : FONT};font-size:${mono ? 18 : 15}px;line-height:22px;font-weight:${mono ? 700 : 600};color:${C.ink};word-break:break-all;${mono ? "letter-spacing:1px;" : ""}">${value}</td>
    </tr>`;

  const body = `
${paragraph(`Hello ${esc(greetingName(name))},`)}
${paragraph(esc(intro))}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px;background:${C.canvas};border-radius:14px;">
  <tr><td style="padding:6px 20px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      ${row("Email", esc(email))}
      ${row("Temporary password", esc(tempPassword), true)}
      <tr><td colspan="2" style="padding:10px 0;font-family:${FONT};font-size:13px;line-height:18px;color:${C.muted};">Works for ${days}, and only until you choose your own.</td></tr>
    </table>
  </td></tr>
</table>
${button(loginUrl, "Log in to LiveLesson")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">
  <tr><td style="background:${C.brandSoft};border-radius:12px;padding:14px 16px;font-family:${FONT};font-size:14px;line-height:21px;color:${C.ink};">
    Staff log in only with a password, on the staff log-in page. Google and email codes do not work for teacher and admin accounts.
  </td></tr>
</table>`;

  const footer = smallPrint("If you were not expecting this email, ignore it and tell the LiveLesson team. The password stops working on its own.");
  return {
    subject,
    text,
    html: layout({
      preheader: kind === "invite" ? "Your temporary password and how to log in." : "Your new temporary password.",
      heading: kind === "invite" ? "Welcome to LiveLesson" : "Your password was reset",
      body,
      footer,
    }),
  };
}

/* ---------------- Announcements ---------------- */

export function announcementEmail({ title, body: message }: { title: string; body: string }): EmailContent {
  const html = message
    .trim()
    .split(/\n{2,}/)
    .map((para) => paragraph(esc(para).replace(/\n/g, "<br>")))
    .join("\n");
  return {
    subject: title,
    text: `${message}\n\n— LiveLesson`,
    html: layout({
      preheader: message.slice(0, 120),
      heading: title,
      body: html,
      footer: smallPrint("You got this because you have a LiveLesson account."),
    }),
  };
}

/** Label / value rows, e.g. on a receipt. */
function detailRows(rows: [label: string, value: string][]) {
  const cells = rows
    .map(
      ([label, value], i) => `<tr>
    <td style="padding:10px 0;${i ? `border-top:1px solid ${C.line};` : ""}font-family:${FONT};font-size:14px;line-height:20px;color:${C.muted};">${esc(label)}</td>
    <td align="right" style="padding:10px 0;${i ? `border-top:1px solid ${C.line};` : ""}font-family:${FONT};font-size:14px;line-height:20px;font-weight:600;color:${C.ink};">${esc(value)}</td>
  </tr>`,
    )
    .join("\n");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;">${cells}</table>`;
}

/* ---------------- Class reminder ---------------- */

export function classReminderEmail({
  name,
  classTitle,
  teacherName,
  time,
  classUrl,
  settingsUrl,
}: {
  name?: string;
  /** "Physics: Projectile motion" */
  classTitle: string;
  teacherName: string;
  /** "6:00 pm to 7:00 pm" */
  time: string;
  /** The class page on LiveLesson, where the Join button is. */
  classUrl: string;
  settingsUrl: string;
}): EmailContent {
  const subject = `In 30 minutes: ${classTitle}`;
  const text = [
    `Hi ${greetingName(name)},`,
    "",
    `${classTitle} with ${teacherName} starts soon: today, ${time}.`,
    "",
    `Join from LiveLesson (the Join button opens 15 minutes before class): ${classUrl}`,
    "",
    `Turn reminders off: ${settingsUrl}`,
  ].join("\n");

  // The class sits in a dark "timetable slot", like the next-class card in the app.
  const body = `
${paragraph(`Hi ${esc(greetingName(name))}, your class starts in 30 minutes.`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;">
  <tr><td style="background:${C.forest};border-radius:14px;padding:20px 22px;">
    <div style="font-family:${FONT};font-size:13px;line-height:18px;font-weight:600;color:${C.sunSoft};margin-bottom:6px;">Today · ${esc(time)}</div>
    <div style="font-family:${FONT};font-size:21px;line-height:27px;font-weight:700;color:#ffffff;">${esc(classTitle)}</div>
    <div style="font-family:${FONT};font-size:14px;line-height:20px;color:${C.forestText};margin-top:4px;">with ${esc(teacherName)}</div>
  </td></tr>
</table>
${button(classUrl, "Go to the class")}
${smallPrint("The Join button opens 15 minutes before class. Use a good connection and have your notebook ready.")}`;

  const footer = smallPrint(
    `You asked for reminders for this class. <a href="${esc(settingsUrl)}" style="color:${C.muted};">Turn reminders off</a>.`,
  );
  return { subject, text, html: layout({ preheader: `${classTitle} with ${teacherName}, today ${time}.`, heading: "Class starts soon", body, footer }) };
}

/* ---------------- Payment receipt ---------------- */

export function receiptEmail({
  name,
  packageName,
  amount,
  reference,
  paidOn,
  paidWith,
  validUntil,
  receiptUrl,
}: {
  name?: string;
  packageName: string;
  /** "₦15,000" */
  amount: string;
  reference: string;
  /** "22 Dec 2026" */
  paidOn: string;
  /** "Card ending 4081", "Bank transfer"… */
  paidWith: string;
  /** "22 Mar 2027" */
  validUntil: string;
  receiptUrl: string;
}): EmailContent {
  const subject = `Receipt: ${packageName}, ${amount}`;
  const text = [
    `Hi ${greetingName(name)},`,
    "",
    `Thank you. We received your payment for the ${packageName} subscription.`,
    "",
    `Amount: ${amount}`,
    `Paid on: ${paidOn}`,
    `Paid with: ${paidWith}`,
    `Valid until: ${validUntil}`,
    `Reference: ${reference}`,
    "",
    `Your receipt: ${receiptUrl}`,
  ].join("\n");

  const body = `
${paragraph(`Hi ${esc(greetingName(name))}, thank you. We received your payment, and every class and note is open to you until <strong>${esc(validUntil)}</strong>.`)}
${detailRows([
  ["Subscription", packageName],
  ["Amount", amount],
  ["Paid on", paidOn],
  ["Paid with", paidWith],
  ["Valid until", validUntil],
  ["Reference", reference],
])}
${button(receiptUrl, "View receipt")}
${smallPrint("Keep this email as your receipt. If something looks wrong, contact us on WhatsApp and give the reference above.")}`;

  return {
    subject,
    text,
    html: layout({ preheader: `${amount} received for ${packageName}. Valid until ${validUntil}.`, heading: "Payment received", body, footer: smallPrint("You got this because you paid for a LiveLesson subscription.") }),
  };
}
