import Link from "next/link";

export default function NoAccess() {
  return (
    <main className="mx-auto max-w-md px-4 py-16 font-sans">
      <h1 className="text-2xl font-semibold">No access</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Your account doesn’t have access to this app. If you think it should,
        contact whoever sent you the link.
      </p>
      <Link href="/" className="mt-4 inline-block text-blue-700 underline dark:text-blue-400">
        Go to your apps
      </Link>
    </main>
  );
}
