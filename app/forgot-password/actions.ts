"use server";

import { sql } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import {
  RESET_COOLDOWN_SECONDS,
  RESET_TTL_MINUTES,
  appOrigin,
  hashResetToken,
  newResetToken,
} from "@/lib/password-reset";

export type ForgotPasswordState = { sent?: boolean; error?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Emails a one-time reset link. The reply is the same whether or not the
 * email has an account, so the form can't be used to find out who's signed up.
 */
export async function requestPasswordReset(
  _prevState: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email." };

  const users = (await sql`
    select id, name, email from users where lower(email) = ${email}
  `) as { id: number; name: string; email: string }[];
  const user = users[0];
  if (!user) return { sent: true };

  // One email a minute per account, so the form can't be used to flood
  // someone's inbox.
  const recent = await sql`
    select 1 from password_resets
    where user_id = ${user.id}
      and created_at > now() - make_interval(secs => ${RESET_COOLDOWN_SECONDS})
  `;
  if (recent.length > 0) return { sent: true };

  const token = newResetToken();
  await sql`
    insert into password_resets (token_hash, user_id, expires_at)
    values (
      ${hashResetToken(token)}, ${user.id},
      now() + make_interval(mins => ${RESET_TTL_MINUTES})
    )
  `;

  const link = `${await appOrigin()}/reset-password/${token}`;
  try {
    await sendEmail({
      to: user.email,
      subject: "Reset your Texahoma Avails password",
      text:
        `Hi ${user.name},\n\n` +
        `Someone asked to reset the password for your Texahoma Avails account. ` +
        `To choose a new one, open this link within ${RESET_TTL_MINUTES} minutes:\n\n${link}\n\n` +
        `If that wasn't you, ignore this email: your password stays the same.\n`,
      html:
        `<p>Hi ${escapeHtml(user.name)},</p>` +
        `<p>Someone asked to reset the password for your Texahoma Avails account. ` +
        `To choose a new one, open this link within ${RESET_TTL_MINUTES} minutes:</p>` +
        `<p><a href="${link}">Reset my password</a></p>` +
        `<p>If that wasn't you, ignore this email: your password stays the same.</p>`,
    });
  } catch (err) {
    console.error("Password reset email failed", err);
    return { error: "We couldn't send the email. Try again in a few minutes." };
  }

  return { sent: true };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
