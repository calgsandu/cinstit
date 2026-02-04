import { pieData, revenueData, trafficData } from "@/features/dashboard/mocks";
import { DashboardClient } from "@/features/dashboard/components/DashboardClient";

export default function DashboardPage() {
  return (
    <DashboardClient
      revenueData={revenueData}
      trafficData={trafficData}
      pieData={pieData}
    />
  );
}
