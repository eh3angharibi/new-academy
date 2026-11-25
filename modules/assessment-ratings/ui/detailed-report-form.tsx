"use client";

import { FileField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FileIcon } from "@/components/ui/icons";
import { DOCUMENT_MIMES as MIMES, fileTypesLabel, type UploadDto } from "@/lib/file-types";
import { CANDIDATES_API, detailedReportHref } from "@/modules/assessment-centers/kinds";
import { detailedReportSchema as schema } from "../schema";

/**
 * Upload of the «کارنامه‌ی تفصیلی» (D-818): its own field and save, apart from the scores, so a
 * file can be attached or replaced after the result is finalized. Removing the file and saving
 * deletes it.
 */
export function DetailedReportForm({
  candidateId,
  file,
  maxBytes,
}: {
  candidateId: string;
  file: UploadDto | null;
  maxBytes: number;
}) {
  return (
    <ResourceForm
      schema={schema}
      defaultValues={{ fileId: file?.id ?? "" }}
      action={{ url: `${CANDIDATES_API}/${candidateId}/detailed-report`, method: "PUT" }}
      submitLabel="ذخیره‌ی کارنامه‌ی تفصیلی"
    >
      <FileField
        name="fileId"
        label="فایل کارنامه‌ی تفصیلی"
        hint={`${fileTypesLabel(MIMES)}؛ پس از ذخیره در کارنامه‌ی فرد قابل دانلود است`}
        initial={file}
        title="فایل Word یا PDF را اینجا بکشید یا انتخاب کنید"
        icon={<FileIcon />}
        tone="accent"
        uploadUrl={`${CANDIDATES_API}/uploads`}
        mimes={MIMES}
        maxBytes={maxBytes}
        savedHref={file ? detailedReportHref(candidateId) : null}
      />
    </ResourceForm>
  );
}
