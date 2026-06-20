import { pool } from "@/lib/db";
import { unstable_cache } from "next/cache";

type DashboardChartPoint = {
  name: string;
  value: number;
};

type DashboardPiePoint = {
  name: string;
  value: number;
  color: string;
  label: string;
};

export type AdminDashboardStats = {
  totalRevenueLast7Days: number;
  revenueChangePct: number;
  topProductsTotal: number;
  ordersToday: number;
  ordersTodayChangePct: number;
  pendingOrders: number;
  newAccounts24h: number;
  newAccountsChangePct: number;
  visitors24h: number;
  visitorsChangePct: number;
  conversionRate24h: number;
  conversionRateChangePct: number;
};

export type AdminDashboardData = {
  revenueData: DashboardChartPoint[];
  pieData: DashboardPiePoint[];
  stats: AdminDashboardStats;
};

type RevenueRow = {
  day: string;
  revenue: string | number | null;
};

type NumberRow = {
  value: string | number | null;
};

type TopProductRow = {
  product_name: string | null;
  variant_name: string | null;
  sold_units: string | number | null;
};

const DAY_LABELS_RO = ["Dum", "Lun", "Mar", "Mie", "Joi", "Vin", "Sam"] as const;
const PIE_COLORS = ["#feba17", "#e88c30", "#d23f3a", "#4e1f00", "#74512d"] as const;
const NON_REVENUE_ORDER_STATUSES = ["anulata", "in_retur"] as const;

const toNumber = (value: string | number | null | undefined) => {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const toIso = (date: Date) => date.toISOString();

const startOfUtcDay = (date = new Date()) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

const addUtcDays = (date: Date, days: number) =>
  new Date(date.getTime() + days * 24 * 60 * 60 * 1000);

const percentChange = (current: number, previous: number) => {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
};

const getAdminDashboardDataUncached = async (): Promise<AdminDashboardData> => {
  const now = new Date();
  const todayStart = startOfUtcDay(now);
  const sevenDayStart = addUtcDays(todayStart, -6);
  const prevSevenDayStart = addUtcDays(sevenDayStart, -7);
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const thirtyDaysAgo = addUtcDays(todayStart, -29);

  const [
    revenueRowsResult,
    totalRevenueResult,
    prevRevenueResult,
    ordersTodayResult,
    ordersPrevDayResult,
    orders24hResult,
    prevOrders24hResult,
    pendingOrdersResult,
    newAccountsResult,
    prevNewAccountsResult,
    visitorsResult,
    prevVisitorsResult,
    topProductsResult,
  ] = await Promise.all([
    pool.query<RevenueRow>(
      `
        select
          date_trunc('day', created_at) as day,
          coalesce(sum(total::numeric), 0)::text as revenue
        from comenzi
        where created_at >= $1::timestamptz
          and total is not null
          and status <> all($2::status_comanda[])
        group by 1
        order by 1 asc
      `,
      [toIso(sevenDayStart), NON_REVENUE_ORDER_STATUSES],
    ),
    pool.query<NumberRow>(
      `
        select coalesce(sum(total::numeric), 0)::text as value
        from comenzi
        where created_at >= $1::timestamptz
          and total is not null
          and status <> all($2::status_comanda[])
      `,
      [toIso(sevenDayStart), NON_REVENUE_ORDER_STATUSES],
    ),
    pool.query<NumberRow>(
      `
        select coalesce(sum(total::numeric), 0)::text as value
        from comenzi
        where created_at >= $1::timestamptz
          and created_at < $2::timestamptz
          and total is not null
          and status <> all($3::status_comanda[])
      `,
      [toIso(prevSevenDayStart), toIso(sevenDayStart), NON_REVENUE_ORDER_STATUSES],
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from comenzi
        where created_at >= $1::timestamptz
      `,
      [toIso(todayStart)],
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from comenzi
        where created_at >= $1::timestamptz
          and created_at < $2::timestamptz
      `,
      [toIso(addUtcDays(todayStart, -1)), toIso(todayStart)],
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from comenzi
        where created_at >= $1::timestamptz
      `,
      [toIso(twentyFourHoursAgo)],
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from comenzi
        where created_at >= $1::timestamptz
          and created_at < $2::timestamptz
      `,
      [toIso(fortyEightHoursAgo), toIso(twentyFourHoursAgo)],
    ),
    pool.query<NumberRow>(
      `
        select count(*)::text as value
        from comenzi
        where status = 'in_asteptare'
      `,
    ),
    pool.query<NumberRow>(
      `
        with first_order_per_user as (
          select user_id, min(created_at) as first_order_at
          from comenzi
          where user_id is not null
          group by user_id
        )
        select count(*)::text as value
        from first_order_per_user
        where first_order_at >= $1::timestamptz
      `,
      [toIso(twentyFourHoursAgo)],
    ),
    pool.query<NumberRow>(
      `
        with first_order_per_user as (
          select user_id, min(created_at) as first_order_at
          from comenzi
          where user_id is not null
          group by user_id
        )
        select count(*)::text as value
        from first_order_per_user
        where first_order_at >= $1::timestamptz
          and first_order_at < $2::timestamptz
      `,
      [toIso(fortyEightHoursAgo), toIso(twentyFourHoursAgo)],
    ),
    pool.query<NumberRow>(
      `
        select count(distinct user_id)::text as value
        from cosuri
        where created_at >= $1::timestamptz
      `,
      [toIso(twentyFourHoursAgo)],
    ),
    pool.query<NumberRow>(
      `
        select count(distinct user_id)::text as value
        from cosuri
        where created_at >= $1::timestamptz
          and created_at < $2::timestamptz
      `,
      [toIso(fortyEightHoursAgo), toIso(twentyFourHoursAgo)],
    ),
    pool.query<TopProductRow>(
      `
        select
          p.nume as product_name,
          vp.nume as variant_name,
          sum(ic.cantitate)::text as sold_units
        from iteme_comanda ic
        inner join comenzi c on c.id = ic.comanda_id
        left join variante_produse vp on vp.id = ic.varianta_produs_id
        left join produse p on p.id = vp.produs_id
        where c.created_at >= $1::timestamptz
          and c.status <> all($2::status_comanda[])
        group by p.nume, vp.nume
        order by sum(ic.cantitate) desc
        limit 5
      `,
      [toIso(thirtyDaysAgo), NON_REVENUE_ORDER_STATUSES],
    ),
  ]);

  const revenueByDay = new Map<string, number>();
  revenueRowsResult.rows.forEach((row) => {
    const key = new Date(row.day).toISOString().slice(0, 10);
    revenueByDay.set(key, Math.round(toNumber(row.revenue)));
  });

  const revenueData: DashboardChartPoint[] = [];
  for (let i = 0; i < 7; i += 1) {
    const day = addUtcDays(sevenDayStart, i);
    const key = day.toISOString().slice(0, 10);
    revenueData.push({
      name: DAY_LABELS_RO[day.getUTCDay()],
      value: revenueByDay.get(key) ?? 0,
    });
  }

  const topProducts = topProductsResult.rows.map((row, index) => ({
    name: row.product_name ?? row.variant_name ?? "Produs",
    label: row.variant_name ?? row.product_name ?? "Produs",
    value: Math.max(0, Math.round(toNumber(row.sold_units))),
    color: PIE_COLORS[index % PIE_COLORS.length],
  }));

  const pieData: DashboardPiePoint[] = topProducts;

  const totalRevenueLast7Days = Math.round(toNumber(totalRevenueResult.rows[0]?.value));
  const previousRevenue = Math.round(toNumber(prevRevenueResult.rows[0]?.value));
  const ordersToday = Math.round(toNumber(ordersTodayResult.rows[0]?.value));
  const ordersPrevDay = Math.round(toNumber(ordersPrevDayResult.rows[0]?.value));
  const orders24h = Math.round(toNumber(orders24hResult.rows[0]?.value));
  const prevOrders24h = Math.round(toNumber(prevOrders24hResult.rows[0]?.value));
  const pendingOrders = Math.round(toNumber(pendingOrdersResult.rows[0]?.value));
  const newAccounts24h = Math.round(toNumber(newAccountsResult.rows[0]?.value));
  const previousNewAccounts = Math.round(toNumber(prevNewAccountsResult.rows[0]?.value));
  const visitors24h = Math.round(toNumber(visitorsResult.rows[0]?.value));
  const previousVisitors = Math.round(toNumber(prevVisitorsResult.rows[0]?.value));

  const conversionRate24h = visitors24h > 0 ? (orders24h / visitors24h) * 100 : 0;
  const previousConversionRate =
    previousVisitors > 0 ? (prevOrders24h / previousVisitors) * 100 : 0;

  const stats: AdminDashboardStats = {
    totalRevenueLast7Days,
    revenueChangePct: percentChange(totalRevenueLast7Days, previousRevenue),
    topProductsTotal: topProducts.reduce((acc, item) => acc + item.value, 0),
    ordersToday,
    ordersTodayChangePct: percentChange(ordersToday, ordersPrevDay),
    pendingOrders,
    newAccounts24h,
    newAccountsChangePct: percentChange(newAccounts24h, previousNewAccounts),
    visitors24h,
    visitorsChangePct: percentChange(visitors24h, previousVisitors),
    conversionRate24h,
    conversionRateChangePct: percentChange(conversionRate24h, previousConversionRate),
  };

  return {
    revenueData,
    pieData,
    stats,
  };
};

export const getAdminDashboardData = unstable_cache(
  getAdminDashboardDataUncached,
  ["admin-dashboard:data"],
  {
    revalidate: 300,
    tags: ["admin-dashboard"],
  },
);
