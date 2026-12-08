import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { gate, todayIn } from "@/lib/app-data";
import { all } from "@/lib/db";
import { checklist, getProgram, toDeadline } from "@/lib/data";
import Page from "../../../components/Page";
import ProgramDetail from "./ProgramDetail";

export async function generateMetadata(props: PageProps<"/programs/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const p = await getProgram(Number(id) || 0);
  return { title: p?.name ?? "Program" };
}

export default async function ProgramPage(props: PageProps<"/programs/[id]">) {
  const settings = await gate("programs");
  const { id } = await props.params;
  const program = await getProgram(Number(id) || 0);
  if (!program) notFound();
  const items = await checklist("program", program.id);
  const deadlines = (await all<Record<string, unknown>>("SELECT * FROM deadlines WHERE program_id = ? AND archived_at IS NULL ORDER BY date", [program.id])).map(toDeadline);
  return (
    <Page
      title={program.name}
      sub={
        <span>
          <Link href="/programs" className="text-accent hover:underline">
            Programs
          </Link>
          {program.archived_at && <span className="ml-2 text-warn">Archived</span>}
        </span>
      }
    >
      <ProgramDetail program={program} items={items} deadlines={deadlines} today={todayIn(settings)} />
    </Page>
  );
}
