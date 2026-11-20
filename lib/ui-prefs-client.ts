"use client";

import { useSyncExternalStore } from "react";

import type { PrefName } from "./ui-prefs";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-sidebar"],
  });
  return () => observer.disconnect();
}

/** Current value of a preference (undefined on the server and before the inline script ran). */
export function useUiPref(name: PrefName): string | undefined {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset[name],
    () => undefined,
  );
}
