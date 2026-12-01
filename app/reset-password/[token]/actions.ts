"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { sql } from "@/lib/db";
import { hashResetToken } from "@/lib/password-reset";
import { newPasswordError } from "@/lib/password-rules";
import { roleHomePath, type Role } from "@/lib/roles";
import { createSession } from "@/lib/session";

export type ResetPasswordState = { error?: string; expired?: boolean };

export async function resetPasswordWithToken(
  token: string,
  _prevState: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const passwordError = newPasswordError(password, confirm);
  if (passwordError) return { error: passwordError };

  const passwordHash = await bcrypt.hash(password, 10);

  // Claiming the token and checking it in one statement means two submits of
  // the same link can't both succeed.
  const claimed = (await sql`
    update password_resets set used_at = now()
    where token_hash = ${hashResetToken(token)}
      and used_at is null and expires_at > now()
    returning user_id
  `) as { user_id: number }[];
  const userId = claimed[0]?.user_id;
  if (userId === undefined) return { expired: true };

  const [users] = await sql.transaction([
    sql`
      update users
      set password_hash = ${passwordHash}, must_change_password = false,
        -- A sign-in link is a standing way into the account: retire it too.
        access_token = null, token_created_at = null
      where id = ${userId}
      returning role
    `,
    // Any other reset links sent to this account stop working.
    sql`
      update password_resets set used_at = now()
      where user_id = ${userId} and used_at is null
    `,
  ]);
  const role = (users as { role: Role }[])[0]?.role;
  if (!role) return { expired: true };

  await createSession(userId);
  redirect(roleHomePath(role));
}
