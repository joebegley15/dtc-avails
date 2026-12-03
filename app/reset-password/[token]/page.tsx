import { userIdForResetToken } from "@/lib/password-reset";
import { ResetPasswordForm } from "./reset-password-form";

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const valid = (await userIdForResetToken(token)) !== null;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b-4 border-[#DA1717] px-4 py-4">
        <span className="text-xl font-bold tracking-tight text-[#1F3A5F]">
          Texahoma Avails
        </span>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-10">
        <h1 className="text-lg font-semibold text-zinc-950">Choose a new password</h1>
        {valid ? (
          <>
            <p className="mt-1 text-sm text-zinc-600">
              At least 8 characters, and not the default one.
            </p>
            <ResetPasswordForm token={token} />
          </>
        ) : (
          <p className="mt-2 text-sm text-red-600">
            This link has expired or was already used.{" "}
            <a href="/forgot-password" className="underline">Send a new one</a>.
          </p>
        )}
      </main>
    </div>
  );
}
