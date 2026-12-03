// "Forgot password?" tokens. The link carries a random token; the database
// only keeps its SHA-256, and each one works once, for RESET_TTL_MINUTES.
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { sql } from "./db";

export const RESET_TTL_MINUTES = 60;
/** A second request for the same account within this window sends nothing. */
export const RESET_COOLDOWN_SECONDS = 60;

export function newResetToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** The user a still-valid, unused token belongs to, or null. */
export async function userIdForResetToken(token: string): Promise<number | null> {
  const rows = (await sql`
    select user_id from password_resets
    where token_hash = ${hashResetToken(token)}
      and used_at is null and expires_at > now()
  `) as { user_id: number }[];
  return rows[0]?.user_id ?? null;
}

/**
 * The site's own origin for links in emails. Prefers configured values over
 * the request's Host header, which the sender controls.
 */
export async function appOrigin(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
