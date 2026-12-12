"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Select, type SelectOption } from "@/components/ui/select";
import { TAGS_HREF } from "../schema";

export function TagPersonPicker({ people }: { people: SelectOption[] }) {
  const router = useRouter();
  const [personId, setPersonId] = useState<string | null>(null);
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (personId) router.push(`${TAGS_HREF}/people/${personId}`);
      }}
    >
      <FormField name="personId" label="فرد" className="w-full sm:max-w-sm">
        {(a11y) => (
          <Select
            {...a11y}
            options={people}
            value={personId}
            onChange={setPersonId}
            placeholder="انتخاب فرد"
          />
        )}
      </FormField>
      <Button type="submit" variant="outline" disabled={!personId}>
        برچسب‌های فرد
      </Button>
    </form>
  );
}
