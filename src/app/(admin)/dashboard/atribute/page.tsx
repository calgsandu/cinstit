import { AttributesAdminProvider } from "@/context/admin/AttributesAdminContext";
import { AttributesAdminShell } from "@/components/admin/attributes/components/AttributesAdminShell";
import { getAttributesAdminData } from "@/lib/services/attributes";

export default async function AttributesAdminPage() {
  const { attributes } = await getAttributesAdminData();

  return (
    <AttributesAdminProvider initialAttributes={attributes}>
      <AttributesAdminShell />
    </AttributesAdminProvider>
  );
}
