import { gate, todayIn } from "@/lib/app-data";
import { dashboardData } from "@/lib/dashboard";
import Dashboard from "./dashboard/Dashboard";

export default async function DashboardPage() {
  const settings = await gate();
  const data = await dashboardData(settings, todayIn(settings));
  return <Dashboard data={data} />;
}
