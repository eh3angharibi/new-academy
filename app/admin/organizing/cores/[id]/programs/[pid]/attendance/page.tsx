import { formatDateFa } from "@/lib/date-fa";
import { CORES_HREF } from "@/modules/cores/kinds";
import { listMemberships } from "@/modules/cores/membership";
import { programItemPage } from "@/modules/cores/page-context";
import { AttendanceForm } from "@/modules/cores/ui/program-forms";
import { OrganizingFormPage } from "@/modules/organizing/ui/frame";

export const metadata = { title: "دعوت و حضور" };

export default async function ProgramAttendancePage({
  params,
}: PageProps<"/admin/organizing/cores/[id]/programs/[pid]/attendance">) {
  const { id, pid } = await params;
  const { core, program } = await programItemPage(id, pid);
  return (
    <OrganizingFormPage
      title={`دعوت و حضور «${program.title}» — ${formatDateFa(program.heldOn)} (${program.statusLabel})`}
      backHref={`${CORES_HREF}/${core.id}`}
      backLabel={core.title}
    >
      <AttendanceForm program={program} members={await listMemberships(core.id)} />
    </OrganizingFormPage>
  );
}
