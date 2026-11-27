"use client";

import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { CopyIcon, ExternalLinkIcon, LicenseIcon } from "@/components/ui/icons";
import { apiGet } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import { myLicenseApi } from "../hrefs";

type License = { license: string | null; url: string | null };

/**
 * Shows the SpotPlayer licence of one own enrollment on demand (D-1710): fetched from the
 * owner-checked API when clicked, kept only in this component's state, never in the page HTML.
 */
export function LicenseButton({ enrollmentId }: { enrollmentId: string }) {
  const [data, setData] = useState<License | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setBusy(true);
    try {
      setData(await apiGet<License>(myLicenseApi(enrollmentId)));
    } catch (e) {
      notify.error(e);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify.success("لایسنس کپی شد");
    } catch {
      notify.error("کپی انجام نشد؛ لایسنس را دستی انتخاب و کپی کنید");
    }
  };

  if (!data) {
    return (
      <Button variant="outline" size="sm" icon={<LicenseIcon />} loading={busy} onClick={load}>
        نمایش لایسنس اسپات‌پلیر
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface-muted p-3">
      {data.license && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">کلید لایسنس:</span>
          <code dir="ltr" className="select-all break-all rounded bg-surface px-2 py-1 text-xs">
            {data.license}
          </code>
          <Button variant="ghost" size="sm" icon={<CopyIcon />} onClick={() => copy(data.license!)}>
            کپی
          </Button>
        </div>
      )}
      {data.url && (
        <a
          href={data.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: "outline", size: "sm", className: "self-start" })}
        >
          <ExternalLinkIcon aria-hidden /> پخش دوره در اسپات‌پلیر
        </a>
      )}
    </div>
  );
}
