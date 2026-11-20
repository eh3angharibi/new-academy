"use client";

import { CheckboxField, PasswordField, SelectField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { userCreateSchema, userUpdateSchema, type UserDto } from "../schema";

type Props = { roles: SelectOption[] } & ({ mode: "create" } | { mode: "edit"; user: UserDto });

export function UserForm(props: Props) {
  const fields = (
    <FormGrid>
      <TextField name="firstName" label="نام" required autoComplete="given-name" />
      <TextField name="lastName" label="نام خانوادگی" required autoComplete="family-name" />
      <TextField
        name="mobile"
        label="شماره موبایل"
        required
        dir="ltr"
        inputMode="tel"
        placeholder="09XXXXXXXXX"
      />
      <TextField name="nationalId" label="کد ملی" dir="ltr" inputMode="numeric" />
      <TextField name="email" label="ایمیل" type="email" dir="ltr" />
      <SelectField name="roleSlug" label="نقش" required options={props.roles} />
      <PasswordField
        name="password"
        label={props.mode === "create" ? "رمز عبور" : "رمز عبور جدید"}
        required={props.mode === "create"}
        hint={
          props.mode === "edit"
            ? "برای حفظ رمز فعلی خالی بگذارید. حداقل ۸ کاراکتر شامل حرف و رقم."
            : "حداقل ۸ کاراکتر شامل حرف انگلیسی و رقم."
        }
      />
      <CheckboxField name="isActive" label="حساب فعال است" />
    </FormGrid>
  );

  if (props.mode === "create") {
    return (
      <ResourceForm
        schema={userCreateSchema}
        defaultValues={{
          firstName: "",
          lastName: "",
          mobile: "",
          nationalId: "",
          email: "",
          roleSlug: "viewer",
          password: "",
          isActive: true,
        }}
        action={{ url: "/api/admin/users", method: "POST" }}
        redirectTo={(res) => `/admin/users/${res.item?.id ?? ""}`}
        cancelHref="/admin/users"
      >
        {fields}
      </ResourceForm>
    );
  }

  const u = props.user;
  return (
    <ResourceForm
      schema={userUpdateSchema}
      defaultValues={{
        firstName: u.firstName,
        lastName: u.lastName,
        mobile: u.mobile,
        nationalId: u.nationalId ?? "",
        email: u.email ?? "",
        roleSlug: u.roleSlug,
        password: "",
        isActive: u.isActive,
      }}
      action={{ url: `/api/admin/users/${u.id}`, method: "PUT" }}
      redirectTo={`/admin/users/${u.id}`}
      cancelHref={`/admin/users/${u.id}`}
    >
      {fields}
    </ResourceForm>
  );
}
