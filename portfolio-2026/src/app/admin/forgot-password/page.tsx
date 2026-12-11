"use client";

import Link from "next/link";
import { useState } from "react";
import { requestAdminPasswordReset } from "../../../actions/adminCrud";

export default function ForgotAdminPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setIsSubmitting(true);
    try {
      const result = await requestAdminPasswordReset(email);
      if (!result.success) {
        setError(result.error || "Unable to request a password reset.");
      } else {
        setMessage("If an admin account uses that email, a password reset link will arrive shortly.");
      }
    } catch {
      setError("Password recovery is temporarily unavailable. Try again later.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-zinc-950 p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
        <div>
          <h1 className="text-2xl font-black text-zinc-50">Reset your password</h1>
          <p className="mt-2 text-sm text-zinc-400">Enter the email for your existing admin account. We’ll send a secure reset link if the account exists.</p>
        </div>
        <div>
          <label htmlFor="recovery-email" className="block text-xs font-bold text-zinc-400">Account email</label>
          <input
            id="recovery-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none focus:border-cyan-500"
          />
        </div>
        {message && <p role="status" className="text-sm text-emerald-300">{message}</p>}
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={isSubmitting} className="w-full rounded-xl bg-cyan-500 py-3 font-bold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:cursor-wait disabled:opacity-60">
          {isSubmitting ? "Sending link…" : "Send reset link"}
        </button>
        <Link href="/admin/login" className="block text-center text-sm font-semibold text-cyan-300 hover:text-cyan-200">
          Back to sign in
        </Link>
      </form>
    </main>
  );
}
