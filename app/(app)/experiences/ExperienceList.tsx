"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { EXPERIENCE_STATUSES, GROUPS, label } from "@/lib/lists";
import { fmtHours, relDays } from "@/lib/time";
import type { ExperienceRow } from "@/lib/types";
import { useApp } from "../../components/AppConfig";
import { chipCls, inputCls, labelCls } from "../../ui";

export default function ExperienceList({ rows, today }: { rows: ExperienceRow[]; today: string }) {
  const { categories } = useApp();
  const [showEnded, setShowEnded] = useState(false);
  const [cat, setCat] = useState("");
  const [statuses, setStatuses] = useState<string[]>(["active", "planned", "paused"]);

  const cats = useMemo(() => Object.fromEntries(categories.map((c) => [c.key, c])), [categories]);
  const shown = rows.filter((r) => (showEnded || r.status !== "ended") && (statuses.includes(r.status) || (showEnded && r.status === "ended")) && (!cat || r.category === cat));
  const used = categories.filter((c) => rows.some((r) => r.category === c.key));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {EXPERIENCE_STATUSES.filter((s) => s.key !== "ended").map((s) => (
          <button key={s.key} className={chipCls(statuses.includes(s.key))} onClick={() => setStatuses((x) => (x.includes(s.key) ? x.filter((k) => k !== s.key) : [...x, s.key]))}>
            {s.label}
          </button>
        ))}
        <button className={chipCls(showEnded)} onClick={() => setShowEnded(!showEnded)}>
          Show ended
        </button>
        {used.length > 1 && (
          <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${inputCls} ml-auto py-1`} aria-label="Category">
            <option value="">All categories</option>
            {used.map((c) => (
              <option key={c.key} value={c.key}>
                {c.short}
              </option>
            ))}
          </select>
        )}
      </div>
      {GROUPS.map((g) => {
        const list = shown.filter((r) => (cats[r.category]?.group ?? "other") === g.key);
        if (!list.length) return null;
        const total = list.reduce((s, r) => s + r.total_hours, 0);
        return (
          <section key={g.key} className="mb-6">
            <div className="mb-2 flex items-baseline justify-between border-b border-line pb-1">
              <h2 className={labelCls}>{g.label}</h2>
              <span className="text-xs text-faint">{fmtHours(total)} h</span>
            </div>
            <ul>
              {list.map((r) => (
                <li key={r.id}>
                  <Link href={`/experiences/${r.id}`} className="flex items-center gap-3 rounded px-2 py-2.5 transition-colors hover:bg-surface">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color || cats[r.category]?.color || "#8aa498" }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-prose">{r.title}</span>
                      <span className="block truncate text-xs text-faint">
                        {[r.organization, cats[r.category]?.short, r.status !== "active" && label(EXPERIENCE_STATUSES, r.status)].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="hidden w-28 text-right text-xs text-faint sm:block">{r.last_logged ? `logged ${relDays(r.last_logged, today)}` : "never logged"}</span>
                    <span className="hidden w-20 text-right text-xs text-faint sm:block">{r.hours_30d ? `${fmtHours(r.hours_30d)} h / 30d` : ""}</span>
                    <span className="w-16 text-right text-sm text-prose">{fmtHours(r.total_hours)} h</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!shown.length && <p className="py-6 text-center text-sm text-faint">Nothing matches these filters.</p>}
    </div>
  );
}
