import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getViewer } from "@/lib/adminSession";
import "./admin.css";

export default async function ManagementLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/management/login");
  return <AdminShell viewer={viewer}>{children}</AdminShell>;
}
