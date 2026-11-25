// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SelectField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { z, zMobile, zText } from "@/lib/zod";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const schema = z.object({
  name: zText(50),
  mobile: zMobile(),
  city: z.enum(["tehran", "shiraz"], { error: "شهر را انتخاب کنید" }),
});

const CITIES = [
  { value: "tehran", label: "تهران" },
  { value: "shiraz", label: "شیراز" },
];

function Form() {
  return (
    <ResourceForm
      schema={schema}
      defaultValues={{ name: "", mobile: "", city: "" as "tehran" }}
      action={{ url: "/api/test/items", method: "POST" }}
      redirectTo="/admin/items"
      cancelHref="/admin/items"
    >
      <TextField name="name" label="نام" required />
      <TextField name="mobile" label="موبایل" required />
      <SelectField name="city" label="شهر" required options={CITIES} />
    </ResourceForm>
  );
}

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  // jsdom has no layout: scroll-to-first-error must not crash.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  router.push.mockReset();
  router.refresh.mockReset();
});

const respond = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

async function fillValid() {
  fireEvent.change(screen.getByLabelText(/نام/), { target: { value: "  علی  " } });
  fireEvent.change(screen.getByLabelText(/موبایل/), { target: { value: "۰۹۱۲۱۲۳۴۵۶۷" } });
  // The select is named by its field label (like e2e/helpers.ts `choose`).
  fireEvent.click(screen.getByRole("button", { name: "شهر" }));
  fireEvent.click(screen.getByRole("option", { name: "شیراز" }));
}

const submit = () => act(async () => fireEvent.click(screen.getByRole("button", { name: "ذخیره" })));

describe("ResourceForm", () => {
  it("blocks submit with Persian errors on every invalid field and never calls the API", async () => {
    render(<Form />);
    await submit();
    const alerts = await screen.findAllByRole("alert");
    expect(alerts.map((a) => a.textContent)).toEqual(
      expect.arrayContaining(["این فیلد الزامی است", "شهر را انتخاب کنید"]),
    );
    expect(screen.getByLabelText(/نام/).getAttribute("aria-invalid")).toBe("true");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "انصراف" }).getAttribute("href")).toBe("/admin/items");
  });

  it("sends normalized values and redirects on success", async () => {
    respond(201, { message: "ثبت شد", item: { id: "x" } });
    render(<Form />);
    await fillValid();
    await submit();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/admin/items"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/test/items");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ name: "علی", mobile: "09121234567", city: "shiraz" });
    expect(router.refresh).toHaveBeenCalled();
  });

  it("maps server field errors back onto the fields and stays on the page", async () => {
    respond(409, { message: "تکراری است", fieldErrors: { mobile: "این مقدار تکراری است" } });
    render(<Form />);
    await fillValid();
    await submit();
    expect(await screen.findByText("این مقدار تکراری است")).toBeTruthy();
    expect(screen.getByLabelText(/موبایل/).getAttribute("aria-invalid")).toBe("true");
    expect(router.push).not.toHaveBeenCalled();
  });
});
