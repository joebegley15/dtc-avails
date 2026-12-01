// Rules for a password a user chooses themselves: on /change-password and on
// a "Forgot password?" reset link. Pure, so both share one definition.
import { DEFAULT_PASSWORD } from "./auth";

export const MIN_PASSWORD_LENGTH = 8;
// bcrypt only uses the first 72 bytes; reject longer input instead of
// silently truncating it.
export const MAX_PASSWORD_BYTES = 72;

/** The reason the password can't be used, or null when it's fine. */
export function newPasswordError(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    return `Password must be at most ${MAX_PASSWORD_BYTES} bytes.`;
  }
  if (password.toLowerCase() === DEFAULT_PASSWORD.toLowerCase()) {
    return "Choose a password other than the default one.";
  }
  if (password !== confirm) {
    return "The two passwords don't match.";
  }
  return null;
}
