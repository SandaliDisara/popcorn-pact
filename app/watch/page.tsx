"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/superbase/client";
import { ui, Screen, Title } from "@/components/arcade";

const IMG = "https://image.tmdb.org/t/p/w200";
const currentMonth = new Date().toISOString().slice(0, 7);

type Rec = {
  id: string;
  pairing_id: string;
  recommender_id: string;
  movie_title: string;
  release_year: string | null;
  poster_path: string | null;
  note: string | null;
};

type Group = {
  pairingId: string;
  friendId: string;
  friendName: string;
  recs: Rec[];
  iHaveRated: boolean;
  friendRated: boolean;
};

export default function WatchPage() {
  const supabase = createClient();
  const [me, setMe] = useState<string | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [myRatings, setMyRatings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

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

    if (!pairings || pairings.length === 0) {
      setGroups([]);
      setLoading(false);
      return;
    }

    const friendOf: Record<string, string> = {};
    pairings.forEach((p) => {
      friendOf[p.id] = p.user_a === user.id ? p.user_b : p.user_a;
    });

    const names: Record<string, string> = {};
    const friendIds = Object.values(friendOf);
    if (friendIds.length) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, display_name")
        .in("id", friendIds);
      (profiles || []).forEach((p) => {
        names[p.id] = p.display_name || "A friend";
      });
    }

    const { data: recsForMe } = await supabase
      .from("recommendations")
      .select("*")
      .eq("recipient_id", user.id)
      .eq("month", currentMonth);

    const { data: recsFromMe } = await supabase
      .from("recommendations")
      .select("id, pairing_id")
      .eq("recommender_id", user.id)
      .eq("month", currentMonth);

    const forMeIds = (recsForMe || []).map((r) => r.id);
    const fromMeIds = (recsFromMe || []).map((r) => r.id);
    const allIds = [...forMeIds, ...fromMeIds];
    let ratings: any[] = [];
    if (allIds.length) {
      const { data: rt } = await supabase
        .from("ratings")
        .select("*")
        .in("recommendation_id", allIds);
      ratings = rt || [];
    }

    const mineMap: Record<string, any> = {};
    ratings
      .filter((rt) => rt.rater_id === user.id)
      .forEach((rt) => {
        mineMap[rt.recommendation_id] = rt;
      });
    setMyRatings(mineMap);

    const fromMeByPairing: Record<string, string[]> = {};
    (recsFromMe || []).forEach((r) => {
      (fromMeByPairing[r.pairing_id] ||= []).push(r.id);
    });

    const byPairing: Record<string, Rec[]> = {};
    (recsForMe || []).forEach((r) => {
      (byPairing[r.pairing_id] ||= []).push(r as Rec);
    });

    const built: Group[] = Object.entries(byPairing).map(([pairingId, recs]) => {
      const friendId = friendOf[pairingId];
      const iHaveRated = recs.some((r) => mineMap[r.id]);
      const myRecIds = fromMeByPairing[pairingId] || [];
      const friendRated = ratings.some(
        (rt) => rt.rater_id === friendId && myRecIds.includes(rt.recommendation_id),
      );
      return {
        pairingId,
        friendId,
        friendName: names[friendId] || "A friend",
        recs,
        iHaveRated,
        friendRated,
      };
    });

    setGroups(built);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function rate(recId: string, stars: number) {
    if (!me) return;
    setStatus("Saving rating...");
    const { error } = await supabase
      .from("ratings")
      .upsert(
        { recommendation_id: recId, rater_id: me, stars },
        { onConflict: "recommendation_id,rater_id" },
      );
    if (error) setStatus(`Error: ${error.message}`);
    else {
      setStatus("Rated ✅");
      load();
    }
  }

  if (loading) {
    return (
      <Screen>
        <p className="font-retro text-2xl neon-green">Loading…</p>
      </Screen>
    );
  }

  return (
    <Screen>
      <Title kicker={`Month ${currentMonth}`} accent="green">
        Movies for you
      </Title>

      {groups.length === 0 && (
        <p className="font-retro text-xl text-muted-foreground">
          No movies yet. Either no one has picked for you this month, or you
          haven&apos;t{" "}
          <a href="/pair" className="neon-green underline-offset-4 hover:underline">
            linked up
          </a>{" "}
          yet.
        </p>
      )}

      <div className="flex flex-col gap-7">
        {groups.map((g) => {
          const revealed = g.iHaveRated && g.friendRated;
          return (
            <section key={g.pairingId}>
              <h2 className="mb-3 font-display text-sm uppercase tracking-wider neon-pink">
                From {g.friendName}
              </h2>

              <div className="flex flex-col gap-3">
                {g.recs.map((r) => {
                  const mine = myRatings[r.id];
                  return (
                    <div key={r.id} className={`${ui.panel} flex gap-3`}>
                      {r.poster_path ? (
                        <img src={`${IMG}${r.poster_path}`} alt="" className="h-28 w-20 shrink-0 rounded object-cover" />
                      ) : (
                        <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded bg-secondary text-2xl">🎬</div>
                      )}
                      <div className="flex-1">
                        <strong className="font-retro text-2xl leading-tight">
                          {r.movie_title}{" "}
                          {r.release_year && <span className="text-muted-foreground">({r.release_year})</span>}
                        </strong>
                        {r.note && (
                          <p className="mt-1 font-retro text-lg italic text-muted-foreground">
                            &quot;{r.note}&quot;
                          </p>
                        )}
                        <div className="mt-2 flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => {
                            const on = mine && s <= mine.stars;
                            return (
                              <button
                                key={s}
                                onClick={() => rate(r.id, s)}
                                className={`text-2xl leading-none transition ${on ? "neon-green" : "text-muted-foreground/40 hover:text-muted-foreground"}`}
                                aria-label={`Rate ${s}`}
                              >
                                ★
                              </button>
                            );
                          })}
                        </div>
                        {mine && (
                          <small className="font-retro text-base text-muted-foreground">
                            You rated this {mine.stars}★
                          </small>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reveal status */}
              <div className="mt-3 rounded-md border border-[var(--neon-purple)]/40 bg-secondary/30 px-4 py-3 text-center font-retro text-xl">
                {revealed ? (
                  <p className="neon-green">
                    🎉 You &amp; {g.friendName} both rated! See it in your{" "}
                    <a href="/history" className="underline-offset-4 hover:underline">
                      history
                    </a>
                    .
                  </p>
                ) : g.iHaveRated ? (
                  <p className="text-muted-foreground">
                    ⏳ You&apos;ve rated — waiting on {g.friendName}.
                  </p>
                ) : (
                  <p className="text-muted-foreground">
                    Rate at least one movie to start the reveal.
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {status && (
        <p className="mt-4 text-center font-retro text-xl neon-pink">{status}</p>
      )}
    </Screen>
  );
}
