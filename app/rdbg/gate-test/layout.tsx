import { requireAppAccess } from "@/lib/requireAppAccess";

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAppAccess("rdbg", "gate-test");
  return children;
}
