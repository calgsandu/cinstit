import {
  pieData,
  revenueData,
  trafficData,
} from "@/components/admin/dashboard/mocks";
import { DashboardClient } from "@/components/admin/dashboard/components/DashboardClient";

export default function DashboardPage() {
  return (
    <DashboardClient
      revenueData={revenueData}
      trafficData={trafficData}
      pieData={pieData}
    />
  );
}
