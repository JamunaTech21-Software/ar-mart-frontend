import StoreLayout from "@/app/(store)/layout";
import { AdminGuard } from "@/components/admin/AdminGuard";

/** Admin pages that look like the shop: its header and footer, but only for signed-in staff. */
export default function AdminPreviewLayout({ children, params }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh bg-cream">
      <AdminGuard>
        <StoreLayout params={params}>{children}</StoreLayout>
      </AdminGuard>
    </div>
  );
}
