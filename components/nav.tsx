"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Link2, Clapperboard, Popcorn, History, User } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/pair", label: "Link", Icon: Link2 },
  { href: "/recommend", label: "Pick", Icon: Clapperboard },
  { href: "/watch", label: "Watch", Icon: Popcorn },
  { href: "/history", label: "History", Icon: History },
  { href: "/profile", label: "You", Icon: User },
];

export default function Nav() {
  const pathname = usePathname();
  if (pathname === "/login") return null;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--neon-purple)]/50 bg-background/90 backdrop-blur-md">
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-2">
        {items.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 transition",
                  active
                    ? "neon-pink"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-5" strokeWidth={active ? 2.5 : 2} />
                <span className="font-display text-[8px] uppercase tracking-wider">
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
