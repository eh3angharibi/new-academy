import { beforeEach, describe, expect, it } from "vitest";
import { GET as getFile } from "@/app/api/admin/hr/people/[id]/files/[slot]/route";
import { DELETE as remove, GET as getOne, PUT as update } from "@/app/api/admin/hr/people/[id]/route";
import { GET as list, POST as create } from "@/app/api/admin/hr/people/route";
import { POST as upload } from "@/app/api/admin/hr/people/uploads/route";
import { DELETE as removeVocabulary } from "@/app/api/admin/person-vocabulary/[id]/route";
import { db } from "@/lib/db";
import { getStorage } from "@/lib/storage";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const PDF = new TextEncoder().encode("%PDF-1.4\n%test\n");

async function uploadFile(cookie: string, slot: string, data: Uint8Array, name: string) {
  const body = new FormData();
  body.set("slot", slot);
  body.set("file", new File([data as BlobPart], name));
  const req = new Request("http://test.local/api/admin/hr/people/uploads", {
    method: "POST",
    headers: { cookie },
    body,
  });
  const res = await upload(req, { params: Promise.resolve({}) });
  return { status: res.status, json: (await res.json()) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
}

async function vocab(kind: string, name: string, parentId?: string) {
  return db.personVocabularyItem.create({ data: { kind, name, parentId } });
}

describe("people API", () => {
  it("needs admin.hr_core: anonymous 401, viewer/assessor 403, holding admin allowed", async () => {
    expect((await call(list)).status).toBe(401);
    for (const role of ["viewer", "assessor"]) {
      const { cookie } = await createUser(role);
      expect((await call(list, { cookie })).status, role).toBe(403);
      expect((await call(create, { cookie, body: { firstName: "a", lastName: "b" } })).status).toBe(403);
      expect((await uploadFile(cookie, "photo", PNG, "a.png")).status).toBe(403);
    }
    const { cookie } = await createUser("holding_admin");
    expect((await call(list, { cookie })).status).toBe(200);
  });

  it("creates with vocabulary values, lists, shows, edits and audits", async () => {
    const { cookie } = await createUser("super_admin");
    const male = await vocab("gender", "مرد");
    const tehran = await vocab("province", "تهران");
    const rey = await vocab("county", "ری", tehran.id);
    const res = await call(create, {
      cookie,
      body: {
        firstName: "علي",
        lastName: "  رضایی ",
        nationalId: "۰۰۱۲۳۴۵۶۷۸",
        mobile: "۰۹۱۲۱۲۳۴۵۶۷",
        age: "۳۰",
        genderId: male.id,
        provinceId: tehran.id,
        countyId: rey.id,
        employmentStatus: "on_leave",
      },
    });
    expect(res.status).toBe(201);
    const item = res.json.item;
    expect(item).toMatchObject({
      fullName: "علی رضایی",
      nationalId: "0012345678",
      mobile: "09121234567",
      age: 30,
      genderName: "مرد",
      provinceName: "تهران",
      countyName: "ری",
      employmentStatusLabel: "مرخصی / غیبت موقت",
      currentPosition: null,
      isActive: true,
    });

    const all = await call(list, { cookie });
    expect(all.json.items.map((p: { id: string }) => p.id)).toEqual([item.id]);
    expect((await call(getOne, { cookie, params: { id: item.id } })).json.item.genderId).toBe(male.id);

    const edited = await call(update, {
      cookie,
      method: "PUT",
      params: { id: item.id },
      body: { firstName: "علی", lastName: "رضایی", isActive: false, provinceId: tehran.id },
    });
    expect(edited.status).toBe(200);
    expect(edited.json.item).toMatchObject({ isActive: false, genderId: null, countyId: null });

    const logs = await db.adminChangeLog.findMany({
      where: { resource: "people" },
      orderBy: { createdAt: "asc" },
    });
    expect(logs.map((l) => l.action)).toEqual(["create", "update"]);
    expect(logs[0]!.summary).toBe("علی رضایی (0012345678)");
  });

  it("rejects duplicate national IDs, wrong vocabulary kinds and a county of another province", async () => {
    const { cookie } = await createUser("super_admin");
    const base = { firstName: "سارا", lastName: "احمدی" };
    expect((await call(create, { cookie, body: { ...base, nationalId: "1234567890" } })).status).toBe(201);
    const dup = await call(create, { cookie, body: { ...base, nationalId: "۱۲۳۴۵۶۷۸۹۰" } });
    expect(dup.status).toBe(409);
    expect(dup.json.fieldErrors).toEqual({ nationalId: "این مقدار تکراری است" });
    // Two people without a national ID are fine.
    expect((await call(create, { cookie, body: base })).status).toBe(201);
    expect((await call(create, { cookie, body: base })).status).toBe(201);

    const single = await vocab("marital_status", "مجرد");
    const wrongKind = await call(create, { cookie, body: { ...base, genderId: single.id } });
    expect(wrongKind.status).toBe(400);
    expect(wrongKind.json.fieldErrors.genderId).toBeTruthy();

    const tehran = await vocab("province", "تهران");
    const fars = await vocab("province", "فارس");
    const shiraz = await vocab("county", "شیراز", fars.id);
    for (const provinceId of [tehran.id, null]) {
      const bad = await call(create, { cookie, body: { ...base, provinceId, countyId: shiraz.id } });
      expect(bad.status).toBe(400);
      expect(bad.json.fieldErrors.countyId).toBeTruthy();
    }
  });

  it("a used vocabulary value cannot be deleted (409 naming the profiles)", async () => {
    const { cookie } = await createUser("super_admin");
    const female = await vocab("gender", "زن");
    await call(create, { cookie, body: { firstName: "مریم", lastName: "کریمی", genderId: female.id } });
    const res = await call(removeVocabulary, { cookie, method: "DELETE", params: { id: female.id } });
    expect(res.status).toBe(409);
    expect(res.json.message).toContain("پروفایل افراد");
  });

  it("uploads photo/résumé by real type, serves them with the profile's access, cleans up on change/delete", async () => {
    const { cookie } = await createUser("super_admin");
    const fake = await uploadFile(cookie, "photo", new TextEncoder().encode("<svg onload=x>"), "a.png");
    expect(fake.status).toBe(400);
    expect(fake.json.fieldErrors.file).toContain("JPEG");
    expect((await uploadFile(cookie, "resume", PNG, "cv.png")).status).toBe(400);
    expect((await uploadFile(cookie, "avatar", PNG, "a.png")).status).toBe(400);

    const photo = await uploadFile(cookie, "photo", PNG, "../../عکس.png");
    expect(photo.status).toBe(201);
    expect(photo.json.file).toMatchObject({ name: "عکس.png", mimeType: "image/png", size: PNG.length });
    const resume = await uploadFile(cookie, "resume", PDF, "cv.pdf");
    expect(resume.status).toBe(201);

    const created = await call(create, {
      cookie,
      body: {
        firstName: "رضا",
        lastName: "نوری",
        photoId: photo.json.file.id,
        resumeId: resume.json.file.id,
      },
    });
    expect(created.status).toBe(201);
    const id = created.json.item.id as string;
    expect(created.json.item.photo).toEqual(photo.json.file);

    const file = await getFile(new Request("http://t/x", { headers: { cookie } }), {
      params: Promise.resolve({ id, slot: "resume" }),
    });
    expect(file.status).toBe(200);
    expect(file.headers.get("content-type")).toBe("application/pdf");
    expect(file.headers.get("content-disposition")).toMatch(/^attachment;/);
    expect(file.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(PDF);

    const { cookie: viewer } = await createUser("viewer");
    const denied = await getFile(new Request("http://t/x", { headers: { cookie: viewer } }), {
      params: Promise.resolve({ id, slot: "photo" }),
    });
    expect(denied.status).toBe(403);

    // Another admin cannot attach this admin's upload to a profile.
    const { cookie: other } = await createUser("super_admin");
    const stolen = await call(create, {
      cookie: other,
      body: { firstName: "x", lastName: "y", photoId: photo.json.file.id },
    });
    expect(stolen.status).toBe(400);
    expect(stolen.json.fieldErrors.photoId).toBeTruthy();

    // Replacing the photo drops the old artifact and its bytes.
    const oldKey = (await db.uploadArtifact.findUniqueOrThrow({ where: { id: photo.json.file.id } })).fileId;
    const newer = await uploadFile(cookie, "photo", PNG, "new.png");
    const replaced = await call(update, {
      cookie,
      method: "PUT",
      params: { id },
      body: {
        firstName: "رضا",
        lastName: "نوری",
        photoId: newer.json.file.id,
        resumeId: resume.json.file.id,
      },
    });
    expect(replaced.status).toBe(200);
    expect(await db.uploadArtifact.findUnique({ where: { id: photo.json.file.id } })).toBeNull();
    expect(await getStorage().exists(oldKey)).toBe(false);

    expect((await call(remove, { cookie, method: "DELETE", params: { id } })).status).toBe(200);
    expect(await db.uploadArtifact.count()).toBe(0);
    expect((await call(getOne, { cookie, params: { id } })).status).toBe(404);
  });
});
