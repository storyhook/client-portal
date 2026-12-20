"use client";

import { useActionState } from "react";
import type { AppRow } from "@/lib/adminData";
import { setAppAccess } from "../../actions";
import { Feedback } from "../../Feedback";
import { button } from "../../styles";

export function AppAccessForm({
  orgId,
  apps,
  grantedIds,
}: {
  orgId: string;
  apps: AppRow[];
  grantedIds: string[];
}) {
  const [state, formAction, pending] = useActionState(setAppAccess, null);
  const granted = new Set(grantedIds);

  if (apps.length === 0) {
    return <p className="text-sm text-zinc-500">No apps you can grant yet. Add one on the My clients page.</p>;
  }

  return (
    // Remount when server state changes so checkboxes reflect saved access.
    <form key={grantedIds.slice().sort().join(",")} action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="org_id" value={orgId} />
      <ul className="flex flex-col gap-2">
        {apps.map((app) => (
          <li key={app.id}>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                name="app_id"
                value={app.id}
                defaultChecked={granted.has(app.id)}
                className="mt-1"
              />
              <span>
                <span className="font-medium">{app.name ?? app.slug}</span>{" "}
                <span className="text-zinc-500">/{app.slug}</span>
                {app.ownerEmail !== undefined && (
                  <span className="text-amber-700 dark:text-amber-400">
                    {" "}· owned by {app.ownerEmail ?? "unknown"}
                  </span>
                )}
                {app.description && (
                  <span className="block text-zinc-500">{app.description}</span>
                )}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Saving…" : "Save access"}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}
