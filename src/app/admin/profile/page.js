import ProfilePage from "@/components/ProfilePage";
import AdminNavigation from "@/components/admin/AdminNavigation";

export const instant = false;

export default async function AdminProfilePage() {
  return <><div className="mx-auto max-w-7xl px-5 pt-7 sm:px-8"><AdminNavigation /></div><ProfilePage portal="admin" expectedRole="super_admin" loginPath="/admin/login" unauthorizedPath="/admin" /></>;
}
