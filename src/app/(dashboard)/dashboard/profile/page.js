import ProfilePage from "@/components/ProfilePage";

export const instant = false;

export default async function OwnerProfilePage() {
  return <ProfilePage portal="restaurant" expectedRole="owner" loginPath="/login" unauthorizedPath="/dashboard" />;
}
