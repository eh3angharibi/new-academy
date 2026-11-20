import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CurrentUser } from "@/lib/auth/session";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { getStorage } from "@/lib/storage";
import { assertAttachableUpload, toUploadDto } from "@/lib/uploads";
import { fullName } from "@/lib/utils";
import { assertVocabularyItem, vocabularyOptions } from "@/modules/person-vocabulary/service";
import {
  employmentStatusLabel,
  PERSON_FILE_SLOTS,
  PERSON_VOCABULARY_FIELDS,
  type EmploymentStatus,
  type PersonVocabularyField,
} from "./constants";
import type { PersonDto, PersonFormOptions, PersonValues } from "./schema";

registerTableLabels({ person_profiles: "پروفایل افراد" });

const named = { select: { name: true } } as const;
const include = {
  ...Object.fromEntries(PERSON_VOCABULARY_FIELDS.map((f) => [f.field, named])),
  photo: true,
  resume: true,
} as { [K in PersonVocabularyField]: typeof named } & { photo: true; resume: true };

type Row = Prisma.PersonProfileGetPayload<{ include: typeof include }>;

export function toPersonDto(r: Row): PersonDto {
  const vocab = Object.fromEntries(
    PERSON_VOCABULARY_FIELDS.flatMap(({ field }) => [
      [`${field}Id`, r[`${field}Id`]],
      [`${field}Name`, r[field]?.name ?? null],
    ]),
  );
  return {
    id: r.id,
    firstName: r.firstName,
    lastName: r.lastName,
    fullName: fullName(r),
    nationalId: r.nationalId,
    mobile: r.mobile,
    age: r.age,
    tenureNote: r.tenureNote,
    employmentStatus: r.employmentStatus as EmploymentStatus,
    employmentStatusLabel: employmentStatusLabel(r.employmentStatus),
    photo: r.photo ? toUploadDto(r.photo) : null,
    resume: r.resume ? toUploadDto(r.resume) : null,
    currentPosition: null,
    entryPath: null,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    ...vocab,
  } as PersonDto;
}

/**
 * Data scope of the people list (SPEC 3: holding/company admins see only people whose active
 * assignment is in their scope). Assignments and user scopes arrive in phases 4–5; until then
 * every user with `admin.hr_core` sees all profiles (D-502).
 */
function scopeWhere(_user: CurrentUser): Prisma.PersonProfileWhereInput {
  return {};
}

async function findInScope(user: CurrentUser, id: string) {
  return db.personProfile.findFirst({ where: { AND: [{ id }, scopeWhere(user)] }, include });
}

/** Every vocabulary id must be of its kind; a county must belong to the chosen province. */
async function assertReferences(actor: CurrentUser, data: PersonValues, current?: Row) {
  for (const f of PERSON_VOCABULARY_FIELDS) {
    await assertVocabularyItem(f.kind, data[`${f.field}Id`], `${f.field}Id`);
  }
  if (data.countyId) {
    const county = await db.personVocabularyItem.findUnique({ where: { id: data.countyId } });
    if (!data.provinceId || county?.parentId !== data.provinceId) {
      throw badRequest("شهرستان انتخاب‌شده متعلق به استان انتخاب‌شده نیست", {
        countyId: "شهرستانی از استان انتخاب‌شده انتخاب کنید",
      });
    }
  }
  for (const slot of ["photo", "resume"] as const) {
    await assertAttachableUpload(
      actor,
      data[`${slot}Id`],
      PERSON_FILE_SLOTS[slot].mimes,
      `${slot}Id`,
      current?.[`${slot}Id`],
    );
  }
}

function toData(data: PersonValues) {
  return { ...data, firstName: normalizeTitle(data.firstName), lastName: normalizeTitle(data.lastName) };
}

/** Removes artifacts (and stored bytes) that a profile no longer points to. */
async function dropUploads(ids: (string | null | undefined)[]) {
  const list = ids.filter((v): v is string => !!v);
  if (!list.length) return;
  const rows = await db.uploadArtifact.findMany({ where: { id: { in: list } } });
  await db.uploadArtifact.deleteMany({ where: { id: { in: list } } });
  await Promise.all(rows.map((r) => getStorage().remove(r.fileId)));
}

export const personService: CrudService<PersonValues, PersonValues, PersonDto> = {
  async list(user) {
    const rows = await db.personProfile.findMany({
      where: scopeWhere(user),
      include,
      orderBy: [{ createdAt: "desc" }],
    });
    return rows.map(toPersonDto);
  },

  async get(user, id) {
    const row = await findInScope(user, id);
    return row ? toPersonDto(row) : null;
  },

  async create(user, data) {
    await assertReferences(user, data);
    const row = await db.personProfile.create({ data: toData(data), include });
    return toPersonDto(row);
  },

  async update(user, id, data) {
    const current = await findInScope(user, id);
    if (!current) throw notFound();
    await assertReferences(user, data, current);
    const row = await db.personProfile.update({ where: { id }, data: toData(data), include });
    await dropUploads([
      current.photoId !== row.photoId ? current.photoId : null,
      current.resumeId !== row.resumeId ? current.resumeId : null,
    ]);
    return toPersonDto(row);
  },

  async remove(user, id) {
    const current = await findInScope(user, id);
    if (!current) throw notFound();
    await db.personProfile.delete({ where: { id } });
    await dropUploads([current.photoId, current.resumeId]);
  },
};

/** File id of a profile's photo/résumé, if the user may see that profile. */
export async function personFileId(user: CurrentUser, id: string, slot: "photo" | "resume") {
  const row = await findInScope(user, id);
  return row?.[`${slot}Id`] ?? null;
}

/** Pick-lists for the form; the record's current (possibly deactivated) values stay selectable. */
export async function personFormOptions(person?: PersonDto): Promise<PersonFormOptions> {
  const entries = await Promise.all(
    PERSON_VOCABULARY_FIELDS.map(
      async (f) => [f.field, await vocabularyOptions(f.kind, [person?.[`${f.field}Id`]])] as const,
    ),
  );
  return Object.fromEntries(entries) as PersonFormOptions;
}
