import { AdminMessage } from "@/components/admin/AdminMessage";
import { en } from "@/i18n/en";

/** Shown inside the admin frame when a page does not exist. */
export default function AdminNotFound() {
  return <AdminMessage title={en.notFound.title} text={en.notFound.text} />;
}
