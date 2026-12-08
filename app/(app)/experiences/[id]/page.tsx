import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { gate, todayIn } from "@/lib/app-data";
import { all } from "@/lib/db";
import { getExperience, hourLogs, toNote } from "@/lib/data";
import { daysBetween, fmtHours, niceDate } from "@/lib/time";
import Page from "../../../components/Page";
import { labelCls, panelCls } from "../../../ui";
import ExperienceDetail from "./ExperienceDetail";

export async function generateMetadata(props: PageProps<"/experiences/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const e = await getExperience(Number(id) || 0);
  return { title: e?.title ?? "Experience" };
}

export default async function ExperiencePage(props: PageProps<"/experiences/[id]">) {
  const settings = await gate("experiences");
  const { id } = await props.params;
  const exp = await getExperience(Number(id) || 0);
  if (!exp) notFound();
  const today = todayIn(settings);
  const logs = await hourLogs(exp.id);
  const notes = (await all<Record<string, unknown>>("SELECT * FROM notes WHERE experience_id = ? AND archived_at IS NULL ORDER BY date DESC, id DESC", [exp.id])).map(toNote);

  const total = logs.reduce((s, l) => s + l.hours, 0);
  const month = logs.filter((l) => l.date.slice(0, 7) === today.slice(0, 7)).reduce((s, l) => s + l.hours, 0);
  const firstDate = [exp.start_date, logs.at(-1)?.date].filter(Boolean).sort()[0] as string | undefined;
  const lastDate = exp.status === "ended" && exp.end_date ? exp.end_date : today;
  const weeks = firstDate ? Math.max(1, daysBetween(firstDate, lastDate) / 7) : null;
  // Projection to the submit target: current total plus typical hours/week while still active.
  let projected: number | null = null;
  if (settings.submit_target && exp.typical_hours_per_week && (exp.status === "active" || exp.status === "planned")) {
    const until = [settings.submit_target, exp.anticipated_end_date, exp.end_date].filter((d): d is string => !!d && d > today).sort()[0];
    const w = until ? Math.max(0, daysBetween(today, until) / 7) : 0;
    projected = total + exp.typical_hours_per_week * w;
  }
  const stats = [
    { label: "Total", value: `${fmtHours(total)} h` },
    { label: "This month", value: `${fmtHours(month)} h` },
    { label: "Avg / week", value: weeks ? `${fmtHours(Math.round((total / weeks) * 10) / 10)} h` : "—" },
    ...(projected !== null ? [{ label: `At ${niceDate(settings.submit_target, { month: "short", year: "numeric" })}`, value: `≈ ${fmtHours(Math.round(projected))} h` }] : []),
  ];

  return (
    <Page
      title={exp.title}
      sub={
        <span>
          <Link href="/experiences" className="text-accent hover:underline">
            Experiences
          </Link>
          {exp.archived_at && <span className="ml-2 text-warn">Archived</span>}
        </span>
      }
    >
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={panelCls}>
            <p className={labelCls}>{s.label}</p>
            <p className="mt-1 text-xl text-prose">{s.value}</p>
          </div>
        ))}
      </div>
      <ExperienceDetail exp={exp} logs={logs} notes={notes} today={today} />
    </Page>
  );
}
