"use client";

import { useActionState } from "react";
import { requestPasswordReset, type ForgotPasswordState } from "./actions";

const initialState: ForgotPasswordState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialState);

  if (state.sent) {
    return (
      <p className="mt-6 rounded-md border border-black/10 px-3 py-3 text-sm text-zinc-700">
        If that email has an account, a reset link is on its way. It works once
        and expires in an hour. Check your spam folder if it doesn&apos;t show up.
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-3">
      <input
        type="email"
        name="email"
        placeholder="Email"
        required
        autoFocus
        autoCapitalize="none"
        autoComplete="email"
        spellCheck={false}
        className="rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm text-zinc-950 outline-none focus:border-[#DA1717]"
      />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-[#DA1717] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Sending…" : "Email me a reset link"}
      </button>
    </form>
  );
}
