"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/superbase/client";
import { ui, Screen, Title } from "@/components/arcade";

const IMG = "https://image.tmdb.org/t/p/w200";
const currentMonth = new Date().toISOString().slice(0, 7); // '2026-12'

type Movie = {
  tmdb_id: number;
  title: string;
  year: string;
  poster_path: string | null;
};

type Pact = { pairingId: string; friendId: string; friendName: string };

export default function RecommendPage() {
  const supabase = createClient();
  const [me, setMe] = useState<string | null>(null);
  const [pacts, setPacts] = useState<Pact[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Movie[]>([]);
  const [picks, setPicks] = useState<{ movie: Movie; note: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  const active = pacts.find((p) => p.pairingId === activeId);

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setMe(user.id);

      const { data: pairings } = await supabase
        .from("pairings")
        .select("id, user_a, user_b")
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`);

      const list = (pairings || []).map((p) => ({
        pairingId: p.id as string,
        friendId: (p.user_a === user.id ? p.user_b : p.user_a) as string,
      }));

      const names: Record<string, string> = {};
      const ids = list.map((l) => l.friendId);
      if (ids.length) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, display_name")
          .in("id", ids);
        (profiles || []).forEach((p) => {
          names[p.id] = p.display_name || "A friend";
        });
      }

      const built = list.map((l) => ({
        ...l,
        friendName: names[l.friendId] || "A friend",
      }));
      setPacts(built);
      if (built.length) setActiveId(built[0].pairingId);
      setLoading(false);
    }
    load();
  }, []);

  useEffect(() => {
    async function loadPicks() {
      if (!me || !activeId) return;
      setPicks([]);
      const { data: existing } = await supabase
        .from("recommendations")
        .select("*")
        .eq("pairing_id", activeId)
        .eq("recommender_id", me)
        .eq("month", currentMonth);
      if (existing) {
        setPicks(
          existing.map((r) => ({
            movie: {
              tmdb_id: r.tmdb_id,
              title: r.movie_title,
              year: r.release_year,
              poster_path: r.poster_path,
            },
            note: r.note || "",
          })),
        );
      }
    }
    loadPicks();
  }, [me, activeId]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    setResults(data.results || []);
  }

  function addPick(movie: Movie) {
    if (picks.length >= 2) {
      setStatus("You can only pick 2 movies per month!");
      return;
    }
    if (picks.some((p) => p.movie.tmdb_id === movie.tmdb_id)) return;
    setPicks([...picks, { movie, note: "" }]);
    setResults([]);
    setQuery("");
  }

  function updateNote(i: number, note: string) {
    const copy = [...picks];
    copy[i].note = note;
    setPicks(copy);
  }

  function removePick(i: number) {
    setPicks(picks.filter((_, idx) => idx !== i));
  }

  async function savePicks() {
    if (!me || !active) return;
    setStatus("Saving...");

    await supabase
      .from("recommendations")
      .delete()
      .eq("pairing_id", active.pairingId)
      .eq("recommender_id", me)
      .eq("month", currentMonth);

    const rows = picks.map((p) => ({
      pairing_id: active.pairingId,
      recommender_id: me,
      recipient_id: active.friendId,
      month: currentMonth,
      tmdb_id: p.movie.tmdb_id,
      movie_title: p.movie.title,
      poster_path: p.movie.poster_path,
      release_year: p.movie.year,
      note: p.note,
    }));

    if (rows.length === 0) {
      setStatus("Cleared your picks for this month.");
      return;
    }

    const { error } = await supabase.from("recommendations").insert(rows);
    setStatus(error ? `Error: ${error.message}` : "Saved your picks ✅");
  }

  if (loading) {
    return (
      <Screen>
        <p className="font-retro text-2xl neon-green">Loading…</p>
      </Screen>
    );
  }

  if (pacts.length === 0) {
    return (
      <Screen>
        <Title accent="pink">No pacts yet</Title>
        <p className="font-retro text-xl text-muted-foreground">
          You need to{" "}
          <a href="/pair" className="neon-green underline-offset-4 hover:underline">
            link up with a friend
          </a>{" "}
          first.
        </p>
      </Screen>
    );
  }

  return (
    <Screen>
      <Title kicker={`Month ${currentMonth}`} accent="pink">
        Pick 2 movies
      </Title>

      {/* Friend selector */}
      <label className={ui.label}>Recommending to</label>
      <select
        value={activeId}
        onChange={(e) => setActiveId(e.target.value)}
        className={`${ui.field} mt-1.5 font-retro text-xl`}
      >
        {pacts.map((p) => (
          <option key={p.pairingId} value={p.pairingId} className="bg-card">
            {p.friendName}
          </option>
        ))}
      </select>

      {/* Search */}
      <form onSubmit={search} className="mt-5 flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a movie..."
          className={`${ui.field} flex-1`}
        />
        <button
          type="submit"
          className="shrink-0 rounded-md border border-[var(--neon-pink)] bg-primary px-4 font-display text-xs uppercase text-primary-foreground glow-pink"
        >
          Go
        </button>
      </form>

      {/* Results */}
      {results.length > 0 && (
        <ul className="mt-3 overflow-hidden rounded-md border border-[var(--neon-purple)]/40 bg-card/60">
          {results.map((m) => (
            <li
              key={m.tmdb_id}
              onClick={() => addPick(m)}
              className="flex cursor-pointer items-center gap-3 border-b border-[var(--neon-purple)]/20 px-3 py-2 last:border-0 hover:bg-secondary/40"
            >
              {m.poster_path ? (
                <img src={`${IMG}${m.poster_path}`} alt="" className="h-14 w-10 rounded object-cover" />
              ) : (
                <div className="flex h-14 w-10 items-center justify-center rounded bg-secondary text-lg">🎬</div>
              )}
              <span className="font-retro text-xl leading-tight">
                {m.title} {m.year && <span className="text-muted-foreground">({m.year})</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Picks */}
      <h2 className="mt-8 font-display text-sm uppercase tracking-wider neon-green">
        Your picks {picks.length}/2
      </h2>
      <div className="mt-3 flex flex-col gap-3">
        {picks.map((p, i) => (
          <div key={p.movie.tmdb_id} className={`${ui.panel} flex gap-3`}>
            {p.movie.poster_path ? (
              <img src={`${IMG}${p.movie.poster_path}`} alt="" className="h-28 w-20 shrink-0 rounded object-cover" />
            ) : (
              <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded bg-secondary text-2xl">🎬</div>
            )}
            <div className="flex-1">
              <strong className="font-retro text-2xl leading-tight">
                {p.movie.title}{" "}
                {p.movie.year && <span className="text-muted-foreground">({p.movie.year})</span>}
              </strong>
              <textarea
                value={p.note}
                onChange={(e) => updateNote(i, e.target.value)}
                placeholder="Add a little note..."
                rows={2}
                className={`${ui.field} mt-2 font-retro text-lg`}
              />
              <button
                onClick={() => removePick(i)}
                className="mt-1 font-display text-[10px] uppercase tracking-wider text-destructive hover:brightness-125"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <button onClick={savePicks} className={`${ui.btnGreen} mt-6`}>
        Save my picks
      </button>

      {status && (
        <p className="mt-4 text-center font-retro text-xl neon-pink">{status}</p>
      )}
    </Screen>
  );
}
