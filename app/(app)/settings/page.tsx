import type { Metadata } from "next";
import { gate } from "@/lib/app-data";
import { FEATURES } from "@/lib/features";
import Page from "../../components/Page";
import SettingsClient from "./SettingsClient";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage(props: PageProps<"/settings">) {
  const settings = await gate();
  const sp = await props.searchParams;
  const off = typeof sp.off === "string" ? FEATURES.find((f) => f.id === sp.off)?.label : undefined;
  return (
    <Page title="Settings">
      {sp.welcome && (
        <div className="mb-6 rounded-lg border border-accent/60 bg-accent-dim/30 p-4 text-sm text-subtle">
          <p className="mb-1 font-medium text-prose">You’re in.</p>
          Start with Goals below (cycle year, submit target, hours goals), then add your experiences and the Harvard Extension program.
        </div>
      )}
      {off && <div className="mb-6 rounded border border-warn/50 bg-warn/10 p-3 text-sm text-subtle">{off} is switched off. Turn it back on under Features.</div>}
      <SettingsClient settings={settings} />
    </Page>
  );
}
