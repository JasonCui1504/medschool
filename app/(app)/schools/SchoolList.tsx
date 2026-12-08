"use client";

import Link from "next/link";
import { useState } from "react";
import { label, SCHOOL_STAGES, SCHOOL_STATUSES, SCHOOL_TIERS } from "@/lib/lists";
import { money, nextDate, TIER_COLOR } from "@/lib/school-view";
import { relDays, shortDate } from "@/lib/time";
import type { School } from "@/lib/types";
import { chipCls, inputCls, labelCls, panelCls } from "../../ui";

export default function SchoolList({ schools, today }: { schools: School[]; today: string }) {
  const [q, setQ] = useState("");
  const [tier, setTier] = useState("");
  const [degree, setDegree] = useState("");
  const [applyingOnly, setApplyingOnly] = useState(false);
  const [sort, setSort] = useState<"name" | "mcat" | "gpa" | "next" | "cost">("name");

  const stageOf = (s: School) => SCHOOL_STATUSES.find((x) => x.key === s.status)?.stage ?? "Considering";
  const t = q.trim().toLowerCase();
  const shown = schools
    .filter((s) => (!t || `${s.name} ${s.city} ${s.state}`.toLowerCase().includes(t)) && (!tier || s.tier === tier) && (!degree || s.degree === degree) && (!applyingOnly || s.applying))
    .sort((a, b) => {
      if (sort === "mcat") return (b.median_mcat ?? 0) - (a.median_mcat ?? 0);
      if (sort === "gpa") return (b.median_gpa ?? 0) - (a.median_gpa ?? 0);
      if (sort === "cost") return (a.cost_of_attendance ?? a.tuition_out_state ?? 1e9) - (b.cost_of_attendance ?? b.tuition_out_state ?? 1e9);
      if (sort === "next") return (nextDate(a, today)?.date ?? "9999").localeCompare(nextDate(b, today)?.date ?? "9999");
      return a.name.localeCompare(b.name);
    });

  const applying = schools.filter((s) => s.applying);
  const fees = applying.reduce((sum, s) => sum + (s.secondary_fee ?? 0), 0);
  const stats = [
    { label: "Schools", value: String(schools.length) },
    { label: "Applying", value: String(applying.length) },
    { label: "Reach / target / likely", value: SCHOOL_TIERS.map((x) => applying.filter((s) => s.tier === x.key).length).join(" / ") },
    { label: "Secondary fees (applying)", value: money(fees) || "$0" },
  ];
  const degrees = [...new Set(schools.map((s) => s.degree))];

  return (
    <div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={panelCls}>
            <p className={labelCls}>{s.label}</p>
            <p className="mt-1 text-xl text-prose">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className={`${inputCls} w-40 py-1 text-xs`} />
        <button className={chipCls(applyingOnly)} onClick={() => setApplyingOnly(!applyingOnly)}>
          Applying only
        </button>
        {SCHOOL_TIERS.map((x) => (
          <button key={x.key} className={chipCls(tier === x.key)} onClick={() => setTier(tier === x.key ? "" : x.key)}>
            {x.label}
          </button>
        ))}
        {degrees.length > 1 &&
          degrees.map((d) => (
            <button key={d} className={chipCls(degree === d)} onClick={() => setDegree(degree === d ? "" : d)}>
              {d}
            </button>
          ))}
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={`${inputCls} ml-auto py-1 text-xs`} aria-label="Sort">
          <option value="name">Sort: name</option>
          <option value="next">Sort: next date</option>
          <option value="mcat">Sort: median MCAT</option>
          <option value="gpa">Sort: median GPA</option>
          <option value="cost">Sort: cost (low first)</option>
        </select>
      </div>

      {SCHOOL_STAGES.map((stage) => {
        const list = shown.filter((s) => stageOf(s) === stage);
        if (!list.length) return null;
        return (
          <section key={stage} className="mb-6">
            <h2 className={`${labelCls} mb-1 border-b border-line pb-1`}>
              {stage} <span className="text-faint">({list.length})</span>
            </h2>
            <div className="hidden grid-cols-[minmax(0,2.4fr)_0.6fr_0.8fr_1fr_1.1fr_1.6fr] gap-3 px-2 py-1.5 text-[11px] text-faint md:grid">
              <span>School</span>
              <span>Degree</span>
              <span>GPA / MCAT</span>
              <span>Tuition (OOS)</span>
              <span>Status</span>
              <span>Next</span>
            </div>
            <ul>
              {list.map((s) => {
                const next = nextDate(s, today);
                return (
                  <li key={s.id}>
                    <Link
                      href={`/schools/${s.id}`}
                      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 rounded px-2 py-2.5 transition-colors hover:bg-surface md:grid-cols-[minmax(0,2.4fr)_0.6fr_0.8fr_1fr_1.1fr_1.6fr] md:items-center"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TIER_COLOR[s.tier] ?? "var(--line)" }} title={label(SCHOOL_TIERS, s.tier) || "No tier"} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-prose">
                            {s.name}
                            {s.applying && <span className="ml-2 text-[11px] text-accent">applying</span>}
                          </span>
                          <span className="block truncate text-xs text-faint">{[s.city, s.state].filter(Boolean).join(", ")}</span>
                        </span>
                      </span>
                      <span className="text-right text-xs text-subtle md:text-left">{s.degree}</span>
                      <span className="hidden text-xs text-subtle md:block">
                        {s.median_gpa ?? "—"} / {s.median_mcat ?? "—"}
                      </span>
                      <span className="hidden text-xs text-subtle md:block">{money(s.tuition_out_state) || "—"}</span>
                      <span className="text-xs text-subtle">{label(SCHOOL_STATUSES, s.status)}</span>
                      <span className={`text-right text-xs md:text-left ${next && next.date < today ? "text-danger" : "text-faint"}`}>
                        {next ? `${next.label} · ${shortDate(next.date)} (${relDays(next.date, today)})` : ""}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!shown.length && <p className="py-6 text-center text-sm text-faint">No schools match these filters.</p>}
    </div>
  );
}
