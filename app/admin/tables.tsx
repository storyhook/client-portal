import Link from "next/link";
import type { AppRow, OrgSummary } from "@/lib/adminData";

const th = "py-2 pr-4";
const row = "border-b border-zinc-200 dark:border-zinc-800";
const head = "border-b border-zinc-300 text-left dark:border-zinc-700";

export function OrgTable({ orgs, showOwner }: { orgs: OrgSummary[]; showOwner?: boolean }) {
  if (orgs.length === 0) return <p className="text-sm text-zinc-500">No organizations.</p>;
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className={head}>
          <th className={th}>Name</th>
          <th className={th}>URL folder</th>
          {showOwner && <th className={th}>Owner</th>}
          <th className={th}>Members</th>
          <th className="py-2">Apps</th>
        </tr>
      </thead>
      <tbody>
        {orgs.map((org) => (
          <tr key={org.id} className={row}>
            <td className={th}>
              <Link href={`/admin/orgs/${org.id}`} className="text-blue-700 underline dark:text-blue-400">
                {org.name}
              </Link>
            </td>
            <td className={`${th} font-mono`}>/{org.slug}</td>
            {showOwner && <td className={th}>{org.ownerEmail ?? "—"}</td>}
            <td className={th}>{org.memberCount}</td>
            <td className="py-2 text-zinc-600 dark:text-zinc-400">
              {org.apps.length ? org.apps.map((a) => a.name ?? a.slug).join(", ") : "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function AppTable({ apps, showOwner }: { apps: AppRow[]; showOwner?: boolean }) {
  if (apps.length === 0) return <p className="text-sm text-zinc-500">No apps.</p>;
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className={head}>
          <th className={th}>Name</th>
          <th className={th}>URL</th>
          {showOwner && <th className={th}>Owner</th>}
          <th className="py-2">Description</th>
        </tr>
      </thead>
      <tbody>
        {apps.map((app) => (
          <tr key={app.id} className={row}>
            <td className={th}>{app.name ?? "—"}</td>
            <td className={`${th} font-mono`}>
              {app.organizations ? (
                <a href={`/${app.organizations.slug}/${app.slug}`} className="text-blue-700 underline dark:text-blue-400">
                  /{app.organizations.slug}/{app.slug}
                </a>
              ) : (
                app.slug
              )}
            </td>
            {showOwner && <td className={th}>{app.ownerEmail ?? "—"}</td>}
            <td className="py-2 text-zinc-600 dark:text-zinc-400">{app.description ?? ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
