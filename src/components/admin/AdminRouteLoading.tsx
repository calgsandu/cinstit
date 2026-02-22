import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { cn } from "@/lib/utils";

type AdminRouteLoadingProps = {
  title?: string;
  subtitle?: string;
};

export function AdminRouteLoading({
  title = "Se incarca",
  subtitle = "Asteapta putin",
}: AdminRouteLoadingProps) {
  return (
    <AdminGrid>
      <AdminPanel className="p-4 md:p-8 overflow-hidden">
        <div className="h-full min-h-[420px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-cinstit-brown">
            <LoadingSpinner className="h-10 w-10 border-4" />
            <p className={cn("text-xl uppercase", "font-anton")}>{title}</p>
            <p className="text-sm text-cinstit-brown/70 font-medium">{subtitle}</p>
          </div>
        </div>
      </AdminPanel>
    </AdminGrid>
  );
}
