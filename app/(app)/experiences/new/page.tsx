import type { Metadata } from "next";
import { gate } from "@/lib/app-data";
import Page from "../../../components/Page";
import ExperienceForm from "../ExperienceForm";

export const metadata: Metadata = { title: "New experience" };

export default async function NewExperiencePage() {
  await gate("experiences");
  return (
    <Page title="New experience">
      <ExperienceForm />
    </Page>
  );
}
