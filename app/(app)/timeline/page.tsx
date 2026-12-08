import type { Metadata } from "next";
import { gate, todayIn } from "@/lib/app-data";
import { listDeadlines } from "@/lib/data";
import { timelineItems } from "@/lib/timeline";
import Page from "../../components/Page";
import TimelineClient from "./TimelineClient";

export const metadata: Metadata = { title: "Timeline" };

export default async function TimelinePage(props: PageProps<"/timeline">) {
  const settings = await gate("timeline");
  const today = todayIn(settings);
  const [items, deadlines] = await Promise.all([timelineItems(settings, today, { includeDone: true }), listDeadlines()]);
  const sp = await props.searchParams;
  const edit = Number(sp.edit) || null;
  return (
    <Page title="Timeline" sub="Every dated item in one list: your deadlines, program steps, decisions and targets.">
      <TimelineClient items={items} deadlines={deadlines} today={today} editId={edit} />
    </Page>
  );
}
