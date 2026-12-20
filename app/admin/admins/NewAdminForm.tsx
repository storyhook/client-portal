"use client";

import { useActionState } from "react";
import { createRegularAdmin } from "../actions";
import { Feedback } from "../Feedback";
import { button, input } from "../styles";

export function NewAdminForm() {
  const [state, formAction, pending] = useActionState(createRegularAdmin, null);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input type="email" name="email" required placeholder="admin@example.com" className={input} />
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Adding…" : "Add regular admin"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}
