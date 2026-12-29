"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/superbase/client";
import { ui, Screen, Title } from "@/components/arcade";

export default function ProfilePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .single();
      if (data) setName(data.display_name || "");
    }
    load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus("Saving...");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: name })
      .eq("id", user.id);
    setStatus(error ? `Error: ${error.message}` : "Saved ✅");
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <Screen>
      <Title kicker="Player card" accent="pink">
        Your profile
      </Title>

      <form onSubmit={save} className={`${ui.panel} flex flex-col gap-4`}>
        <div className="flex flex-col gap-1.5">
          <label className={ui.label}>Display name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="How friends see you"
            className={`${ui.field} font-retro text-xl`}
          />
        </div>
        <button type="submit" className={ui.btnPink}>
          Save
        </button>
        {status && (
          <p className="text-center font-retro text-xl neon-green">{status}</p>
        )}
      </form>

      <button onClick={signOut} className={`${ui.btnGhost} mt-6 w-full`}>
        Sign out
      </button>
    </Screen>
  );
}
