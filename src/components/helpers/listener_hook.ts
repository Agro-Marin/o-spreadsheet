import { useEffect, useState } from "@odoo/owl";
import { Ref } from "../../types";

export function useRefListener(
  ref: Ref<HTMLElement>,
  ...listener: Parameters<typeof addEventListener>
) {
  useEffect(
    (el: HTMLElement | null) => {
      el?.addEventListener(...listener);
      return () => el?.removeEventListener(...listener);
    },
    () => [ref.el]
  );
}

export function useHoveredElement(ref: Ref<HTMLElement>) {
  const state = useState({ hovered: false });
  useRefListener(ref, "mouseenter", () => (state.hovered = true));
  useRefListener(ref, "mouseleave", () => (state.hovered = false));
  return state;
}
