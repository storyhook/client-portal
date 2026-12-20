import type { ActionResult } from "./types";

export function Feedback({ state }: { state: ActionResult<unknown> }) {
  if (!state) return null;
  return (
    <p
      role="status"
      className={`text-sm ${state.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}
    >
      {state.message}
    </p>
  );
}
