"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { changeAdminPassword } from "../../../actions/adminCrud";

export default function ChangeAdminPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await changeAdminPassword(password);
      if (!result.success) {
        setError(result.error || "Unable to update your password.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to update your password. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-zinc-950 p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
        <div>
          <h1 className="text-2xl font-black text-zinc-50">Set a new password</h1>
          <p className="mt-2 text-sm text-zinc-400">Choose a new password for your admin account.</p>
        </div>
        <label className="block text-xs font-bold text-zinc-400" htmlFor="new-password">New password</label>
        <input
          id="new-password"
          type="password"
          minLength={12}
          required
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none focus:border-cyan-500"
        />
        <label className="block text-xs font-bold text-zinc-400" htmlFor="confirm-password">Confirm new password</label>
        <input
          id="confirm-password"
          type="password"
          minLength={12}
          required
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none focus:border-cyan-500"
        />
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={isSubmitting} className="w-full rounded-xl bg-cyan-500 py-3 font-bold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:cursor-wait disabled:opacity-60">
          {isSubmitting ? "Updating password…" : "Save new password"}
        </button>
      </form>
    </main>
  );
}
