import { requireAdmin } from "@/lib/adminGuard";
import { listApps, listOrganizations } from "@/lib/adminData";
import { NewAppForm } from "./NewAppForm";
import { NewOrgForm } from "./NewOrgForm";
import { AppTable, OrgTable } from "./tables";

export default async function AdminPage() {
  await requireAdmin();
  const [orgs, apps] = await Promise.all([listOrganizations("own"), listApps("own")]);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">My clients</h1>

      <section className="mb-8">
        <h2 className="mb-2 font-medium">Add a client</h2>
        <NewOrgForm />
      </section>

      <section className="mb-10">
        <h2 className="mb-2 font-medium">Organizations ({orgs.length})</h2>
        <OrgTable orgs={orgs} />
      </section>

      <section className="mb-8">
        <h2 className="mb-2 font-medium">My apps ({apps.length})</h2>
        <div className="mb-4">
          <NewAppForm orgs={orgs} />
        </div>
        <AppTable apps={apps} />
      </section>
    </main>
  );
}
