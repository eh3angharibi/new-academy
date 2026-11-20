"use client";

import { ErrorPage } from "@/components/error-page";
import { Button } from "@/components/ui/button";
import { RetryIcon } from "@/components/ui/icons";

export default function GlobalRouteError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorPage
      code={500}
      action={
        <Button icon={<RetryIcon />} onClick={() => retry()}>
          تلاش دوباره
        </Button>
      }
    />
  );
}
