export function isMailConfigured() {
  return Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function shell(title, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f3e7;font-family:Arial,sans-serif;color:#07130d"><div style="max-width:520px;margin:0 auto;background:#fbfaf3;border:1px solid rgba(7,19,13,0.12);border-radius:24px;padding:32px"><p style="margin:0 0 6px;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#ff6b00">Goal Tracker</p><h1 style="margin:0 0 14px;font-size:26px;line-height:1.2">${escapeHtml(title)}</h1>${bodyHtml}</div></body></html>`;
}

function paragraph(text) {
  return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:rgba(7,19,13,0.75)">${escapeHtml(text)}</p>`;
}

function preBlock(text) {
  return `<div style="background:#07130d;border-radius:18px;padding:20px 22px"><pre style="margin:0;white-space:pre-wrap;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#fbfaf3">${escapeHtml(text)}</pre></div>`;
}

function codeBlock(code) {
  return `<div style="background:#07130d;border-radius:18px;padding:22px;text-align:center"><span style="font-size:40px;font-weight:900;letter-spacing:10px;color:#c8ff3d">${escapeHtml(code)}</span></div>`;
}

export async function sendEmail({ email, name, subject, textContent, htmlContent }) {
  if (!isMailConfigured()) {
    console.warn("BREVO_API_KEY or MAIL_FROM is not set, email was not sent.");
    return false;
  }
  const safeName = String(name || "there").replace(/[<>&"]/g, "").slice(0, 100) || "there";
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "api-key": process.env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { name: process.env.MAIL_FROM_NAME || "Goal Tracker", email: process.env.MAIL_FROM },
        to: [{ email, name: safeName || email }],
        subject: String(subject || "Goal Tracker").slice(0, 200),
        textContent: String(textContent || ""),
        htmlContent: String(htmlContent || ""),
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("Brevo email send failed:", response.status, detail.slice(0, 300));
      return false;
    }
    return true;
  } catch (error) {
    console.error("Brevo email send failed:", error);
    return false;
  }
}

export async function sendOtpEmail({ email, name, code }) {
  const safeName = String(name || "there").replace(/[<>&"]/g, "");
  return sendEmail({
    email,
    name,
    subject: `Goal Tracker verification code: ${code}`,
    textContent: [
      `Hello ${safeName},`,
      "",
      `Your Goal Tracker verification code is: ${code}`,
      "This code is valid for 10 minutes. Do not share it with anyone.",
      "",
      "If you did not create a Goal Tracker account, you can ignore this email.",
    ].join("\n"),
    htmlContent: shell("Verify your email",
      paragraph(`Hello ${safeName}, use this 6-digit code to finish creating your account. It is valid for 10 minutes.`)
      + codeBlock(code)
      + `<p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:rgba(7,19,13,0.6)">Do not share this code with anyone. If you did not create a Goal Tracker account, you can ignore this email.</p>`),
  });
}

export async function sendResetEmail({ email, name, code }) {
  const safeName = String(name || "there").replace(/[<>&"]/g, "");
  return sendEmail({
    email,
    name,
    subject: `Goal Tracker password reset code: ${code}`,
    textContent: [
      `Hello ${safeName},`,
      "",
      `Your Goal Tracker password reset code is: ${code}`,
      "This code is valid for 10 minutes. Do not share it with anyone.",
      "",
      "If you did not request a password reset, you can ignore this email. Your password will not change.",
    ].join("\n"),
    htmlContent: shell("Reset your password",
      paragraph(`Hello ${safeName}, use this 6-digit code to set a new password. It is valid for 10 minutes.`)
      + codeBlock(code)
      + `<p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:rgba(7,19,13,0.6)">Do not share this code with anyone. If you did not request a password reset, you can ignore this email. Your password will not change.</p>`),
  });
}

export async function sendReminderEmail({ email, name, goalsSummary }) {
  const safeName = String(name || "there").replace(/[<>&"]/g, "");
  const summary = Array.isArray(goalsSummary) ? goalsSummary.join("\n") : String(goalsSummary || "");
  return sendEmail({
    email,
    name,
    subject: "Goal Tracker reminder: today's goals are waiting",
    textContent: [
      `Hello ${safeName},`,
      "",
      "Here is what is still left for today:",
      "",
      summary,
      "",
      "Open Goal Tracker and finish one small task. Small steps every day win.",
    ].join("\n"),
    htmlContent: shell("Today's goals are waiting",
      paragraph(`Hello ${safeName}, here is what is still left for today:`)
      + preBlock(summary)
      + `<p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:rgba(7,19,13,0.6)">Open Goal Tracker and finish one small task. Small steps every day win.</p>`),
  });
}

export async function sendWeeklyReportEmail({ email, name, reportText }) {
  const safeName = String(name || "there").replace(/[<>&"]/g, "");
  const report = Array.isArray(reportText) ? reportText.join("\n") : String(reportText || "");
  return sendEmail({
    email,
    name,
    subject: "Goal Tracker weekly report",
    textContent: [
      `Hello ${safeName},`,
      "",
      "Here is your Goal Tracker report for the last 7 days:",
      "",
      report,
      "",
      "Keep going. Consistency beats intensity.",
    ].join("\n"),
    htmlContent: shell("Your weekly report",
      paragraph(`Hello ${safeName}, here is your Goal Tracker report for the last 7 days:`)
      + preBlock(report)
      + `<p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:rgba(7,19,13,0.6)">Keep going. Consistency beats intensity.</p>`),
  });
}
