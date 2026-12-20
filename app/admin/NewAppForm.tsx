"use client";

import { useActionState } from "react";
import { createApp } from "./actions";
import { Feedback } from "./Feedback";
import { button, input } from "./styles";

export function NewAppForm({
  orgs,
}: {
  orgs: { id: string; name: string; slug: string }[];
}) {
  const [state, formAction, pending] = useActionState(createApp, null);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <select name="org_id" required defaultValue="" className={input}>
          <option value="" disabled>
            Client…
          </option>
          {orgs.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name} (/{o.slug})
            </option>
          ))}
        </select>
        <input name="slug" required placeholder="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" className={input} />
        <input name="name" required placeholder="Name" className={input} />
        <input name="description" placeholder="Description (optional)" className={`${input} min-w-64 flex-1`} />
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Adding…" : "Add app"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}
