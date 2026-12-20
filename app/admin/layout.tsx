import Link from "next/link";
import { requireAdmin } from "@/lib/adminGuard";

// Display only. Pages and actions still run their own guards, since a layout
// check doesn't protect server actions or every navigation.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const link = "text-blue-700 underline dark:text-blue-400";

  return (
    <div className="font-sans">
      <header className="border-b border-zinc-300 dark:border-zinc-700">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
          <nav className="flex gap-4">
            <Link href="/admin" className={link}>My clients</Link>
            {admin.role === "super" && (
              <>
                <Link href="/admin/all" className={link}>All admins’ data</Link>
                <Link href="/admin/admins" className={link}>Manage admins</Link>
              </>
            )}
          </nav>
          <span>
            {admin.email}{" "}
            <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs font-medium uppercase dark:bg-zinc-800">
              {admin.role}
            </span>
          </span>
        </div>
      </header>
      {children}
    </div>
  );
}
