import { useEffect, useRef } from "react";

export function useDialog<T extends HTMLElement>(
  open: boolean,
  close: () => void,
) {
  const ref = useRef<T>(null);
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  }, [close]);
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const trigger = document.activeElement;
    const siblings: HTMLElement[] = [];
    for (
      let node: HTMLElement | null = dialog;
      node && node !== document.body;
      node = node.parentElement
    ) {
      for (const sibling of node.parentElement?.children ?? []) {
        if (
          sibling instanceof HTMLElement &&
          sibling !== node &&
          !sibling.inert &&
          !sibling.classList.contains("sidebar-backdrop")
        ) {
          siblings.push(sibling);
          sibling.inert = true;
        }
      }
    }
    const controls = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]',
        ),
      ).filter((el) => el.getClientRects().length);
    (controls()[0] ?? dialog).focus({ preventScroll: true });
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key !== "Tab") return;
      const items = controls(),
        first = items[0],
        last = items.at(-1);
      if (event.shiftKey && first === document.activeElement) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && last === document.activeElement) {
        event.preventDefault();
        first?.focus();
      }
    }
    dialog.addEventListener("keydown", onKey);
    return () => {
      for (const sibling of siblings) sibling.inert = false;
      dialog.removeEventListener("keydown", onKey);
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, [open]);
  return ref;
}
