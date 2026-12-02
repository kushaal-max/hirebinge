import { PortalClient } from "@/components/PortalClient";
import { isMongoConfigured } from "@/lib/mongodb";
import { getPortalSession } from "@/lib/portal-auth";

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const session = await getPortalSession();
  const localMode = !isMongoConfigured();
  return (
    <PortalClient
      initialAuthenticated={Boolean(session)}
      localMode={localMode}
    />
  );
}
