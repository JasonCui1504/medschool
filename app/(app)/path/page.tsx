import type { Metadata } from "next";
import { gate, todayIn } from "@/lib/app-data";
import { pathData } from "@/lib/path";
import Page from "../../components/Page";
import PathClient from "./PathClient";

export const metadata: Metadata = { title: "Path" };

export default async function PathPage() {
  const settings = await gate("path");
  const today = todayIn(settings);
  const data = await pathData(settings, today);
  return (
    <Page title="Path to medicine" sub="MCAT, clinical hours, stories, school list and deadlines, checked against your submit date.">
      <PathClient data={data} settings={settings} />
    </Page>
  );
}
