import { AdminPortal } from "@/components/AdminPortal";
import { getAdminSession, isAdminEnvConfigured } from "@/lib/admin-auth";
import { isMongoConfigured } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const envConfigured = isAdminEnvConfigured();
  const session = await getAdminSession();
  const localMode = !isMongoConfigured();

  return (
    <AdminPortal
      initialAuthenticated={Boolean(session)}
      initialAdminEmail={session?.email ?? null}
      envConfigured={envConfigured}
      localMode={localMode}
    />
  );
}
