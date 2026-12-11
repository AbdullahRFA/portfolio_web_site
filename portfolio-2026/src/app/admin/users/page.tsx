"use client";

import { useState } from "react";
import { createAdminAccount } from "../../../actions/adminCrud";

type CreatedAccount = { email: string; temporaryPassword: string };

export default function AdminUsersPage() {
  const [email, setEmail] = useState("");
  const [createdAccount, setCreatedAccount] = useState<CreatedAccount | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setCreatedAccount(null);
    setCopied(false);
    setIsSubmitting(true);
    try {
      const result = await createAdminAccount(email);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setCreatedAccount(result.account);
      setEmail("");
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create the account.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function copyCredentials() {
    if (!createdAccount) return;
    await navigator.clipboard.writeText(
      `Username: ${createdAccount.email}\nTemporary password: ${createdAccount.temporaryPassword}`,
    );
    setCopied(true);
  }

  return (
    <div className="max-w-3xl space-y-8">
      <header>
        <h1 className="text-3xl font-black text-zinc-50">Admin accounts</h1>
        <p className="mt-2 text-sm text-zinc-400">Create invite-only accounts. Each new admin must change their temporary password on first sign-in.</p>
      </header>

      <form onSubmit={handleCreate} className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div>
          <label htmlFor="account-email" className="text-xs font-bold uppercase tracking-widest text-zinc-500">Account email (login username)</label>
          <input
            id="account-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@example.com"
            className="mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-100 outline-none focus:border-cyan-500"
          />
        </div>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={isSubmitting} className="rounded-xl bg-cyan-500 px-5 py-3 font-bold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:cursor-wait disabled:opacity-60">
          {isSubmitting ? "Creating account…" : "Create admin account"}
        </button>
      </form>

      {createdAccount && (
        <section aria-live="polite" className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6">
          <h2 className="text-lg font-bold text-emerald-300">Account created</h2>
          <p className="text-sm text-zinc-300">Share these credentials with the user now. The temporary password will not be shown again.</p>
          <dl className="space-y-3 rounded-xl bg-zinc-950 p-4 font-mono text-sm">
            <div><dt className="text-xs text-zinc-500">Username</dt><dd className="break-all text-zinc-100">{createdAccount.email}</dd></div>
            <div><dt className="text-xs text-zinc-500">Temporary password</dt><dd className="break-all text-zinc-100">{createdAccount.temporaryPassword}</dd></div>
          </dl>
          <button type="button" onClick={copyCredentials} className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-bold text-zinc-200 hover:bg-zinc-800">
            {copied ? "Copied" : "Copy credentials"}
          </button>
        </section>
      )}
    </div>
  );
}
