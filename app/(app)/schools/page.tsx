import type { Metadata } from "next";
import Link from "next/link";
import { gate, todayIn } from "@/lib/app-data";
import { listSchools } from "@/lib/data";
import Page, { Empty } from "../../components/Page";
import { ghostCls } from "../../ui";
import NewSchool from "./NewSchool";
import SchoolList from "./SchoolList";

export const metadata: Metadata = { title: "Schools" };

export default async function SchoolsPage() {
  const settings = await gate("schools");
  const [schools, archived] = await Promise.all([listSchools(), listSchools({ archived: true })]);
  return (
    <Page title="Schools" sub="Medical schools you’re considering. Numbers are entered by hand from MSAR and school sites." action={<NewSchool />} wide>
      {schools.length === 0 ? (
        <Empty text="Add the first medical school you’re considering, then fill in its stats, costs, dates and your notes.">
          <NewSchool />
        </Empty>
      ) : (
        <SchoolList schools={schools} today={todayIn(settings)} />
      )}
      {archived.length > 0 && (
        <details className="mt-8">
          <summary className={`${ghostCls} cursor-pointer`}>Archived ({archived.length})</summary>
          <ul className="mt-2 space-y-1">
            {archived.map((s) => (
              <li key={s.id}>
                <Link href={`/schools/${s.id}`} className="text-sm text-subtle hover:text-prose">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Page>
  );
}
