"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/superbase/client";
import { ui, Screen, Title } from "@/components/arcade";

function makeCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

type Friend = { pairingId: string; userId: string; name: string };

export default function PairPage() {
  const supabase = createClient();
  const [me, setMe] = useState<string | null>(null);
  const [myCode, setMyCode] = useState<string | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [status, setStatus] = useState("");

  async function load() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    setMe(user.id);

    const { data: invite } = await supabase
      .from("invites")
      .select("code")
      .eq("user_id", user.id)
      .maybeSingle();
    if (invite) setMyCode(invite.code);

    await loadFriends(user.id);
  }

  async function loadFriends(uid: string) {
    const { data: pairings } = await supabase
      .from("pairings")
      .select("id, user_a, user_b")
      .or(`user_a.eq.${uid},user_b.eq.${uid}`);

    const list = (pairings || []).map((p) => ({
      pairingId: p.id as string,
      userId: (p.user_a === uid ? p.user_b : p.user_a) as string,
    }));

    const ids = list.map((f) => f.userId);
    const names: Record<string, string> = {};
    if (ids.length) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, display_name")
        .in("id", ids);
      (profiles || []).forEach((p) => {
        names[p.id] = p.display_name || "A friend";
      });
    }

    setFriends(list.map((f) => ({ ...f, name: names[f.userId] || "A friend" })));
  }

  useEffect(() => {
    load();
  }, []);

  async function createCode() {
    if (!me) return;
    const code = makeCode();
    const { data, error } = await supabase
      .from("invites")
      .upsert({ user_id: me, code }, { onConflict: "user_id" })
      .select("code")
      .single();
    if (error) setStatus(`Error: ${error.message}`);
    else setMyCode(data.code);
  }

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    setStatus("Linking...");

    const { data: invite, error: findErr } = await supabase
      .from("invites")
      .select("user_id")
      .eq("code", joinCode.trim().toUpperCase())
      .maybeSingle();

    if (findErr || !invite) {
      setStatus("Code not found. Check it and try again.");
      return;
    }
    if (invite.user_id === me) {
      setStatus("That's your own code! Share it with a friend.");
      return;
    }
    if (friends.some((f) => f.userId === invite.user_id)) {
      setStatus("You're already linked with them. 🍿");
      return;
    }

    const { error: insErr } = await supabase
      .from("pairings")
      .insert({ user_a: invite.user_id, user_b: me });

    if (insErr) {
      setStatus(`Error: ${insErr.message}`);
      return;
    }
    setStatus("Linked! 🎉");
    setJoinCode("");
    await loadFriends(me);
  }

  return (
    <Screen>
      <Title kicker="2 Player Mode" accent="green">
        Link up
      </Title>
      <p className="-mt-3 mb-6 font-retro text-xl text-muted-foreground">
        One code, reusable. Hand it to as many friends as you like — each join is
        its own private movie pact.
      </p>

      {/* Your code */}
      <section className={`${ui.panel} text-center`}>
        <p className={ui.label}>Your code</p>
        {myCode ? (
          <>
            <p className="mt-3 font-display text-3xl tracking-[0.2em] neon-pink">
              {myCode}
            </p>
            <p className="mt-3 font-retro text-lg text-muted-foreground">
              Share this with anyone you want to swap movies with.
            </p>
          </>
        ) : (
          <button onClick={createCode} className={`${ui.btnPink} mt-4`}>
            Generate my code
          </button>
        )}
      </section>

      {/* Join */}
      <section className={`${ui.panel} mt-5`}>
        <p className={ui.label}>Join a code</p>
        <form onSubmit={join} className="mt-3 flex flex-col gap-3">
          <input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="ABC123"
            className={`${ui.field} text-center font-display tracking-[0.2em] uppercase`}
          />
          <button type="submit" className={ui.btnGreen}>
            Link up
          </button>
        </form>
        {status && (
          <p className="mt-3 font-retro text-lg neon-green">{status}</p>
        )}
      </section>

      {/* Pacts list */}
      <section className="mt-8">
        <p className={`${ui.label} mb-3`}>
          Your pacts — {friends.length}
        </p>
        {friends.length === 0 ? (
          <p className="font-retro text-xl text-muted-foreground">
            No one yet. Share your code or join someone above.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {friends.map((f) => (
              <li
                key={f.pairingId}
                className="flex items-center gap-3 rounded-md border border-[var(--neon-purple)]/40 bg-card/60 px-4 py-3"
              >
                <span className="text-xl">🍿</span>
                <span className="font-retro text-2xl leading-none">
                  {f.name}
                </span>
              </li>
            ))}
          </ul>
        )}
        {friends.length > 0 && (
          <a
            href="/recommend"
            className="mt-5 inline-block font-display text-xs uppercase tracking-wider neon-green underline-offset-4 hover:underline"
          >
            Recommend movies →
          </a>
        )}
      </section>
    </Screen>
  );
}
