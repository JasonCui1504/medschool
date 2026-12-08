import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { gate, todayIn } from "@/lib/app-data";
import { getSchool } from "@/lib/data";
import Page from "../../../components/Page";
import SchoolDetail from "./SchoolDetail";

export async function generateMetadata(props: PageProps<"/schools/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const s = await getSchool(Number(id) || 0);
  return { title: s?.name ?? "School" };
}

export default async function SchoolPage(props: PageProps<"/schools/[id]">) {
  const settings = await gate("schools");
  const { id } = await props.params;
  const school = await getSchool(Number(id) || 0);
  if (!school) notFound();
  const sp = await props.searchParams;
  return (
    <Page
      title={school.name}
      sub={
        <span>
          <Link href="/schools" className="text-accent hover:underline">
            Schools
          </Link>
          {[school.city, school.state].filter(Boolean).length > 0 && <span> · {[school.city, school.state].filter(Boolean).join(", ")}</span>}
          {school.archived_at && <span className="ml-2 text-warn">Archived</span>}
        </span>
      }
    >
      <SchoolDetail school={school} today={todayIn(settings)} startEditing={!!sp.edit} />
    </Page>
  );
}
