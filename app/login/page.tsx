"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/superbase/client";
import { ui } from "@/components/arcade";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const supabase = createClient();

    const { data, error } =
      mode === "signup"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });

    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (!data.session) {
      setError(
        "Account created, but email confirmation is still on. Turn it off in Supabase → Authentication → Providers → Email, or confirm via the email link.",
      );
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6">
      <div className="mb-8 text-center">
        <p className="font-display text-[10px] uppercase tracking-[0.4em] text-muted-foreground">
          Insert coin
        </p>
        <h1 className="mt-3 font-display text-3xl neon-pink">PopcornPact</h1>
        <p className="mt-3 font-retro text-2xl leading-none neon-green">
          🍿 player {mode === "signup" ? "1 — new game" : "select"}
        </p>
      </div>

      <form onSubmit={handleSubmit} className={`${ui.panel} flex flex-col gap-4`}>
        <div className="flex flex-col gap-1.5">
          <label className={ui.label}>Email</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={ui.field}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={ui.label}>Password</label>
          <input
            type="password"
            placeholder="6+ characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className={ui.field}
          />
        </div>

        <button type="submit" disabled={busy} className={ui.btnPink}>
          {busy ? "Loading…" : mode === "signup" ? "Start game" : "Continue"}
        </button>

        {error && (
          <p className="font-retro text-lg leading-tight text-destructive">
            ⚠ {error}
          </p>
        )}
      </form>

      <p className="mt-6 text-center font-retro text-xl text-muted-foreground">
        {mode === "signup" ? "Already a player?" : "New here?"}{" "}
        <button
          onClick={() => {
            setMode(mode === "signup" ? "signin" : "signup");
            setError("");
          }}
          className="neon-green underline-offset-4 hover:underline"
        >
          {mode === "signup" ? "Sign in" : "Create a player"}
        </button>
      </p>
    </main>
  );
}
