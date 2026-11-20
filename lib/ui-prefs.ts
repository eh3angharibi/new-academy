/**
 * Per-browser UI preferences kept as `data-*` attributes on <html> and in localStorage.
 * `PREFS_SCRIPT` runs inline in <head> before the first paint, so there is no flash of the
 * wrong theme or a sidebar that opens and then closes.
 * Server-safe (imported by app/layout.tsx); the React hook lives in `ui-prefs-client.ts`.
 */
export const UI_PREFS = {
  /** "light" | "dark" — when unset, the OS setting decides. */
  theme: "theme",
  /** "collapsed" | "open" — desktop sidebar (hamburger). */
  sidebar: "sidebar",
} as const;

export type PrefName = (typeof UI_PREFS)[keyof typeof UI_PREFS];

const storageKey = (name: PrefName) => `ui.${name}`;

export const PREFS_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage;
var t=s.getItem("${storageKey("theme")}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
d.dataset.theme=t;var b=s.getItem("${storageKey("sidebar")}");if(b)d.dataset.sidebar=b;}catch(e){}})();`;

export function setUiPref(name: PrefName, value: string) {
  document.documentElement.dataset[name] = value;
  try {
    localStorage.setItem(storageKey(name), value);
  } catch {
    // Private mode / storage disabled: the choice still applies for this page.
  }
}
