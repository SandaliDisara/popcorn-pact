"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/superbase/client";
import { ui, Screen, Title } from "@/components/arcade";

const IMG = "https://image.tmdb.org/t/p/w200";

function formatMonth(m: string) {
  const [y, mo] = m.split("-");
  return new Date(Number(y), Number(mo) - 1).toLocaleString("default", {
    month: "long",
    year: "numeric",
  });
}

export default function HistoryPage() {
  const supabase = createClient();
  const [me, setMe] = useState<string | null>(null);
  const [friends, setFriends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

      if (!pairings || pairings.length === 0) {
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

      const pairingIds = pairings.map((p) => p.id);
      const { data: recs } = await supabase
        .from("recommendations")
        .select("*")
        .in("pairing_id", pairingIds)
        .order("month", { ascending: false });

      const recIds = (recs || []).map((r) => r.id);
      let ratings: any[] = [];
      if (recIds.length) {
        const { data: rt } = await supabase
          .from("ratings")
          .select("*")
          .in("recommendation_id", recIds);
        ratings = rt || [];
      }

      const byFriend: Record<string, any> = {};
      (recs || []).forEach((r) => {
        const friendId = friendOf[r.pairing_id];
        if (!byFriend[r.pairing_id]) {
          byFriend[r.pairing_id] = {
            pairingId: r.pairing_id,
            friendName: names[friendId] || "A friend",
            friendId,
            months: {} as Record<string, any>,
          };
        }
        const f = byFriend[r.pairing_id];
        if (!f.months[r.month]) f.months[r.month] = { month: r.month, recs: [] };
        const theseRatings = ratings.filter(
          (rt) => rt.recommendation_id === r.id,
        );
        f.months[r.month].recs.push({ ...r, ratings: theseRatings });
      });

      const friendList = Object.values(byFriend).map((f: any) => {
        const monthList = Object.values(f.months).map((m: any) => {
          const iRated = m.recs.some((r: any) =>
            r.ratings.some((rt: any) => rt.rater_id === user.id),
          );
          const friendRated = m.recs.some((r: any) =>
            r.ratings.some((rt: any) => rt.rater_id === f.friendId),
          );
          return { ...m, revealed: iRated && friendRated };
        });
        return { ...f, months: monthList };
      });

      setFriends(friendList);
      setLoading(false);
    }
    load();
  }, []);

  if (loading)
    return (
      <Screen>
        <p className="font-retro text-2xl neon-green">Loading…</p>
      </Screen>
    );

  if (friends.length === 0)
    return (
      <Screen>
        <Title accent="purple">No history yet</Title>
        <p className="font-retro text-xl text-muted-foreground">
          <a href="/pair" className="neon-green underline-offset-4 hover:underline">
            Link up
          </a>{" "}
          and start recommending!
        </p>
      </Screen>
    );

  return (
    <Screen>
      <Title kicker="Replay" accent="purple">
        Your history
      </Title>

      <div className="flex flex-col gap-9">
        {friends.map((f) => (
          <div key={f.pairingId}>
            <h2 className="font-display text-base uppercase tracking-wider neon-pink">
              {f.friendName}
            </h2>

            {f.months.map((m: any) => (
              <section key={m.month} className="mt-4">
                <h3 className="font-retro text-2xl leading-none text-muted-foreground">
                  {formatMonth(m.month)}
                </h3>

                {!m.revealed && (
                  <p className="mt-2 rounded-md border border-[var(--neon-purple)]/40 bg-secondary/30 px-3 py-2 font-retro text-lg neon-purple">
                    🔒 Ratings hidden until you both rate this month.
                  </p>
                )}

                <div className="mt-3 flex flex-col gap-3">
                  {m.recs.map((r: any) => {
                    const fromMe = r.recommender_id === me;
                    return (
                      <div key={r.id} className={`${ui.panel} flex gap-3`}>
                        {r.poster_path ? (
                          <img src={`${IMG}${r.poster_path}`} alt="" className="h-24 w-16 shrink-0 rounded object-cover" />
                        ) : (
                          <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded bg-secondary text-xl">🎬</div>
                        )}
                        <div className="flex-1">
                          <strong className="font-retro text-xl leading-tight">
                            {r.movie_title}{" "}
                            {r.release_year && <span className="text-muted-foreground">({r.release_year})</span>}
                          </strong>
                          <p className="font-display text-[9px] uppercase tracking-wider text-muted-foreground">
                            {fromMe
                              ? `You → ${f.friendName}`
                              : `${f.friendName} → You`}
                          </p>
                          {r.note && (
                            <p className="mt-1 font-retro text-lg italic text-muted-foreground">
                              &quot;{r.note}&quot;
                            </p>
                          )}

                          {m.revealed ? (
                            r.ratings.length ? (
                              r.ratings.map((rt: any) => (
                                <p key={rt.id} className="mt-1 font-retro text-lg neon-green">
                                  {rt.rater_id === me
                                    ? "You"
                                    : f.friendName}
                                  : {"★".repeat(rt.stars)}
                                  <span className="text-muted-foreground/40">
                                    {"★".repeat(5 - rt.stars)}
                                  </span>
                                </p>
                              ))
                            ) : (
                              <p className="mt-1 font-retro text-lg text-muted-foreground">
                                Not watched
                              </p>
                            )
                          ) : (
                            <p className="mt-1 font-retro text-lg text-muted-foreground/40">
                              ★★★★★ (hidden)
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ))}
      </div>
    </Screen>
  );
}
