import type { Features } from "@/lib/features";

export type NavLink = { href: string; label: string };

/** The tabs, with switched-off features left out. */
export function navLinks(f: Features): NavLink[] {
  const links: (NavLink | false)[] = [
    { href: "/", label: "Dashboard" },
    f.path && { href: "/path", label: "Path" },
    f.experiences && { href: "/experiences", label: "Experiences" },
    f.workshop && { href: "/workshop", label: "Workshop" },
    f.programs && { href: "/programs", label: "Programs" },
    f.schools && { href: "/schools", label: "Schools" },
    f.timeline && { href: "/timeline", label: "Timeline" },
  ];
  return links.filter((l): l is NavLink => !!l);
}

export function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}
