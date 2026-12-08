import type { Metadata } from "next";
import Link from "next/link";
import { gate, todayIn } from "@/lib/app-data";
import { listPrograms } from "@/lib/data";
import { label, PROGRAM_STAGES, PROGRAM_STATUSES, PROGRAM_TYPES } from "@/lib/lists";
import { relDays, shortDate } from "@/lib/time";
import Page, { Empty } from "../../components/Page";
import Bar from "../../components/Bar";
import { badgeCls, ghostCls, labelCls } from "../../ui";
import NewProgram from "./NewProgram";

export const metadata: Metadata = { title: "Programs" };

export default async function ProgramsPage() {
  const settings = await gate("programs");
  const today = todayIn(settings);
  const programs = await listPrograms();
  const archived = await listPrograms({ archived: true });
  const stageOf = (status: string) => PROGRAM_STATUSES.find((s) => s.key === status)?.stage ?? "Researching";

  return (
    <Page title="Programs" sub="Anything you apply to: post-bacc, summer and research programs, scholarships, jobs, later medical schools." action={<NewProgram />}>
      {programs.length === 0 ? (
        <Empty text="Add the first program you're applying to, e.g. the Harvard Extension School Premedical Program, then fill in its real requirements and dates.">
          <NewProgram />
        </Empty>
      ) : (
        PROGRAM_STAGES.map((stage) => {
          const list = programs.filter((p) => stageOf(p.status) === stage);
          if (!list.length) return null;
          return (
            <section key={stage} className="mb-6">
              <h2 className={`${labelCls} mb-2 border-b border-line pb-1`}>{stage}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {list.map((p) => (
                  <Link key={p.id} href={`/programs/${p.id}`} className="block rounded-lg border border-line bg-surface p-4 transition-colors hover:border-faint">
                    <div className="mb-1 flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-prose">{p.name}</span>
                      <span className={badgeCls}>{label(PROGRAM_TYPES, p.type)}</span>
                    </div>
                    <p className="mb-3 text-xs text-faint">
                      {[label(PROGRAM_STATUSES, p.status), p.term, p.fee !== null && `$${p.fee}`].filter(Boolean).join(" · ")}
                    </p>
                    {p.next && (
                      <p className={`mb-2 text-xs ${p.next.due_date && p.next.due_date < today ? "text-danger" : "text-subtle"}`}>
                        Next: {p.next.label}
                        {p.next.due_date && ` · ${shortDate(p.next.due_date)} (${relDays(p.next.due_date, today)})`}
                      </p>
                    )}
                    {p.total > 0 && (
                      <div className="flex items-center gap-2">
                        <Bar value={p.done / p.total} />
                        <span className="whitespace-nowrap text-[11px] text-faint">
                          {p.done}/{p.total}
                        </span>
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            </section>
          );
        })
      )}
      {archived.length > 0 && (
        <details className="mt-8">
          <summary className={`${ghostCls} cursor-pointer`}>Archived ({archived.length})</summary>
          <ul className="mt-2 space-y-1">
            {archived.map((p) => (
              <li key={p.id}>
                <Link href={`/programs/${p.id}`} className="text-sm text-subtle hover:text-prose">
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Page>
  );
}
