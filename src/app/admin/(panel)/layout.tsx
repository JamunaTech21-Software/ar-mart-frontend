import { AdminFrame } from "@/components/admin/AdminFrame";
import { AdminGuard } from "@/components/admin/AdminGuard";

/** Every admin page except the sign-in pages needs a staff login and has the sidebar and the top bar. */
export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminGuard>
      <AdminFrame>{children}</AdminFrame>
    </AdminGuard>
  );
}
