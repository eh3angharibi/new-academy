"use client";

import { Button } from "./button";
import { PrintIcon } from "./icons";

/** Prints the current page (the shell and `.no-print` elements are hidden by the print CSS). */
export function PrintButton({ label = "چاپ" }: { label?: string }) {
  return (
    <Button variant="outline" icon={<PrintIcon />} className="no-print" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
