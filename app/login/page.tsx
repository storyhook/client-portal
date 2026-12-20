import { safeNextPath } from "@/lib/routing";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  return (
    <LoginForm
      next={safeNextPath(first(params.next))}
      initialError={first(params.error) ?? null}
    />
  );
}
