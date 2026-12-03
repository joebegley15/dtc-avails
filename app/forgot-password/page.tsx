import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b-4 border-[#DA1717] px-4 py-4">
        <span className="text-xl font-bold tracking-tight text-[#1F3A5F]">
          Texahoma Avails
        </span>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-10">
        <h1 className="text-lg font-semibold text-zinc-950">Forgot your password?</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Enter the email you sign in with and we&apos;ll send you a link to choose a new password.
        </p>
        <ForgotPasswordForm />
        <a href="/login" className="mt-4 text-sm text-zinc-500 underline hover:text-zinc-950">
          Back to sign in
        </a>
      </main>
    </div>
  );
}
