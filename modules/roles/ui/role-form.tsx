"use client";

import { CheckboxField, NumberField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import { roleSchema, type RoleDto } from "../schema";
import { PermissionMatrix } from "./permission-matrix";

export function RoleForm({ role }: { role?: RoleDto }) {
  const isSuper = !!role?.isSuper;
  return (
    <ResourceForm
      schema={roleSchema}
      defaultValues={{
        slug: role?.slug ?? "",
        name: role?.name ?? "",
        description: role?.description ?? "",
        permissionKeys: role?.permissionKeys ?? [],
        sortOrder: String(role?.sortOrder ?? 0),
        isActive: role?.isActive ?? true,
      }}
      action={
        role
          ? { url: `/api/admin/roles/${role.id}`, method: "PUT" }
          : { url: "/api/admin/roles", method: "POST" }
      }
      redirectTo={(res) => `/admin/roles/${role?.id ?? res.item?.id ?? ""}`}
      cancelHref={role ? `/admin/roles/${role.id}` : "/admin/roles"}
    >
      <FormGrid>
        <TextField name="name" label="نام نقش" required />
        <TextField
          name="slug"
          label="شناسه (انگلیسی)"
          required
          dir="ltr"
          readOnly={role?.isSystem}
          hint="فقط حروف کوچک انگلیسی، عدد و _ ؛ مثل hr_manager"
        />
        <TextareaField name="description" label="توضیحات" rows={2} className="md:col-span-2" />
        <NumberField name="sortOrder" label="ترتیب نمایش" />
        {!isSuper && <CheckboxField name="isActive" label="نقش فعال است" />}
      </FormGrid>
      <PermissionMatrix isSuper={isSuper} />
    </ResourceForm>
  );
}
