import { fmtHours } from "@/lib/time";
import type { GroupTotal } from "@/lib/types";
import Bar from "./Bar";

/** Hours per group with goal bars and the weekly pace needed. Groups with no goal and no hours are hidden. */
export default function HoursStrip({ totals, compact }: { totals: GroupTotal[]; compact?: boolean }) {
  const shown = totals.filter((t) => t.hours > 0 || t.goal);
  if (!shown.length) return <p className="text-sm text-faint">No hours yet. Log some, or set goals in Settings → Goals.</p>;
  return (
    <div className={compact ? "space-y-3" : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"}>
      {shown.map((t) => (
        <div key={t.group} className={compact ? "" : "rounded-lg border border-line bg-surface p-3"}>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <span className="truncate text-sm text-subtle">{t.label}</span>
            <span className="whitespace-nowrap text-sm text-prose">
              {fmtHours(t.hours)}
              {t.goal && <span className="text-faint"> / {fmtHours(t.goal.target_hours)} h</span>}
              {!t.goal && <span className="text-faint"> h</span>}
            </span>
          </div>
          {t.goal && (
            <>
              <Bar value={t.hours / t.goal.target_hours} />
              <p className="mt-1 text-[11px] text-faint">
                {t.hours >= t.goal.target_hours
                  ? "Goal reached"
                  : t.perWeekNeeded !== null
                    ? `${fmtHours(Math.ceil(t.perWeekNeeded * 4) / 4)} h/week needed`
                    : t.goal.by_date
                      ? "Goal date passed"
                      : `${fmtHours(t.goal.target_hours - t.hours)} h to go`}
              </p>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
