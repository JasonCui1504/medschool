"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { relDays, shortDate } from "@/lib/time";
import type { TimelineItem } from "@/lib/types";
import { api } from "../ui";

const SOURCE_LABEL: Record<TimelineItem["source"], string> = { deadline: "Deadline", plan: "Plan", program: "Program", school: "School", countdown: "Target" };

/** One timeline item: check-off (when it can be), date, title, source badge. */
export default function TimelineRow({ item, today, compact }: { item: TimelineItem; today: string; compact?: boolean }) {
  const router = useRouter();
  const [done, setDone] = useState(item.done);
  async function toggle() {
    const next = !done;
    setDone(next);
    try {
      await api("timeline/toggle", "POST", { id: item.id, done: next });
      router.refresh();
    } catch {
      setDone(!next);
    }
  }
  const color = done ? "text-faint" : item.urgency === "overdue" ? "text-danger" : item.urgency === "soon" ? "text-warn" : "text-faint";
  return (
    <div className="flex items-center gap-2.5 py-1.5 text-sm">
      {item.checkable ? (
        <input type="checkbox" checked={done} onChange={toggle} className="shrink-0 accent-[var(--accent)]" aria-label={`Done: ${item.title}`} />
      ) : (
        <span className="w-[13px] shrink-0 text-center text-[10px] text-faint">◆</span>
      )}
      <span className={`w-14 shrink-0 whitespace-nowrap text-xs ${color}`} title={relDays(item.date, today)}>
        {shortDate(item.date)}
      </span>
      <Link href={item.href} className={`min-w-0 flex-1 truncate hover:underline ${done ? "text-faint line-through" : "text-prose"}`}>
        {item.title}
      </Link>
      {!compact && (
        <span className={`hidden whitespace-nowrap text-xs sm:inline ${color}`}>{relDays(item.date, today)}</span>
      )}
      {!compact && <span className="hidden w-16 shrink-0 text-right text-[11px] text-faint sm:inline">{SOURCE_LABEL[item.source]}</span>}
    </div>
  );
}
