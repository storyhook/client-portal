import { requireSuperAdmin } from "@/lib/adminGuard";
import { listAdmins } from "@/lib/adminData";
import { NewAdminForm } from "./NewAdminForm";

export default async function AdminsPage() {
  await requireSuperAdmin();
  const admins = await listAdmins();

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-semibold">Manage admins</h1>
      <p className="mb-6 text-sm text-amber-700 dark:text-amber-400">Super admins only.</p>

      <section className="mb-8">
        <h2 className="mb-2 font-medium">Add a regular admin</h2>
        <NewAdminForm />
      </section>

      <section>
        <h2 className="mb-2 font-medium">Admins ({admins.length})</h2>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-zinc-300 text-left dark:border-zinc-700">
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2">Added</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.id} className="border-b border-zinc-200 dark:border-zinc-800">
                <td className="py-2 pr-4">{a.email}</td>
                <td className="py-2 pr-4">{a.role}</td>
                <td className="py-2">{new Date(a.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
