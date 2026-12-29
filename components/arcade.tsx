import { cn } from "@/lib/utils";

/** Reusable arcade-styled class strings. Tweak here → applies everywhere. */
export const ui = {
  // a glowing neon panel/card
  panel:
    "rounded-lg border border-[var(--neon-purple)]/50 bg-card/80 p-5 glow-purple backdrop-blur-sm",
  // text inputs / textareas / selects
  field:
    "w-full rounded-md border border-input bg-background/60 px-3 py-3 text-base text-foreground placeholder:text-muted-foreground/60 outline-none transition focus:border-[var(--neon-pink)] focus:glow-pink",
  label:
    "font-display text-[10px] uppercase tracking-widest text-muted-foreground",
  // primary (pink) action
  btnPink:
    "inline-flex w-full items-center justify-center gap-2 rounded-md border border-[var(--neon-pink)] bg-primary px-4 py-3 font-display text-xs uppercase tracking-wider text-primary-foreground transition active:translate-y-px glow-pink hover:brightness-110 disabled:opacity-50 disabled:pointer-events-none",
  // green action (confirm / go)
  btnGreen:
    "inline-flex w-full items-center justify-center gap-2 rounded-md border border-[var(--neon-green)] bg-accent px-4 py-3 font-display text-xs uppercase tracking-wider text-accent-foreground transition active:translate-y-px glow-green hover:brightness-110 disabled:opacity-50 disabled:pointer-events-none",
  // outline / secondary
  btnGhost:
    "inline-flex items-center justify-center gap-2 rounded-md border border-[var(--neon-purple)]/60 bg-secondary/40 px-4 py-3 font-display text-xs uppercase tracking-wider text-foreground transition active:translate-y-px hover:bg-secondary/70",
};

/** Full-height page shell with consistent padding + room for the bottom nav. */
export function Screen({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <main
      className={cn(
        "mx-auto w-full max-w-lg px-4 pt-6 pb-28",
        className,
      )}
    >
      {children}
    </main>
  );
}

/** Pixel-font screen title with a neon kicker line. */
export function Title({
  children,
  kicker,
  accent = "pink",
}: {
  children: React.ReactNode;
  kicker?: string;
  accent?: "pink" | "green" | "purple";
}) {
  const glow =
    accent === "green" ? "neon-green" : accent === "purple" ? "neon-purple" : "neon-pink";
  return (
    <header className="mb-6">
      {kicker && (
        <p className="font-display text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          {kicker}
        </p>
      )}
      <h1 className={cn("mt-2 font-display text-xl leading-tight sm:text-2xl", glow)}>
        {children}
      </h1>
    </header>
  );
}
