"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useMemo } from "react";
import { Mail, Lock } from "lucide-react";
import { safeReturnPath } from "@/app/lib/login";

import AuthInput from "./AuthInput";
import CloseButton from "./CloseButton";

interface Props {
  onSwitch: () => void;
  onClose?: () => void;
  /** Where to go after signing in (a same-site path). */
  callbackUrl?: string | null;
}

export default function LoginForm({ onSwitch, onClose, callbackUrl }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const emailValid = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), [email]);
  const passwordValid = useMemo(() => password.length >= 8, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", { email, password, redirect: false });

    if (!result?.ok || result.error) {
      setLoading(false);
      setError(
        result?.error === "CredentialsSignin" || result?.error?.includes("Invalid")
          ? "Invalid email or password"
          : "Could not sign you in. Try again in a moment."
      );
      return;
    }
    router.push(safeReturnPath(callbackUrl));
    router.refresh();
  };

  return (
    <div className="relative w-full max-w-[440px] p-7 sm:p-9 rounded-xl border border-white/10 bg-[#16181c]">
      <CloseButton onClose={onClose || (() => router.push("/"))} />

      <div className="space-y-6">
        <h2 className="text-3xl font-logo text-center text-white pt-1">
          Sign in
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <AuthInput label="Email" icon={<Mail size={16} />} type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={loading} autoComplete="email" placeholder="your@email.com" autoFocus isValid={emailValid} />
          </div>

          <div>
            <AuthInput label="Password" icon={<Lock size={16} />} type="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={loading} minLength={8} autoComplete="current-password" placeholder="Minimum 8 characters" isValid={passwordValid} />
          </div>

          {error && (
            <p role="alert" className="text-red-400 text-sm">
              {error}
            </p>
          )}

          <div>
            <button type="submit" disabled={loading} className="btn-primary w-full h-12">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-label="Signing in" /> : "Sign in"}
            </button>
          </div>
        </form>

        <p className="text-white/40 text-sm text-center">
          Don&apos;t have an account?{" "}
          <button onClick={onSwitch} type="button" className="text-white font-semibold underline underline-offset-4 hover:text-accent">
            Create one
          </button>
        </p>
      </div>
    </div>
  );
}
