import { PaymentOperationsDashboard } from "@/components/admin/payments/PaymentOperationsDashboard";
import { getAdminPaymentOperationsData } from "@/lib/services/admin-payment-operations";

export default async function AdminPaymentsOperationsPage() {
  const data = await getAdminPaymentOperationsData();

  return <PaymentOperationsDashboard data={data} />;
}
