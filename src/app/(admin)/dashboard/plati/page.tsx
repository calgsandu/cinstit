import {
  PaymentOperationsDashboard,
  getAdminPaymentOperationsData,
} from "@/features/admin-payments";

export default async function AdminPaymentsOperationsPage() {
  const data = await getAdminPaymentOperationsData();

  return <PaymentOperationsDashboard data={data} />;
}
