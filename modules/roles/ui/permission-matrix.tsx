"use client";

import { Controller, useFormContext } from "react-hook-form";
import { Checkbox } from "@/components/ui/input";
import { Badge } from "@/components/ui/layout";
import { PERMISSION_GROUP_LABELS, PERMISSIONS, type PermissionGroup } from "@/lib/permissions";

const GROUPS = Object.keys(PERMISSION_GROUP_LABELS) as PermissionGroup[];

/** Checkbox matrix bound to `permissionKeys`. Super-only keys are shown but locked. */
export function PermissionMatrix({ isSuper }: { isSuper: boolean }) {
  const { control } = useFormContext<{ permissionKeys: string[] }>();
  return (
    <Controller
      control={control}
      name="permissionKeys"
      render={({ field }) => {
        const selected = new Set<string>(isSuper ? PERMISSIONS.map((p) => p.key) : (field.value ?? []));
        const toggle = (key: string, on: boolean) => {
          const next = new Set(selected);
          if (on) next.add(key);
          else next.delete(key);
          field.onChange([...next]);
        };
        return (
          <fieldset className="flex flex-col gap-4" data-field="permissionKeys">
            <legend className="mb-2 text-sm font-medium">مجوزها</legend>
            {isSuper && (
              <p className="text-sm text-muted-foreground">ادمین کل همیشه به همه‌ی بخش‌ها دسترسی دارد.</p>
            )}
            {GROUPS.map((group) => (
              <div key={group} className="rounded-lg border border-border p-3">
                <p className="mb-2 text-sm font-bold">{PERMISSION_GROUP_LABELS[group]}</p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {PERMISSIONS.filter((p) => p.group === group).map((p) => {
                    const superOnly = "superOnly" in p && p.superOnly;
                    return (
                      <div key={p.key} className="flex items-center gap-2">
                        <Checkbox
                          label={p.label}
                          checked={isSuper || (selected.has(p.key) && !superOnly)}
                          disabled={isSuper || superOnly}
                          onChange={(e) => toggle(p.key, e.target.checked)}
                        />
                        {superOnly && <Badge tone="warning">فقط ادمین کل</Badge>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </fieldset>
        );
      }}
    />
  );
}
