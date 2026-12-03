"use client";

import { useActionState } from "react";
import { resetPasswordWithToken, type ResetPasswordState } from "./actions";

const initialState: ResetPasswordState = {};

const inputClass =
  "rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm text-zinc-950 outline-none focus:border-[#DA1717]";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(
    resetPasswordWithToken.bind(null, token),
    initialState
  );

  if (state.expired) {
    return (
      <p className="mt-6 text-sm text-red-600">
        This link has expired or was already used.{" "}
        <a href="/forgot-password" className="underline">Send a new one</a>.
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-3">
      <input
        type="password"
        name="password"
        placeholder="New password"
        required
        minLength={8}
        autoFocus
        autoComplete="new-password"
        className={inputClass}
      />
      <input
        type="password"
        name="confirm"
        placeholder="Confirm new password"
        required
        minLength={8}
        autoComplete="new-password"
        className={inputClass}
      />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-[#DA1717] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
