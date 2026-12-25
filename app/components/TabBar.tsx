"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { api } from "../ui";
import { openCapture, useApp } from "./AppConfig";
import Modal from "./Modal";
import { isActive } from "./nav";

/** Phone navigation: Home, Experiences, + (Quick capture), Workshop, More. */
export default function TabBar() {
  const path = usePathname();
  const { features } = useApp();
  const [more, setMore] = useState(false);
  const tab = (href: string, label: string, icon: string) => (
    <Link key={href} href={href} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${isActive(path, href) ? "text-accent" : "text-faint"}`}>
      <span className="text-lg leading-none">{icon}</span>
      {label}
    </Link>
  );
  const moreLinks = [
    features.path && { href: "/path", label: "Path" },
    features.programs && { href: "/programs", label: "Programs" },
    features.schools && { href: "/schools", label: "Schools" },
    features.timeline && { href: "/timeline", label: "Timeline" },
    features.experiences && { href: "/experiences/amcas", label: "AMCAS sheet" },
    { href: "/settings", label: "Settings" },
  ].filter((l): l is { href: string; label: string } => !!l);

  return (
    <>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-50 flex items-stretch border-t border-line bg-canvas/95 backdrop-blur md:hidden">
        {tab("/", "Home", "⌂")}
        {features.experiences ? tab("/experiences", "Hours", "◷") : <span className="flex-1" />}
        <button onClick={() => openCapture("hours")} className="flex flex-1 items-center justify-center" aria-label="Quick capture">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-xl text-prose shadow-lg">+</span>
        </button>
        {features.workshop ? tab("/workshop", "Workshop", "✎") : <span className="flex-1" />}
        <button onClick={() => setMore(true)} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${moreLinks.some((l) => isActive(path, l.href)) ? "text-accent" : "text-faint"}`}>
          <span className="text-lg leading-none">⋯</span>
          More
        </button>
      </nav>
      <Modal open={more} onClose={() => setMore(false)} title="More">
        <div className="flex flex-col">
          {moreLinks.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setMore(false)} className="border-b border-line py-3 text-base text-prose last:border-0">
              {l.label}
            </Link>
          ))}
          <button
            onClick={async () => {
              await api("auth", "DELETE");
              window.location.href = "/login";
            }}
            className="py-3 text-left text-base text-faint"
          >
            Sign out
          </button>
        </div>
      </Modal>
    </>
  );
}
