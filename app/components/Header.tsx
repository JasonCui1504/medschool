"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { api } from "../ui";
import { openCapture, useApp } from "./AppConfig";
import { isActive, navLinks } from "./nav";

export default function Header({ timeZone }: { timeZone: string }) {
  const path = usePathname();
  const { features } = useApp();
  const links = navLinks(features);

  // "Today" follows the browser's time zone, so keep the saved one in step.
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== timeZone) api("settings", "PATCH", { time_zone: tz }).catch(() => {});
  }, [timeZone]);

  async function signOut() {
    await api("auth", "DELETE");
    window.location.href = "/login";
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-canvas/90 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[100rem] items-center gap-6 px-4 sm:h-16 sm:px-6">
        <Link href="/" className="whitespace-nowrap text-sm font-medium uppercase tracking-widest text-prose transition-colors hover:text-accent">
          Premed<span className="text-faint"> · HQ</span>
        </Link>
        <nav className="hidden items-center gap-5 md:flex">
          {links.map((l) => {
            const active = isActive(path, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`group relative whitespace-nowrap text-sm tracking-wide transition-colors ${active ? "text-accent" : "text-subtle hover:text-prose"}`}
              >
                {l.label}
                <span className={`absolute -bottom-1 left-0 h-px bg-accent transition-all duration-300 ${active ? "w-full" : "w-0 group-hover:w-full"}`} />
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <button
            onClick={() => openCapture("hours")}
            className="flex items-center gap-1.5 rounded-full border border-accent/70 bg-accent-dim/60 px-3 py-1.5 text-sm text-prose transition-colors hover:bg-accent"
            title="Quick capture: log hours, jot a note, add a deadline or jump anywhere (⌘K / Ctrl+K)"
          >
            + Log<span className="hidden font-mono text-xs text-subtle lg:inline">⌘K</span>
          </button>
          <Link href="/settings" className={`hidden text-lg leading-none md:inline ${path.startsWith("/settings") ? "text-accent" : "text-faint hover:text-prose"}`} title="Settings">
            ⚙
          </Link>
          <button onClick={signOut} className="hidden whitespace-nowrap text-sm text-faint hover:text-prose md:inline">
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
