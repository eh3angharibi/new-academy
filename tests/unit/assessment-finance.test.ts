import { describe, expect, it } from "vitest";
import { centreFinance, equalSplit, sharesOf, type CostInput } from "@/modules/assessment-finance/rules";
import { contractSchema, costSchema } from "@/modules/assessment-finance/schema";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const label = (c: string) => (c === "IRR" ? "ریال" : c);
const cost = (over: Partial<CostInput>): CostInput => ({
  id: id(9),
  title: "هزینه",
  kind: "shared",
  category: "venue",
  amount: 100,
  currency: "IRR",
  status: "active",
  method: "equal",
  candidateId: null,
  contractId: null,
  shares: [],
  ...over,
});

describe("equal split (D-1404)", () => {
  it("adds up exactly; the remainder goes to the first rows", () => {
    const s = equalSplit(100, ["a", "b", "c"]);
    expect([...s.values()]).toEqual([34, 33, 33]);
    expect([...s.values()].reduce((n, v) => n + v, 0)).toBe(100);
    expect([...equalSplit(90, ["a", "b", "c"]).values()]).toEqual([30, 30, 30]);
    expect(equalSplit(100, []).size).toBe(0);
  });
});

describe("shares of a cost", () => {
  it("direct → its candidate; manual → stored amounts; void → nothing", () => {
    expect(sharesOf(cost({ kind: "direct", method: null, candidateId: "a", amount: 50 }))).toMatchObject([
      { candidateId: "a", amount: 50 },
    ]);
    const manual = sharesOf(cost({ method: "manual", shares: [{ candidateId: "a", amount: 70 }, { candidateId: "b", amount: 30 }] }));
    expect(manual.map((s) => s.amount)).toEqual([70, 30]);
    expect(manual[0]!.basis).toContain("دستی");
    expect(sharesOf(cost({ status: "void", shares: [{ candidateId: "a", amount: null }] }))).toEqual([]);
  });

  it("states the equal-split basis, including the remainder", () => {
    const [first] = sharesOf(cost({ shares: ["a", "b", "c"].map((c) => ({ candidateId: c, amount: null })) }));
    expect(first!.basis).toContain("تقسیم مساوی");
    expect(first!.basis).toContain("باقیمانده");
  });
});

describe("centre finance (D-1405)", () => {
  const candidates = ["a", "b", "c"].map((c) => ({ id: c, fullName: c.toUpperCase(), status: "finalized" }));
  const contracts = [{ id: "k", number: "K-1", title: "قرارداد", status: "active", currency: "IRR", totalAmount: 1000, share: 400 }];

  it("splits direct and shared costs per person and shows the contract difference", () => {
    const f = centreFinance({
      contracts,
      candidates,
      currencyLabel: label,
      costs: [
        cost({ id: id(1), kind: "direct", method: null, candidateId: "a", amount: 60, contractId: "k" }),
        cost({ id: id(2), amount: 300, contractId: "k", shares: candidates.map((c) => ({ candidateId: c.id, amount: null })) }),
        cost({ id: id(3), amount: 999, status: "void", contractId: "k", shares: [{ candidateId: "a", amount: null }] }),
      ],
    });
    expect(f.totals).toEqual([
      { currency: "IRR", contractShare: 400, costs: 360, direct: 60, shared: 300, allocated: 360, difference: 40 },
    ]);
    expect(f.people.find((p) => p.candidateId === "a")!.totals).toEqual([{ currency: "IRR", direct: 60, shared: 100, total: 160 }]);
    expect(f.people.find((p) => p.candidateId === "b")!.totals[0]!.total).toBe(100);
    expect(f.issues.some((i) => i.message.includes("کمتر از سهم قرارداد"))).toBe(true);
  });

  it("ignores cancelled contracts, flags costs without a contract and never mixes currencies", () => {
    const f = centreFinance({
      contracts: [{ ...contracts[0]!, status: "cancelled" }],
      candidates,
      currencyLabel: label,
      costs: [
        cost({ kind: "direct", method: null, candidateId: "a", amount: 10 }),
        cost({ id: id(2), kind: "direct", method: null, candidateId: "b", amount: 5, currency: "USD" }),
      ],
    });
    expect(f.totals.map((t) => [t.currency, t.contractShare, t.costs])).toEqual([
      ["IRR", 0, 10],
      ["USD", 0, 5],
    ]);
    expect(f.issues.some((i) => i.level === "info" && i.message.includes("به قراردادی وصل نیست"))).toBe(true);
  });

  it("reports a manual split that does not reach the whole cost", () => {
    const f = centreFinance({
      contracts: [],
      candidates,
      currencyLabel: label,
      costs: [cost({ method: "manual", amount: 100, shares: [{ candidateId: "a", amount: 60 }] })],
    });
    expect(f.totals[0]!.allocated).toBe(60);
    expect(f.issues.some((i) => i.message.includes("فقط"))).toBe(true);
  });
});

describe("finance forms", () => {
  const base = { number: "K-1", title: "ت", provider: "پ", totalAmount: 100, centers: [] };

  it("contract: shares ≤ total; several centres need a basis", () => {
    expect(contractSchema.safeParse({ ...base, centers: [{ centerId: id(1), amount: 100 }] }).success).toBe(true);
    expect(contractSchema.safeParse({ ...base, centers: [{ centerId: id(1), amount: 101 }] }).success).toBe(false);
    const two = { ...base, centers: [{ centerId: id(1), amount: 50 }, { centerId: id(2), amount: 50, basis: "نیم" }] };
    expect(contractSchema.safeParse(two).success).toBe(false);
    two.centers[0] = { centerId: id(1), amount: 50, basis: "نیم" } as never;
    expect(contractSchema.safeParse(two).success).toBe(true);
  });

  it("cost: direct needs a person; manual shares must equal the amount; void needs a reason", () => {
    const c = { centerId: id(1), kind: "direct", category: "venue", title: "ت", amount: 100 };
    expect(costSchema.safeParse(c).success).toBe(false);
    expect(costSchema.safeParse({ ...c, candidateId: id(2) }).success).toBe(true);
    const shared = { ...c, kind: "shared", method: "manual", shares: [{ candidateId: id(2), amount: 40 }, { candidateId: id(3), amount: 50 }] };
    expect(costSchema.safeParse(shared).success).toBe(false);
    shared.shares[1] = { candidateId: id(3), amount: 60 };
    expect(costSchema.safeParse(shared).success).toBe(true);
    expect(costSchema.safeParse({ ...shared, status: "void" }).success).toBe(false);
    expect(costSchema.safeParse({ ...c, amount: 10.5, candidateId: id(2) }).success).toBe(false);
  });
});
