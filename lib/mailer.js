export function isMailConfigured() {
  return Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);
}

export async function sendOtpEmail({ email, name, code }) {
  const safeName = String(name || "there").replace(/[<>&"]/g, "");
  if (!isMailConfigured()) {
    console.warn("BREVO_API_KEY or MAIL_FROM is not set, verification email was not sent.");
    return false;
  }
  const senderName = process.env.MAIL_FROM_NAME || "Goal Tracker";
  const subject = `Goal Tracker verification code: ${code}`;
  const textContent = [
    `Hello ${safeName},`,
    "",
    `Your Goal Tracker verification code is: ${code}`,
    "This code is valid for 10 minutes. Do not share it with anyone.",
    "",
    "If you did not create a Goal Tracker account, you can ignore this email.",
  ].join("\n");
  const htmlContent = `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f3e7;font-family:Arial,sans-serif;color:#07130d"><div style="max-width:520px;margin:0 auto;background:#fbfaf3;border:1px solid rgba(7,19,13,0.12);border-radius:24px;padding:32px"><p style="margin:0 0 6px;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#ff6b00">Goal Tracker</p><h1 style="margin:0 0 14px;font-size:26px;line-height:1.2">Verify your email</h1><p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:rgba(7,19,13,0.75)">Hello ${safeName}, use this 6-digit code to finish creating your account. It is valid for 10 minutes.</p><div style="background:#07130d;border-radius:18px;padding:22px;text-align:center"><span style="font-size:40px;font-weight:900;letter-spacing:10px;color:#c8ff3d">${code}</span></div><p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:rgba(7,19,13,0.6)">Do not share this code with anyone. If you did not create a Goal Tracker account, you can ignore this email.</p></div></body></html>`;
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "api-key": process.env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: process.env.MAIL_FROM },
        to: [{ email, name: safeName || email }],
        subject,
        textContent,
        htmlContent,
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("Brevo email send failed:", response.status, detail.slice(0, 300));
      return false;
    }
    return true;
  } catch (error) {
    console.error("Brevo email send failed:", error.message);
    return false;
  }
}
