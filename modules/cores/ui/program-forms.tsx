"use client";

import { useFormContext } from "react-hook-form";
import {
  CheckboxField,
  DateField,
  NumberField,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import { fieldClass } from "@/components/ui/input";
import type { SelectOption } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  ATTENDEE_STATUSES,
  CORES_HREF,
  optionsOf,
  PROGRAM_KINDS,
  PROGRAM_STATUSES,
  PROGRAMS_API,
  PROPOSAL_KINDS,
  PROPOSAL_STATUSES,
  PROPOSALS_API,
} from "../kinds";
import {
  attendanceSchema,
  programSchema,
  proposalSchema,
  type MembershipDto,
  type ProgramDto,
  type ProposalDto,
} from "../schema";

/** Create or edit a core program (D-1014). */
export function ProgramForm({ coreId, item }: { coreId: string; item?: ProgramDto }) {
  const back = `${CORES_HREF}/${coreId}`;
  return (
    <ResourceForm
      schema={programSchema}
      defaultValues={{
        coreId,
        kind: item?.kind ?? "meeting",
        title: item?.title ?? "",
        heldOn: item?.heldOn ?? "",
        hours: item?.hours ?? "",
        venue: item?.venue ?? "",
        description: item?.description ?? "",
        status: item?.status ?? "planned",
        outcomes: item?.outcomes ?? "",
        inviteMembers: !item,
      }}
      action={
        item ? { url: `${PROGRAMS_API}/${item.id}`, method: "PUT" } : { url: PROGRAMS_API, method: "POST" }
      }
      redirectTo={back}
      cancelHref={back}
    >
      <FormGrid>
        <TextField name="title" label="عنوان" required maxLength={200} />
        <SelectField name="kind" label="نوع" required options={optionsOf(PROGRAM_KINDS)} />
        <DateField name="heldOn" label="تاریخ" required />
        <NumberField name="hours" label="مدت (ساعت)" />
        <TextField name="venue" label="محل" maxLength={200} />
        <SelectField name="status" label="وضعیت" required options={optionsOf(PROGRAM_STATUSES)} />
      </FormGrid>
      <TextareaField name="description" label="شرح و دستور کار" rows={3} />
      <TextareaField
        name="outcomes"
        label="موضوعات، تجربه‌ها و دستاوردها"
        rows={5}
        hint="محتوای قابل انتقال به مدیران دیگر"
      />
      {!item && <CheckboxField name="inviteMembers" label="دعوت از همه‌ی اعضای فعال هسته" />}
    </ResourceForm>
  );
}

const ATTENDEE_OPTIONS = optionsOf(ATTENDEE_STATUSES);

function StatusCell({ name, label }: { name: string; label: string }) {
  const { register } = useFormContext();
  return (
    <select {...register(name)} aria-label={label} className={cn(fieldClass, "h-9 min-w-28 px-2 text-xs")}>
      <option value="">دعوت نشده</option>
      {ATTENDEE_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Invitations and attendance of the core's members at one program. */
export function AttendanceForm({ program, members }: { program: ProgramDto; members: MembershipDto[] }) {
  const back = `${CORES_HREF}/${program.coreId}`;
  const statusOf = new Map(program.attendees.map((a) => [a.personId, a.status]));
  const people = [
    ...new Map(
      members
        .filter((m) => m.status !== "ended" || statusOf.has(m.person.id))
        .map((m) => [m.person.id, m.person.fullName]),
    ),
  ];
  return (
    <ResourceForm
      schema={attendanceSchema}
      defaultValues={{
        cells: people.map(([personId]) => ({ personId, status: statusOf.get(personId) ?? "" })),
      }}
      action={{ url: `${PROGRAMS_API}/${program.id}/attendance`, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
      submitLabel="ذخیره‌ی دعوت و حضور"
    >
      <p className="text-xs text-muted-foreground">
        حضور در برنامه‌های برگزارشده در پایش عملکرد دارندگان گواهینامه امتیاز دارد (هر برنامه ۲ امتیاز، سقف
        ۲۴).
      </p>
      {people.length === 0 ? (
        <p className="text-sm text-muted-foreground">این هسته عضوی ندارد.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <tbody>
              {people.map(([personId, name], i) => (
                <tr key={personId} className="border-t border-border first:border-t-0">
                  <td className="p-2 font-medium">{name}</td>
                  <td className="p-1.5">
                    <StatusCell name={`cells.${i}.status`} label={name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ResourceForm>
  );
}

/** Create or edit a proposal / challenge / topic (D-1015). */
export function ProposalForm({
  coreId,
  item,
  members,
  programs,
  decisions,
}: {
  coreId: string;
  item?: ProposalDto;
  members: SelectOption[];
  programs: SelectOption[];
  decisions: SelectOption[];
}) {
  const back = `${CORES_HREF}/${coreId}`;
  return (
    <ResourceForm
      schema={proposalSchema}
      defaultValues={{
        coreId,
        programId: item?.program?.id ?? "",
        kind: item?.kind ?? "proposal",
        title: item?.title ?? "",
        description: item?.description ?? "",
        raisedOn: item?.raisedOn ?? "",
        status: item?.status ?? "submitted",
        decisionId: item?.decision?.id ?? "",
        authorIds: item?.authors.map((a) => a.id) ?? [],
        note: item?.note ?? "",
      }}
      action={
        item ? { url: `${PROPOSALS_API}/${item.id}`, method: "PUT" } : { url: PROPOSALS_API, method: "POST" }
      }
      redirectTo={back}
      cancelHref={back}
    >
      <FormGrid>
        <TextField name="title" label="عنوان" required maxLength={300} />
        <SelectField name="kind" label="نوع" required options={optionsOf(PROPOSAL_KINDS)} />
        <DateField name="raisedOn" label="تاریخ طرح" required />
        <SelectField name="programId" label="برنامه‌ی هسته" options={programs} placeholder="خارج از برنامه" />
      </FormGrid>
      <SelectField name="authorIds" label="پیشنهاددهندگان" multiple options={members} />
      <TextareaField name="description" label="شرح" rows={4} />
      <FormGrid>
        <SelectField name="status" label="وضعیت" required options={optionsOf(PROPOSAL_STATUSES)} />
        <SelectField
          name="decisionId"
          label="مصوبه‌ی کمیته‌ی عالی"
          options={decisions}
          hint="برای «تأییدشده» لازم است؛ هر پیشنهاد تأییدشده در پایش ۲ امتیاز دارد (سقف ۲۸)"
        />
      </FormGrid>
      <TextareaField name="note" label="توضیحات" rows={2} />
    </ResourceForm>
  );
}
