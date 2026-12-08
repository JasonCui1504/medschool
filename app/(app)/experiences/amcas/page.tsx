import type { Metadata } from "next";
import Link from "next/link";
import { gate, todayIn } from "@/lib/app-data";
import { listExperiences } from "@/lib/data";
import { fmtHours } from "@/lib/time";
import Page, { Empty } from "../../../components/Page";
import PrintButton from "./PrintButton";

export const metadata: Metadata = { title: "AMCAS sheet" };

const month = (d: string | null) => (d ? `${d.slice(5, 7)}/${d.slice(0, 4)}` : "");

/** Every experience with exactly the fields AMCAS asks for, and a "missing" badge for empty ones. */
export default async function AmcasPage() {
  const settings = await gate("experiences");
  const rows = (await listExperiences(todayIn(settings))).filter((r) => r.status !== "planned");
  const catLabel = (k: string) => settings.categories.find((c) => c.key === k)?.label ?? k;
  const missing = (v: string | null | number) => v === null || v === "" || v === 0;
  const cell = (v: string | null | number, shown?: string) =>
    missing(v) ? <span className="rounded border border-warn/60 px-1 text-[11px] text-warn">missing</span> : <span>{shown ?? v}</span>;
  const incomplete = rows.filter((r) =>
    [r.organization, r.start_date, r.contact_name, r.contact_title, r.contact_email || r.contact_phone, r.city, r.country, r.summary].some((v) => missing(v)) || !r.total_hours
  ).length;

  return (
    <Page
      title="AMCAS sheet"
      wide
      sub={
        <span>
          Read-only check before applying.{" "}
          {rows.length > 0 && (incomplete ? <span className="text-warn">{incomplete} of {rows.length} entries have gaps.</span> : <span className="text-accent">Every entry is complete.</span>)}
        </span>
      }
      action={<PrintButton />}
    >
      {!rows.length ? (
        <Empty text="No experiences yet.">
          <Link href="/experiences/new" className="text-accent">
            New experience
          </Link>
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[900px] text-xs">
            <thead>
              <tr className="border-b border-line text-left text-faint">
                {["Experience type", "Title", "Organization", "Dates", "Total hours", "Contact", "Contact email / phone", "Location", "Description"].map((h) => (
                  <th key={h} className="px-2 py-2 font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="align-top text-subtle">
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0">
                  <td className="px-2 py-2">{catLabel(r.category)}</td>
                  <td className="px-2 py-2 text-prose">
                    <Link href={`/experiences/${r.id}`} className="hover:underline">
                      {r.title}
                    </Link>
                  </td>
                  <td className="px-2 py-2">{cell(r.organization)}</td>
                  <td className="whitespace-nowrap px-2 py-2">{missing(r.start_date) ? cell(null) : `${month(r.start_date)} – ${r.end_date ? month(r.end_date) : "present"}`}</td>
                  <td className="px-2 py-2">{cell(r.total_hours, fmtHours(r.total_hours))}</td>
                  <td className="px-2 py-2">
                    {cell(r.contact_name)}
                    <br />
                    {cell(r.contact_title)}
                  </td>
                  <td className="px-2 py-2">{cell([r.contact_email, r.contact_phone].filter(Boolean).join(" · "))}</td>
                  <td className="px-2 py-2">{missing(r.city) || missing(r.country) ? cell(null) : [r.city, r.state, r.country].filter(Boolean).join(", ")}</td>
                  <td className="max-w-xs px-2 py-2">{missing(r.summary) ? cell(null) : <span className="line-clamp-4">{r.summary}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  );
}
