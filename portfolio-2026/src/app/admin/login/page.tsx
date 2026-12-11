"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { loginAdmin } from "../../../actions/adminCrud";

function AdminLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const result = await loginAdmin(email, password);
      if (!result.success) {
        setError(result.error || "Unable to sign in.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-6">
      <form onSubmit={handleLogin} className="w-full max-w-md p-8 rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        <h1 className="text-2xl font-black text-zinc-50 mb-2 text-center">Admin Sign In</h1>
        <p className="text-sm text-zinc-400 text-center mb-6">Use the account credentials provided by your super admin.</p>
        {searchParams.get("setup") && (
          <p role="alert" className="text-amber-300 text-sm mb-4">
            Supabase login is not configured. Ask the site owner to finish the server setup.
          </p>
        )}
        {searchParams.get("reset") === "invalid" && (
          <p role="alert" className="text-amber-300 text-sm mb-4">
            That password reset link is invalid or expired. Request a new one.
          </p>
        )}
        <label htmlFor="admin-email" className="block text-xs font-bold text-zinc-400 mb-2">Username (email)</label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 focus:border-cyan-500 outline-none mb-4"
        />
        <label htmlFor="admin-password" className="block text-xs font-bold text-zinc-400 mb-2">Password</label>
        <input
          id="admin-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 focus:border-cyan-500 outline-none mb-4"
        />
        {error && <p role="alert" className="text-red-400 text-sm mb-4">{error}</p>}
        <button type="submit" disabled={isSubmitting} className="w-full py-3 rounded-xl bg-cyan-500 text-zinc-950 font-bold hover:bg-cyan-400 transition-colors disabled:cursor-wait disabled:opacity-60">
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
        <Link href="/admin/forgot-password" className="mt-4 block text-center text-sm font-semibold text-cyan-300 hover:text-cyan-200">
          Forgot password?
        </Link>
      </form>
    </div>
  );
}

export default function AdminLogin() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-950" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
