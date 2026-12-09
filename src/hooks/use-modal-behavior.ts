"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

let scrollLocks = 0;
let previousOverflow = "";

/** Focusable descendants in DOM order (visible-ness is left to the browser). */
export function getFocusable(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => !element.hasAttribute("inert"),
  );
}

/**
 * Shared behaviour for dialog and drawer (FND-004 AC-5): moves focus in
 * (`[data-autofocus]` first), traps Tab / Shift+Tab, closes on Escape, restores
 * focus to the opener, makes the rest of the page inert and locks body scroll.
 */
export default function useModalBehavior(
  open: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void,
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!open || !container) return;

    const opener = document.activeElement as HTMLElement | null;

    // Background inert: every other child of <body>.
    const portalRoot = container.closest("[data-modal-root]");
    const inerted: HTMLElement[] = [];
    for (const child of Array.from(document.body.children)) {
      if (child === portalRoot || child.hasAttribute("inert")) continue;
      child.setAttribute("inert", "");
      inerted.push(child as HTMLElement);
    }

    if (scrollLocks === 0) previousOverflow = document.body.style.overflow;
    scrollLocks += 1;
    document.body.style.overflow = "hidden";

    const initial =
      container.querySelector<HTMLElement>("[data-autofocus]") ??
      getFocusable(container)[0] ??
      container;
    initial.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !container) return;
      const items = getFocusable(container);
      if (items.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !container.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (active === last || !container.contains(active))
      ) {
        event.preventDefault();
        first.focus();
      }
    }
    container.addEventListener("keydown", onKeyDown);

    return () => {
      container.removeEventListener("keydown", onKeyDown);
      for (const element of inerted) element.removeAttribute("inert");
      scrollLocks -= 1;
      if (scrollLocks === 0) document.body.style.overflow = previousOverflow;
      if (opener && document.contains(opener)) opener.focus();
    };
    // onClose is read through a ref-like closure on purpose: re-running would reset focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, containerRef]);
}
