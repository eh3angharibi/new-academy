import { z, zId, zNumber, zOptionalDate, zOptionalId, zOptionalNumber, zOptionalText, zText } from "@/lib/zod";
import type { UploadDto } from "@/lib/file-types";
import {
  CONTRACT_STATUS_VALUES,
  COST_CATEGORY_VALUES,
  COST_KIND_VALUES,
  COST_STATUS_VALUES,
  CURRENCY_VALUES,
  SHARE_METHOD_VALUES,
  type ContractStatus,
  type CostKind,
  type CostStatus,
  type Currency,
  type ShareMethod,
} from "./kinds";
import type { CurrencyTotals, FinanceIssue, PersonFinance } from "./rules";

const MAX = 9e15;
const whole = (v: number | null) => v === null || Number.isInteger(v);
const zAmount = () => zNumber(0, MAX).refine((v) => Number.isInteger(v), "مبلغ باید عدد صحیح باشد");

/** Contract form (create and edit): its centres with each centre's share, and its documents. */
export const contractSchema = z
  .object({
    number: zText(60),
    title: zText(200),
    provider: zText(200),
    startDate: zOptionalDate(),
    endDate: zOptionalDate(),
    totalAmount: zAmount(),
    currency: z.enum(CURRENCY_VALUES).default("IRR"),
    status: z.enum(CONTRACT_STATUS_VALUES).default("draft"),
    description: zOptionalText(4000),
    centers: z
      .array(z.object({ centerId: zId(), amount: zAmount(), basis: zOptionalText(500) }))
      .max(100)
      .default([]),
    files: z.array(z.object({ uploadId: zId() })).max(20).default([]),
  })
  .superRefine((v, ctx) => {
    if (v.startDate && v.endDate && v.endDate < v.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "تاریخ پایان نمی‌تواند پیش از شروع باشد" });
    }
    const seen = new Set<string>();
    v.centers.forEach((c, i) => {
      if (seen.has(c.centerId)) {
        ctx.addIssue({ code: "custom", path: ["centers", i, "centerId"], message: "این کانون تکراری است" });
      }
      seen.add(c.centerId);
      if (v.centers.length > 1 && !c.basis) {
        ctx.addIssue({
          code: "custom",
          path: ["centers", i, "basis"],
          message: "قرارداد چند کانون را پوشش می‌دهد؛ مبنای سهم این کانون را بنویسید",
        });
      }
    });
    const sum = v.centers.reduce((n, c) => n + c.amount, 0);
    if (sum > v.totalAmount) {
      ctx.addIssue({ code: "custom", path: ["centers"], message: "جمع سهم کانون‌ها از مبلغ کل قرارداد بیشتر است" });
    }
  });
export type ContractInput = z.input<typeof contractSchema>;
export type ContractValues = z.output<typeof contractSchema>;

/** Cost form: a direct cost names one candidate; a shared one lists who bears it and how. */
export const costSchema = z
  .object({
    centerId: zId(),
    contractId: zOptionalId(),
    kind: z.enum(COST_KIND_VALUES, { error: "نوع هزینه را انتخاب کنید" }),
    category: z.enum(COST_CATEGORY_VALUES, { error: "دسته‌ی هزینه را انتخاب کنید" }),
    title: zText(200),
    amount: zAmount(),
    currency: z.enum(CURRENCY_VALUES).default("IRR"),
    incurredOn: zOptionalDate(),
    candidateId: zOptionalId(),
    method: z.preprocess((v) => (v === "" ? null : v), z.enum(SHARE_METHOD_VALUES).nullable().default(null)),
    shares: z
      .array(
        z.object({
          candidateId: zId(),
          amount: zOptionalNumber(0, MAX).refine(whole, "مبلغ باید عدد صحیح باشد"),
        }),
      )
      .max(500)
      .default([]),
    status: z.enum(COST_STATUS_VALUES).default("active"),
    voidReason: zOptionalText(1000),
    note: zOptionalText(2000),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "direct" && !v.candidateId) {
      ctx.addIssue({ code: "custom", path: ["candidateId"], message: "هزینه‌ی مستقیم مال کدام فرد است؟" });
    }
    if (v.kind === "shared") {
      if (!v.method) ctx.addIssue({ code: "custom", path: ["method"], message: "روش تخصیص را انتخاب کنید" });
      if (!v.shares.length) {
        ctx.addIssue({ code: "custom", path: ["shares"], message: "دست‌کم یک فرد برای تقسیم هزینه انتخاب کنید" });
      }
      const seen = new Set<string>();
      v.shares.forEach((s, i) => {
        if (seen.has(s.candidateId)) {
          ctx.addIssue({ code: "custom", path: ["shares", i, "candidateId"], message: "این فرد تکراری است" });
        }
        seen.add(s.candidateId);
        if (v.method === "manual" && s.amount === null) {
          ctx.addIssue({ code: "custom", path: ["shares", i, "amount"], message: "مبلغ سهم این فرد را بنویسید" });
        }
      });
      if (v.method === "manual") {
        const sum = v.shares.reduce((n, s) => n + (s.amount ?? 0), 0);
        if (sum !== v.amount) {
          ctx.addIssue({
            code: "custom",
            path: ["shares"],
            message: "جمع سهم‌های دستی باید دقیقاً برابر مبلغ هزینه باشد",
          });
        }
      }
    }
    if (v.status === "void" && !v.voidReason) {
      ctx.addIssue({ code: "custom", path: ["voidReason"], message: "علت ابطال را بنویسید" });
    }
  });
export type CostInputForm = z.input<typeof costSchema>;
export type CostValues = z.output<typeof costSchema>;

export type ContractDto = {
  id: string;
  number: string;
  title: string;
  provider: string;
  startDate: string | null;
  endDate: string | null;
  totalAmount: number;
  currency: Currency;
  currencyLabel: string;
  status: ContractStatus;
  statusLabel: string;
  description: string | null;
  centers: { centerId: string; code: string; title: string; amount: number; basis: string | null }[];
  /** Total amount − the centres' shares. */
  unallocated: number;
  files: UploadDto[];
  costCount: number;
  createdAt: string;
  updatedAt: string;
};

export type CostDto = {
  id: string;
  centerId: string;
  contractId: string | null;
  contractNumber: string | null;
  kind: CostKind;
  kindLabel: string;
  category: string;
  categoryLabel: string;
  title: string;
  amount: number;
  currency: Currency;
  incurredOn: string | null;
  candidateId: string | null;
  candidateName: string | null;
  method: ShareMethod | null;
  methodLabel: string | null;
  shares: { candidateId: string; fullName: string; amount: number | null; computed: number; basis: string }[];
  status: CostStatus;
  statusLabel: string;
  voidReason: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

/** The finance panel of a centre page (D-1405): everything computed from the rows above. */
export type CentreFinanceDto = {
  contracts: (Pick<ContractDto, "id" | "number" | "title" | "provider" | "status" | "statusLabel" | "currency" | "totalAmount"> & {
    share: number;
    basis: string | null;
  })[];
  costs: CostDto[];
  candidates: number;
  totals: CurrencyTotals[];
  people: PersonFinance[];
  issues: FinanceIssue[];
};
