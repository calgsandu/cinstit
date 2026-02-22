import { AdminGrid } from "@/components/admin/AdminShell";
import { SuspenseSection } from "@/components/admin/SuspenseSection";
import {
  DashboardGraphs,
  DashboardGraphsSkeleton,
  DashboardStatsCards,
  DashboardStatsCardsSkeleton,
} from "@/components/admin/dashboard/components/DashboardClient";
import { getAdminDashboardData } from "@/lib/services/admin-dashboard";

async function DashboardGraphsSection() {
  const dashboardData = await getAdminDashboardData();

  return (
    <DashboardGraphs
      revenueData={dashboardData.revenueData}
      pieData={dashboardData.pieData}
      stats={{
        totalRevenueLast7Days: dashboardData.stats.totalRevenueLast7Days,
        revenueChangePct: dashboardData.stats.revenueChangePct,
        topProductsTotal: dashboardData.stats.topProductsTotal,
      }}
    />
  );
}

async function DashboardStatsCardsSection() {
  const dashboardData = await getAdminDashboardData();

  return (
    <DashboardStatsCards
      stats={{
        ordersToday: dashboardData.stats.ordersToday,
        ordersTodayChangePct: dashboardData.stats.ordersTodayChangePct,
        pendingOrders: dashboardData.stats.pendingOrders,
        newAccounts24h: dashboardData.stats.newAccounts24h,
        newAccountsChangePct: dashboardData.stats.newAccountsChangePct,
        visitors24h: dashboardData.stats.visitors24h,
        visitorsChangePct: dashboardData.stats.visitorsChangePct,
        conversionRate24h: dashboardData.stats.conversionRate24h,
        conversionRateChangePct: dashboardData.stats.conversionRateChangePct,
      }}
    />
  );
}

export default function DashboardPage() {
  return (
    <AdminGrid>
      <SuspenseSection fallback={<DashboardGraphsSkeleton />}>
        <DashboardGraphsSection />
      </SuspenseSection>

      <SuspenseSection fallback={<DashboardStatsCardsSkeleton />}>
        <DashboardStatsCardsSection />
      </SuspenseSection>
    </AdminGrid>
  );
}
