import { AppConfigProvider } from "../components/AppConfig";
import Header from "../components/Header";
import QuickCapture from "../components/QuickCapture";
import TabBar from "../components/TabBar";
import { captureData } from "@/lib/app-data";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const settings = await getSettings();
  const capture = await captureData(settings);
  return (
    <AppConfigProvider
      value={{
        features: settings.features,
        categories: settings.categories,
        competencies: settings.competencies,
        themes: settings.themes,
        deadlineCategories: settings.deadline_categories,
        capture,
      }}
    >
      <Header timeZone={settings.time_zone} />
      <div className="pb-tabbar flex flex-1 flex-col md:pb-0">{children}</div>
      <TabBar />
      <QuickCapture />
    </AppConfigProvider>
  );
}
