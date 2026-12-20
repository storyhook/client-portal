import { requireSuperAdmin } from "@/lib/adminGuard";
import { listApps, listOrganizations } from "@/lib/adminData";
import { AppTable, OrgTable } from "../tables";

export default async function AllDataPage() {
  await requireSuperAdmin();
  const [orgs, apps] = await Promise.all([listOrganizations("all"), listApps("all")]);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-semibold">All admins’ data</h1>
      <p className="mb-6 text-sm text-amber-700 dark:text-amber-400">
        Super-admin view: every organization and app across all admins.
      </p>

      <section className="mb-10">
        <h2 className="mb-2 font-medium">All organizations ({orgs.length})</h2>
        <OrgTable orgs={orgs} showOwner />
      </section>

      <section>
        <h2 className="mb-2 font-medium">All apps ({apps.length})</h2>
        <AppTable apps={apps} showOwner />
      </section>
    </main>
  );
}
