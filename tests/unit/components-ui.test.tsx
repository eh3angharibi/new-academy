// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DataTable } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";

beforeAll(() => {
  // jsdom may lack the native <dialog> methods; give it the minimal browser behaviour.
  const proto = HTMLDialogElement.prototype;
  if (!proto.showModal) {
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
  }
  if (!proto.close) {
    proto.close = function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    };
  }
});

afterEach(cleanup);

const OPTIONS: SelectOption[] = [
  { value: "1", label: "علی رضایی" },
  { value: "2", label: "مریم کریمی" },
  { value: "3", label: "بایگانی‌شده", disabled: true },
];

function SingleSelect({ onChange }: { onChange?: (v: string | null) => void }) {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Select
      options={OPTIONS}
      value={value}
      clearable
      onChange={(v) => {
        setValue(v);
        onChange?.(v);
      }}
    />
  );
}

function MultiSelect() {
  const [value, setValue] = useState<string[]>([]);
  return <Select multiple options={OPTIONS} value={value} onChange={setValue} />;
}

describe("Select", () => {
  it("opens, searches ignoring Arabic letter variants, and picks one option", () => {
    const onChange = vi.fn();
    render(<SingleSelect onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: /انتخاب کنید/ });
    expect(trigger).toHaveProperty("ariaExpanded", "false");
    fireEvent.click(trigger);
    expect(screen.getAllByRole("option")).toHaveLength(3);

    // «علي» (Arabic yeh) finds «علی».
    fireEvent.change(screen.getByLabelText("جست‌وجو در گزینه‌ها"), { target: { value: "علي" } });
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["علی رضایی"]);
    fireEvent.click(screen.getByRole("option", { name: "علی رضایی" }));

    expect(onChange).toHaveBeenCalledWith("1");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("button", { name: /علی رضایی/ })).toBeTruthy();
  });

  it("shows an empty message and ignores disabled options", () => {
    const onChange = vi.fn();
    render(<SingleSelect onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /انتخاب کنید/ }));
    fireEvent.click(screen.getByRole("option", { name: "بایگانی‌شده" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("جست‌وجو در گزینه‌ها"), { target: { value: "ناموجود" } });
    expect(screen.getByText("موردی یافت نشد")).toBeTruthy();
  });

  it("clears a single value", () => {
    const onChange = vi.fn();
    render(<SingleSelect onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /انتخاب کنید/ }));
    fireEvent.click(screen.getByRole("option", { name: "مریم کریمی" }));
    fireEvent.click(screen.getByRole("button", { name: "پاک کردن" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("button", { name: /انتخاب کنید/ })).toBeTruthy();
  });

  it("toggles several values in multi mode and removes a chip", () => {
    render(<MultiSelect />);
    fireEvent.click(screen.getByRole("button", { name: /انتخاب کنید/ }));
    fireEvent.click(screen.getByRole("option", { name: "علی رضایی" }));
    fireEvent.click(screen.getByRole("option", { name: "مریم کریمی" }));
    // Multi mode keeps the list open.
    expect(screen.getByRole("listbox").getAttribute("aria-multiselectable")).toBe("true");
    expect(screen.getByRole("option", { name: "علی رضایی" }).getAttribute("aria-selected")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "حذف علی رضایی" }));
    expect(screen.getByRole("option", { name: "علی رضایی" }).getAttribute("aria-selected")).toBe("false");
    expect(screen.getByRole("option", { name: "مریم کریمی" }).getAttribute("aria-selected")).toBe("true");
  });
});

describe("Modal", () => {
  it("renders content only while open and closes from the close button", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal open={false} onClose={onClose} title="جزئیات">
        متن داخلی
      </Modal>,
    );
    expect(screen.queryByText("متن داخلی")).toBeNull();
    rerender(
      <Modal open onClose={onClose} title="جزئیات" footer={<button>ویرایش</button>}>
        متن داخلی
      </Modal>,
    );
    expect(screen.getByText("متن داخلی")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "جزئیات" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "بستن" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

type Person = { id: string; name: string; city: string };
const PEOPLE: Person[] = [
  { id: "a", name: "علی رضایی", city: "تهران" },
  { id: "b", name: "مریم کریمی", city: "شیراز" },
  { id: "c", name: "بهرام احمدی", city: "تبریز" },
];
const COLUMNS: ColumnDef<Person, unknown>[] = [
  { accessorKey: "city", header: "شهر" },
  { accessorKey: "name", header: "نام", meta: { primary: true } },
];

const bodyRows = () => screen.getAllByRole("row").slice(1);

function table(props: Partial<Parameters<typeof DataTable<Person>>[0]> = {}) {
  return render(
    <DataTable
      columns={COLUMNS}
      data={PEOPLE}
      getRowId={(r) => r.id}
      details={{
        title: (r) => r.name,
        render: (r) => <p>شهر محل خدمت: {r.city}</p>,
        footer: () => <a href="#">ویرایش</a>,
      }}
      {...props}
    />,
  );
}

describe("DataTable", () => {
  it("lists rows with Persian row numbers and filters by search (Arabic letters folded)", () => {
    table({ rowNumbers: true });
    expect(screen.getByRole("columnheader", { name: "ردیف" })).toBeTruthy();
    expect(bodyRows()).toHaveLength(3);
    expect(within(bodyRows()[2]!).getByText("۳")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("جست‌وجو در جدول"), { target: { value: "كريمي" } });
    expect(bodyRows()).toHaveLength(1);
    expect(within(bodyRows()[0]!).getByText("مریم کریمی")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("جست‌وجو در جدول"), { target: { value: "ناموجود" } });
    expect(screen.getByText("نتیجه‌ای یافت نشد")).toBeTruthy();
  });

  it("shows the empty message without data", () => {
    table({ data: [], emptyMessage: "هنوز فردی ثبت نشده است" });
    expect(screen.getByText("هنوز فردی ثبت نشده است")).toBeTruthy();
  });

  it("sorts by a column header", () => {
    table();
    const cities = () => bodyRows().map((r) => r.querySelectorAll("td")[0]!.textContent);
    expect(cities()).toEqual(["تهران", "شیراز", "تبریز"]);
    fireEvent.click(screen.getByRole("button", { name: /شهر/ }));
    const once = cities();
    fireEvent.click(screen.getByRole("button", { name: /شهر/ }));
    expect(cities()).toEqual([...once].reverse());
    expect(new Set(once)).toEqual(new Set(["تهران", "شیراز", "تبریز"]));
  });

  it("opens the details popup from the primary column (D-507)", () => {
    table();
    // Only the primary column is a button; the city is plain text.
    expect(screen.queryByRole("button", { name: "تهران" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "بهرام احمدی" }));
    expect(screen.getByRole("heading", { name: "بهرام احمدی" })).toBeTruthy();
    expect(screen.getByText("شهر محل خدمت: تبریز")).toBeTruthy();
    expect(screen.getByRole("link", { name: "ویرایش" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "بستن" }));
    expect(screen.queryByText("شهر محل خدمت: تبریز")).toBeNull();
  });

  it("paginates with Persian page info", () => {
    table({ pageSize: 2 });
    expect(bodyRows()).toHaveLength(2);
    expect(screen.getByText(/۳ مورد — صفحه‌ی ۱ از/)).toBeTruthy();
    const prev = screen.getByRole("button", { name: "صفحه‌ی قبل" }) as HTMLButtonElement;
    expect(prev.disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "صفحه‌ی بعد" }));
    expect(bodyRows()).toHaveLength(1);
    expect((screen.getByRole("button", { name: "صفحه‌ی بعد" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
