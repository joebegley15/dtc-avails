// Sends email through Resend's REST API. The Vercel Marketplace install sets
// RESEND_API_KEY and RESEND_EMAIL_DOMAIN (the verified sending domain).
// EMAIL_FROM overrides the whole from address if it's ever set.
function fromAddress(): string {
  if (process.env.EMAIL_FROM) return process.env.EMAIL_FROM;
  const domain = process.env.RESEND_EMAIL_DOMAIN;
  if (!domain) {
    throw new Error("RESEND_EMAIL_DOMAIN (or EMAIL_FROM) environment variable is not set");
  }
  return `Texahoma Avails <no-reply@${domain}>`;
}

export type Email = { to: string; subject: string; text: string; html: string };

export async function sendEmail(email: Email): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY environment variable is not set");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: [email.to],
      subject: email.subject,
      text: email.text,
      html: email.html,
    }),
  });

  if (!res.ok) {
    throw new Error(`Resend returned ${res.status}: ${await res.text()}`);
  }
}
