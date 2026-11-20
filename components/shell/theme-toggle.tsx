"use client";

import { Button } from "@/components/ui/button";
import { DarkModeIcon, LightModeIcon } from "@/components/ui/icons";
import { setUiPref, UI_PREFS } from "@/lib/ui-prefs";
import { useUiPref } from "@/lib/ui-prefs-client";

/** Light/dark switch; the choice is remembered in this browser. */
export function ThemeToggle() {
  const dark = useUiPref(UI_PREFS.theme) === "dark";
  const label = dark ? "حالت روشن" : "حالت تیره";
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      aria-pressed={dark}
      data-testid="theme-toggle"
      onClick={() => setUiPref(UI_PREFS.theme, dark ? "light" : "dark")}
    >
      {dark ? <LightModeIcon /> : <DarkModeIcon />}
    </Button>
  );
}
