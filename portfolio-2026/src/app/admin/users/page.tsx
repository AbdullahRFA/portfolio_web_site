"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createAdminAccount,
  deleteAdminAccount,
  listAdminAccounts,
  updateAdminAccount,
} from "../../../actions/adminCrud";

type AdminRole = "admin" | "super_admin";
type AdminAccount = {
  id: string;
  email: string;
  role: AdminRole;
  createdAt: string;
  lastSignInAt: string | null;
  isEmailConfirmed: boolean;
  mustChangePassword: boolean;
};
type TemporaryCredentials = { email: string; password: string; title: string };

export default function AdminUsersPage() {
  const [email, setEmail] = useState("");
  const [credentials, setCredentials] = useState<TemporaryCredentials | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [accountsError, setAccountsError] = useState("");
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [busyAccountId, setBusyAccountId] = useState("");
  const [editingAccountId, setEditingAccountId] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<AdminRole>("admin");
  const [resetPassword, setResetPassword] = useState(false);
  const [accountActionError, setAccountActionError] = useState("");

  const loadAccounts = useCallback(async () => {
    setAccountsLoading(true);
    const result = await listAdminAccounts();
    if (result.success) {
      setAccounts(result.accounts);
      setCurrentUserId(result.currentUserId);
      setAccountsError("");
    } else {
      setAccountsError(result.error);
    }
    setAccountsLoading(false);
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setCredentials(null);
    setCopied(false);
    setIsSubmitting(true);
    try {
      const result = await createAdminAccount(email);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setCredentials({
        email: result.account.email,
        password: result.account.temporaryPassword,
        title: "Account created",
      });
      setEmail("");
      await loadAccounts();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create the account.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function beginEdit(account: AdminAccount) {
    setEditingAccountId(account.id);
    setEditEmail(account.email);
    setEditRole(account.role);
    setResetPassword(false);
    setAccountActionError("");
  }

  async function handleUpdate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingAccountId) return;
    setBusyAccountId(editingAccountId);
    setAccountActionError("");
    setCredentials(null);
    setCopied(false);
    try {
      const result = await updateAdminAccount(editingAccountId, editEmail, editRole, resetPassword);
      if (!result.success) {
        setAccountActionError(result.error);
        return;
      }
      if (result.account.temporaryPassword) {
        setCredentials({
          email: result.account.email,
          password: result.account.temporaryPassword,
          title: "Temporary password issued",
        });
      }
      setEditingAccountId("");
      await loadAccounts();
    } catch {
      setAccountActionError("Could not update this account. Please try again.");
    } finally {
      setBusyAccountId("");
    }
  }

  async function handleDelete(account: AdminAccount) {
    if (!window.confirm(`Permanently delete the admin account for ${account.email}? This cannot be undone.`)) return;
    setBusyAccountId(account.id);
    setAccountActionError("");
    setCredentials(null);
    try {
      const result = await deleteAdminAccount(account.id);
      if (!result.success) {
        setAccountActionError(result.error);
        return;
      }
      await loadAccounts();
    } catch {
      setAccountActionError("Could not delete this account. Please try again.");
    } finally {
      setBusyAccountId("");
    }
  }

  async function copyCredentials() {
    if (!credentials) return;
    try {
      await navigator.clipboard.writeText(
        `Username: ${credentials.email}\nTemporary password: ${credentials.password}`,
      );
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="max-w-5xl space-y-8">
      <header>
        <h1 className="text-3xl font-black text-zinc-50">Admin accounts</h1>
        <p className="mt-2 text-sm text-zinc-400">Create accounts, edit login details and roles, reset passwords, or remove admin access.</p>
      </header>

      <section className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div>
          <h2 className="text-lg font-bold text-zinc-100">Create an account</h2>
          <p className="mt-1 text-sm text-zinc-500">The user must replace the generated temporary password at first sign-in.</p>
        </div>
        <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="account-email">Account email (login username)</label>
          <input
            id="account-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@example.com"
            className="min-w-0 flex-1 rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-100 outline-none focus:border-cyan-500"
          />
          <button type="submit" disabled={isSubmitting} className="rounded-xl bg-cyan-500 px-5 py-3 font-bold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:cursor-wait disabled:opacity-60">
            {isSubmitting ? "Creating…" : "Create admin"}
          </button>
        </form>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </section>

      {credentials && (
        <section aria-live="polite" className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6">
          <h2 className="text-lg font-bold text-emerald-300">{credentials.title}</h2>
          <p className="text-sm text-zinc-300">Share these credentials privately now. The temporary password will not be shown again.</p>
          <dl className="grid gap-3 rounded-xl bg-zinc-950 p-4 font-mono text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-zinc-500">Username</dt><dd className="break-all text-zinc-100">{credentials.email}</dd></div>
            <div><dt className="text-xs text-zinc-500">Temporary password</dt><dd className="break-all text-zinc-100">{credentials.password}</dd></div>
          </dl>
          <button type="button" onClick={copyCredentials} className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-bold text-zinc-200 hover:bg-zinc-800">
            {copied ? "Copied" : "Copy credentials"}
          </button>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-zinc-100">Existing admin accounts</h2>
            <p className="mt-1 text-sm text-zinc-500">{accounts.length} account{accounts.length === 1 ? "" : "s"}</p>
          </div>
          <button type="button" onClick={() => void loadAccounts()} disabled={accountsLoading} className="rounded-lg border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 disabled:opacity-50">
            {accountsLoading ? "Refreshing…" : "Refresh list"}
          </button>
        </div>

        {accountsError && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">{accountsError}</p>}
        {accountActionError && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">{accountActionError}</p>}
        {accountsLoading && accounts.length === 0 && <p className="text-sm text-zinc-500">Loading accounts…</p>}
        {!accountsLoading && !accountsError && accounts.length === 0 && <p className="text-sm text-zinc-500">No admin accounts found.</p>}

        <div className="grid gap-4">
          {accounts.map((account) => {
            const isEditing = editingAccountId === account.id;
            const isCurrentUser = account.id === currentUserId;
            const isBusy = busyAccountId === account.id;
            return (
              <article key={account.id} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 space-y-2">
                    <p className="break-all font-semibold text-zinc-100">{account.email}</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className={`rounded-full px-2.5 py-1 font-bold ${account.role === "super_admin" ? "bg-fuchsia-500/10 text-fuchsia-300" : "bg-cyan-500/10 text-cyan-300"}`}>
                        {account.role === "super_admin" ? "Super admin" : "Admin"}
                      </span>
                      {isCurrentUser && <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-zinc-300">Current account</span>}
                      <span className={`rounded-full px-2.5 py-1 ${account.isEmailConfirmed ? "bg-emerald-500/10 text-emerald-300" : "bg-amber-500/10 text-amber-300"}`}>
                        {account.isEmailConfirmed ? "Email confirmed" : "Email unconfirmed"}
                      </span>
                      {account.mustChangePassword && <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-amber-300">Password change required</span>}
                    </div>
                    <p className="text-xs text-zinc-500">
                      Created {new Date(account.createdAt).toLocaleDateString()} · Last sign-in {account.lastSignInAt ? new Date(account.lastSignInAt).toLocaleDateString() : "never"}
                    </p>
                  </div>
                  {!isCurrentUser && !isEditing && (
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={() => beginEdit(account)} className="rounded-lg border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800">
                        Edit
                      </button>
                      <button type="button" onClick={() => void handleDelete(account)} disabled={isBusy} className="rounded-lg border border-red-500/30 px-3 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50">
                        {isBusy ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  )}
                </div>

                {isEditing && (
                  <form onSubmit={handleUpdate} className="space-y-4 border-t border-zinc-800 pt-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`email-${account.id}`} className="text-xs font-bold text-zinc-400">Login email</label>
                        <input id={`email-${account.id}`} type="email" required value={editEmail} onChange={(event) => setEditEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-100 outline-none focus:border-cyan-500" />
                      </div>
                      <div>
                        <label htmlFor={`role-${account.id}`} className="text-xs font-bold text-zinc-400">Account role</label>
                        <select id={`role-${account.id}`} value={editRole} onChange={(event) => setEditRole(event.target.value as AdminRole)} className="mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-100 outline-none focus:border-cyan-500">
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super admin</option>
                        </select>
                      </div>
                    </div>
                    <label className="flex items-start gap-3 text-sm text-zinc-300">
                      <input type="checkbox" checked={resetPassword} onChange={(event) => setResetPassword(event.target.checked)} className="mt-1 accent-cyan-500" />
                      <span>Issue a new temporary password and require a password change at next sign-in.</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button type="submit" disabled={isBusy} className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50">
                        {isBusy ? "Saving…" : "Save account"}
                      </button>
                      <button type="button" onClick={() => setEditingAccountId("")} className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
