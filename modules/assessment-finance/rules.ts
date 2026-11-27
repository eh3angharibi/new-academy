/**
 * Pure arithmetic of centre finance (D-1403..D-1405). Client-safe and unit-tested
 * (tests/unit/assessment-finance.test.ts): the service loads rows, this computes every total from
 * them — no total is stored, so totals can never disagree with their details.
 */
import { formatNumberFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import type { CostKind, ShareMethod } from "./kinds";

export type CostInput = {
  id: string;
  title: string;
  kind: CostKind;
  category: string;
  amount: number;
  currency: string;
  status: string;
  method: ShareMethod | null;
  candidateId: string | null;
  contractId: string | null;
  shares: readonly { candidateId: string; amount: number | null }[];
};

/** One candidate's part of one cost, with the basis it was computed on. */
export type ShareLine = {
  costId: string;
  title: string;
  kind: CostKind;
  category: string;
  method: ShareMethod | null;
  currency: string;
  /** The whole cost, for tracing the share back to it. */
  costAmount: number;
  amount: number;
  basis: string;
};

/**
 * Equal split of a whole amount among `ids` (in the given order): everyone gets ⌊amount ÷ n⌋ and
 * the remainder goes one unit each to the first rows, so the shares always add up exactly.
 */
export function equalSplit(amount: number, ids: readonly string[]): Map<string, number> {
  const out = new Map<string, number>();
  if (!ids.length) return out;
  const base = Math.floor(amount / ids.length);
  const rest = amount - base * ids.length;
  ids.forEach((id, i) => out.set(id, base + (i < rest ? 1 : 0)));
  return out;
}

/** Shares of one cost per candidate (a void cost has none). */
export function sharesOf(c: CostInput): (ShareLine & { candidateId: string })[] {
  if (c.status === "void") return [];
  const line = (candidateId: string, amount: number, basis: string) => ({
    candidateId,
    costId: c.id,
    title: c.title,
    kind: c.kind,
    category: c.category,
    method: c.method,
    currency: c.currency,
    costAmount: c.amount,
    amount,
    basis,
  });
  if (c.kind === "direct") return c.candidateId ? [line(c.candidateId, c.amount, "هزینه‌ی مستقیم همین فرد")] : [];
  if (c.method === "manual") {
    return c.shares.map((s) => line(s.candidateId, s.amount ?? 0, "مبلغ دستیِ تأییدشده"));
  }
  const ids = c.shares.map((s) => s.candidateId);
  const split = equalSplit(c.amount, ids);
  const rest = c.amount - Math.floor(c.amount / Math.max(ids.length, 1)) * ids.length;
  const basis =
    `تقسیم مساوی: ${formatNumberFa(c.amount)} ÷ ${toPersianDigits(ids.length)} نفر` +
    (rest ? ` (باقیمانده‌ی ${toPersianDigits(rest)} واحد به ${toPersianDigits(rest)} ردیف اول)` : "");
  return ids.map((id) => line(id, split.get(id)!, basis));
}

export type ContractShareInput = {
  id: string;
  number: string;
  title: string;
  status: string;
  currency: string;
  totalAmount: number;
  /** The part of the contract attributed to this centre. */
  share: number;
};

export type CurrencyTotals = {
  currency: string;
  /** Sum of the contract shares attributed to the centre (cancelled contracts excluded). */
  contractShare: number;
  /** Active costs of the centre. */
  costs: number;
  direct: number;
  shared: number;
  /** What reached candidates (direct + their shares of shared costs). */
  allocated: number;
  /** contractShare − costs; ≠ 0 is shown, never corrected (D-1405). */
  difference: number;
};

export type PersonFinance = {
  candidateId: string;
  fullName: string;
  status: string;
  totals: { currency: string; direct: number; shared: number; total: number }[];
  lines: ShareLine[];
};

export type FinanceIssue = { level: "warning" | "info"; message: string };

const money = (n: number, currency: string, label: (c: string) => string) =>
  `${formatNumberFa(n)} ${label(currency)}`;

/** Totals per currency, each candidate's cost with its lines, and every mismatch worth a look. */
export function centreFinance(input: {
  contracts: readonly ContractShareInput[];
  costs: readonly CostInput[];
  candidates: readonly { id: string; fullName: string; status: string }[];
  currencyLabel: (code: string) => string;
}): { totals: CurrencyTotals[]; people: PersonFinance[]; issues: FinanceIssue[] } {
  const totals = new Map<string, CurrencyTotals>();
  const t = (currency: string) => {
    let row = totals.get(currency);
    if (!row) {
      row = { currency, contractShare: 0, costs: 0, direct: 0, shared: 0, allocated: 0, difference: 0 };
      totals.set(currency, row);
    }
    return row;
  };
  const issues: FinanceIssue[] = [];
  for (const k of input.contracts) if (k.status !== "cancelled") t(k.currency).contractShare += k.share;

  const lines = new Map<string, ShareLine[]>();
  for (const c of input.costs) {
    if (c.status === "void") continue;
    const row = t(c.currency);
    row.costs += c.amount;
    const shares = sharesOf(c);
    for (const s of shares) {
      const { candidateId, ...l } = s;
      lines.set(candidateId, [...(lines.get(candidateId) ?? []), l]);
      row.allocated += s.amount;
      if (c.kind === "direct") row.direct += s.amount;
      else row.shared += s.amount;
    }
    const reached = shares.reduce((n, s) => n + s.amount, 0);
    if (reached !== c.amount) {
      issues.push({
        level: "warning",
        message: `از «${c.title}» (${money(c.amount, c.currency, input.currencyLabel)}) فقط ${money(reached, c.currency, input.currencyLabel)} به افراد رسیده است`,
      });
    }
    const contract = c.contractId ? input.contracts.find((k) => k.id === c.contractId) : null;
    if (contract && contract.currency !== c.currency) {
      issues.push({ level: "warning", message: `واحد پول «${c.title}» با قرارداد ${contract.number} یکی نیست` });
    }
  }
  const unlinked = input.costs.filter((c) => c.status !== "void" && !c.contractId);
  if (unlinked.length) {
    issues.push({
      level: "info",
      message: `${toPersianDigits(unlinked.length)} هزینه به قراردادی وصل نیست: ${unlinked.map((c) => c.title).join("، ")}`,
    });
  }
  for (const row of totals.values()) {
    row.difference = row.contractShare - row.costs;
    if (row.difference !== 0) {
      issues.push({
        level: "warning",
        message:
          row.difference > 0
            ? `هزینه‌های ثبت‌شده ${money(row.difference, row.currency, input.currencyLabel)} کمتر از سهم قرارداد این کانون است`
            : `هزینه‌های ثبت‌شده ${money(-row.difference, row.currency, input.currencyLabel)} بیشتر از سهم قرارداد این کانون است`,
      });
    }
  }

  const people = input.candidates.map((p) => {
    const mine = lines.get(p.id) ?? [];
    const by = new Map<string, { currency: string; direct: number; shared: number; total: number }>();
    for (const l of mine) {
      const r = by.get(l.currency) ?? { currency: l.currency, direct: 0, shared: 0, total: 0 };
      if (l.kind === "direct") r.direct += l.amount;
      else r.shared += l.amount;
      r.total += l.amount;
      by.set(l.currency, r);
    }
    return { candidateId: p.id, fullName: p.fullName, status: p.status, totals: [...by.values()], lines: mine };
  });
  return { totals: [...totals.values()], people, issues };
}
