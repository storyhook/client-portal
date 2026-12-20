import Link from "next/link";
import { requireAdmin } from "@/lib/adminGuard";
import {
  getOrganization,
  listAppsWithAccess,
  listOrgMembers,
} from "@/lib/adminData";
import { AddUserForm } from "./AddUserForm";
import { AppAccessForm } from "./AppAccessForm";

export default async function OrgPage({ params }: PageProps<"/admin/orgs/[id]">) {
  await requireAdmin();
  const { id } = await params;

  const org = await getOrganization(id);
  const [members, { apps, grantedIds }] = await Promise.all([
    listOrgMembers(id),
    listAppsWithAccess(id),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Link href="/admin" className="text-sm text-blue-700 underline dark:text-blue-400">
        ← All clients
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{org.name}</h1>
      {org.ownedByMe ? (
        <div className="mb-6" />
      ) : (
        <p className="mb-6 text-sm text-amber-700 dark:text-amber-400">
          Owned by {org.ownerEmail ?? "an unknown admin"} — you’re viewing it as a super admin.
        </p>
      )}

      <section className="mb-8">
        <h2 className="mb-2 font-medium">Users ({members.length})</h2>
        {members.length === 0 ? (
          <p className="mb-3 text-sm text-zinc-500">No users yet.</p>
        ) : (
          <ul className="mb-3 list-disc pl-5 text-sm">
            {members.map((m) => (
              <li key={m.userId}>{m.email ?? <span className="text-zinc-500">{m.userId} (no email)</span>}</li>
            ))}
          </ul>
        )}
        <AddUserForm orgId={org.id} />
      </section>

      <section>
        <h2 className="mb-2 font-medium">App access</h2>
        <AppAccessForm orgId={org.id} apps={apps} grantedIds={grantedIds} />
      </section>
    </main>
  );
}
