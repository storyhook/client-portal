"use client";

import { useActionState } from "react";
import { addUserToOrg } from "../../actions";
import { Feedback } from "../../Feedback";
import { button, input } from "../../styles";

export function AddUserForm({ orgId }: { orgId: string }) {
  const [state, formAction, pending] = useActionState(addUserToOrg, null);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="org_id" value={orgId} />
      <div className="flex gap-2">
        <input type="email" name="email" required placeholder="user@client.com" className={input} />
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Adding…" : "Add user"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}
