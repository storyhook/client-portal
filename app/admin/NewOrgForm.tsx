"use client";

import { useActionState } from "react";
import { createOrganization } from "./actions";
import { Feedback } from "./Feedback";
import { button, input } from "./styles";

export function NewOrgForm() {
  const [state, formAction, pending] = useActionState(createOrganization, null);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <input name="name" required placeholder="Organization name" className={input} />
        <input
          name="slug"
          required
          placeholder="url-slug"
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          title="Lowercase letters, numbers and hyphens. Becomes /<slug>/… in app URLs."
          className={input}
        />
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Creating…" : "New client"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}
