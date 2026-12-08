import type { Metadata } from "next";
import { gate, todayIn } from "@/lib/app-data";
import { listNotes } from "@/lib/data";
import Page from "../../components/Page";
import WorkshopClient from "./WorkshopClient";

export const metadata: Metadata = { title: "Workshop" };

export default async function WorkshopPage() {
  const settings = await gate("workshop");
  const notes = await listNotes();
  return (
    <Page title="Workshop" sub="Reflections, notes and essay ideas. Short and factual; draft essays elsewhere." wide>
      <WorkshopClient notes={notes} today={todayIn(settings)} />
    </Page>
  );
}
