// Sends email through Resend's REST API (installed from the Vercel
// Marketplace, which sets RESEND_API_KEY). EMAIL_FROM must be an address on a
// domain verified in Resend; Resend's onboarding@resend.dev fallback can only
// deliver to the Resend account owner, so it's for testing only.
const DEFAULT_FROM = "Texahoma Avails <onboarding@resend.dev>";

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
      from: process.env.EMAIL_FROM || DEFAULT_FROM,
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
