import type { Metadata } from "next";
import Link from "next/link";
import { gate, todayIn } from "@/lib/app-data";
import { groupTotals, listExperiences } from "@/lib/data";
import Page, { Empty } from "../../components/Page";
import HoursStrip from "../../components/HoursStrip";
import { btnCls, ghostCls } from "../../ui";
import ExperienceList from "./ExperienceList";

export const metadata: Metadata = { title: "Experiences" };

export default async function ExperiencesPage() {
  const settings = await gate("experiences");
  const today = todayIn(settings);
  const [rows, totals] = await Promise.all([listExperiences(today), groupTotals(settings.categories, settings.hours_goals, today)]);
  const archived = await listExperiences(today, { archived: true });
  return (
    <Page
      title="Experiences"
      sub={
        <span>
          Activities and hours, shaped like AMCAS Work/Activities.{" "}
          <Link href="/experiences/amcas" className="text-accent hover:underline">
            AMCAS sheet
          </Link>
        </span>
      }
      action={
        <Link href="/experiences/new" className={btnCls}>
          + New experience
        </Link>
      }
    >
      {rows.length === 0 ? (
        <Empty text="Add your first experience (volunteering, shadowing, research, a job…) and then log or backfill its hours.">
          <Link href="/experiences/new" className={btnCls}>
            + New experience
          </Link>
        </Empty>
      ) : (
        <>
          <div className="mb-6">
            <HoursStrip totals={totals} />
          </div>
          <ExperienceList rows={rows} today={today} />
        </>
      )}
      {archived.length > 0 && (
        <details className="mt-8">
          <summary className={`${ghostCls} cursor-pointer`}>Archived ({archived.length})</summary>
          <ul className="mt-2 space-y-1">
            {archived.map((e) => (
              <li key={e.id}>
                <Link href={`/experiences/${e.id}`} className="text-sm text-subtle hover:text-prose">
                  {e.title} <span className="text-faint">· {e.total_hours} h</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Page>
  );
}
