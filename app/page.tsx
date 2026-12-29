import Link from "next/link";
import { Link2, Clapperboard, Popcorn, History } from "lucide-react";
import { createClient } from "../lib/superbase/server";
import { ui, Screen } from "@/components/arcade";

const tiles = [
  { href: "/pair", label: "Link up", sub: "Share your code", Icon: Link2, accent: "green" as const },
  { href: "/recommend", label: "Pick movies", sub: "2 per friend / month", Icon: Clapperboard, accent: "pink" as const },
  { href: "/watch", label: "Watch & rate", sub: "Picked for you", Icon: Popcorn, accent: "green" as const },
  { href: "/history", label: "History", sub: "Past months", Icon: History, accent: "purple" as const },
];

const glowClass = {
  pink: "neon-pink",
  green: "neon-green",
  purple: "neon-purple",
};

export default async function Home() {
  const supabase = await createClient();
  const { error } = await supabase
    .from("recommendations")
    .select("*", { count: "exact", head: true });

  return (
    <Screen>
      <header className="mb-8 mt-6 text-center">
        <p className="font-display text-[10px] uppercase tracking-[0.4em] text-muted-foreground">
          Now playing
        </p>
        <h1 className="mt-3 font-display text-3xl neon-pink">PopcornPact</h1>
        <p className="mt-3 font-retro text-2xl leading-none neon-green">
          🍿 trade movie picks with your crew
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map(({ href, label, sub, Icon, accent }) => (
          <Link key={href} href={href} className={`${ui.panel} flex flex-col gap-2`}>
            <Icon className={`size-7 ${glowClass[accent]}`} />
            <span className="font-display text-xs uppercase tracking-wider">{label}</span>
            <span className="font-retro text-lg leading-none text-muted-foreground">{sub}</span>
          </Link>
        ))}
      </div>

      <p className="mt-8 text-center font-retro text-base text-muted-foreground/70">
        {error ? `⚠ db offline: ${error.message}` : "● connected"}
      </p>
    </Screen>
  );
}
