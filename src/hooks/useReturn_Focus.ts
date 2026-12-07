"use client";

import { useRef } from "react";

/**
 * Puts the focus back where it was when a dialog closes. Radix does this only for dialogs opened by a `DialogTrigger`;
 * spread the result on the `DialogContent` of any other.
 */
export function useReturn_Focus() {
  const opener_ref = useRef<Element | null>(null);

  return {
    onOpenAutoFocus: () => {
      opener_ref.current = document.activeElement;
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      if (opener_ref.current instanceof HTMLElement) opener_ref.current.focus();
    },
  };
}
