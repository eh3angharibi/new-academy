/**
 * Data of the DEMO-2026-11 presentation scenario (docs/demo-2026-11.md). Everything here is demo
 * data: «داده‌ی نمایشی است و مبنای تصمیم واقعی نیست». Scores are 0..100 consensus targets; raw
 * ratings are spread ±2 around them so the consensus (rounded raw mean) lands exactly on them.
 */
export const P = "DEMO-2026-11";
export const LID = `${P}:`;
export const NOTE = "داده‌ی نمایشی است و مبنای تصمیم واقعی نیست";

/** Real catalogue families (D-1501): «منابع انسانی» of the brief is «توسعه منابع انسانی». */
export const HR = "توسعه منابع انسانی";
export const FIN = "مالی";

export type PersonKey = "ehsan" | "mehdi" | "saeed" | "hanieh" | "parisa" | "rouhollah" | "moradian" | "naderian";
export const PEOPLE: { key: PersonKey; first: string; last: string; family: typeof HR | typeof FIN; seat: string; age: number }[] = [
  { key: "ehsan", first: "احسان", last: "غریبی", family: HR, seat: "کارشناس منابع انسانی", age: 34 },
  { key: "mehdi", first: "مهدی", last: "فرهادی", family: HR, seat: "رئیس امور کارکنان", age: 41 },
  { key: "saeed", first: "سعید", last: "نجاری", family: FIN, seat: "کارشناس مالی", age: 33 },
  { key: "hanieh", first: "هانیه", last: "اسکندری", family: FIN, seat: "کارشناس مالی", age: 30 },
  { key: "parisa", first: "پریسا", last: "محمدی", family: HR, seat: "کارشناس منابع انسانی", age: 29 },
  { key: "rouhollah", first: "روح‌الله", last: "کاظمی", family: HR, seat: "رئیس امور کارکنان", age: 44 },
  { key: "moradian", first: "محمد", last: "مرادیان", family: HR, seat: "کارشناس منابع انسانی", age: 38 },
  { key: "naderian", first: "محمد", last: "نادریان", family: HR, seat: "کارشناس منابع انسانی", age: 36 },
];

/** Demo-only competencies (the real catalogue has no psychological ones yet). */
export const DEMO_COMPS = [
  { key: "cognitive", name: `${P} — ارزیابی شناختی (نمایشی)`, category: "psychological", scoring: "scored" },
  { key: "gate", name: `${P} — سلامت روان (نمایشی)`, category: "psychological", scoring: "gate" },
] as const;

/** A model item: a real catalogue title (or a DEMO_COMPS key) with its expected score. */
type Item = { title?: string; demo?: (typeof DEMO_COMPS)[number]["key"]; expected: number | null };
export type ModelDef = { key: string; name: string; program: string; family: string; level: number; target: string; items: Item[] };

const AM = "کانون انتصابات مدیریتی";
const CH1 = "طرح استعدادیابی چمران ۱";
const psych: Item[] = [{ demo: "cognitive", expected: 60 }, { demo: "gate", expected: null }];

export const MODELS: ModelDef[] = [
  {
    key: "am-hr", program: AM, family: HR, level: 2, target: "مدیر منابع انسانی",
    name: `${P} — مدل نمایشی منابع انسانی (میانی) · کانون انتصابات`,
    items: [
      { title: "مدیریت روابط کارکنان و مذاکره", expected: 70 },
      { title: "مدیریت جبران خدمات", expected: 70 },
      { title: "مدیریت عملکرد و ارزیابی شایستگی", expected: 70 },
      { title: "مدیریت جذب، نگهداشت و توسعه سرمایه انسانی", expected: 70 },
      { title: "رهبری تغییر", expected: 65 },
      { title: "نتیجه‌گرایی", expected: 65 },
      { title: "تصمیم‌گیری مبتنی بر داده", expected: 65 },
      ...psych,
    ],
  },
  {
    key: "ch1-hr", program: CH1, family: HR, level: 3, target: "رئیس امور کارکنان",
    name: `${P} — مدل نمایشی منابع انسانی (پایه) · چمران ۱`,
    items: [
      { title: "مدیریت روابط کارکنان و مذاکره", expected: 65 },
      { title: "مدیریت جبران خدمات", expected: 65 },
      { title: "مدیریت توسعه HR", expected: 65 },
      { title: "تاب‌آوری", expected: 65 },
      { title: "نتیجه‌گرایی", expected: 65 },
      ...psych,
    ],
  },
  {
    key: "ch1-fin", program: CH1, family: FIN, level: 3, target: "رئیس حسابداری",
    name: `${P} — مدل نمایشی مالی (پایه) · چمران ۱`,
    items: [
      { title: "تحلیل مالی و حسابداری پیشرفته", expected: 65 },
      { title: "مدل‌سازی مالی و ارزیابی پروژه", expected: 65 },
      { title: "مدیریت ریسک مالی و پوشش", expected: 65 },
      { title: "برنامه‌ریزی مالی و ساختاردهی سرمایه", expected: 65 },
      { title: "تاب‌آوری", expected: 65 },
      { title: "نتیجه‌گرایی", expected: 65 },
      ...psych,
    ],
  },
];

/**
 * Centres, in finalization order: the Chamran centres are finalized first, so احسان's appointment
 * centre result is his latest finalized basis for the gap engine (D-913).
 */
export const CENTRES = [
  { key: "ch1-hr", model: "ch1-hr", code: `${P}-CH1-HR`, title: `${P} — کانون چمران ۱، گروه منابع انسانی (نمایشی)`, start: "1405/07/05", end: "1405/07/06",
    people: ["ehsan", "mehdi", "parisa"] as PersonKey[] },
  { key: "ch1-fin", model: "ch1-fin", code: `${P}-CH1-FIN`, title: `${P} — کانون چمران ۱، گروه مالی (نمایشی)`, start: "1405/07/12", end: "1405/07/13",
    people: ["saeed", "hanieh"] as PersonKey[] },
  { key: "am", model: "am-hr", code: `${P}-AM`, title: `${P} — کانون انتصابات مدیریتی (نمایشی)`, start: "1405/08/10", end: "1405/08/11",
    people: ["ehsan", "mehdi", "rouhollah", "moradian", "naderian"] as PersonKey[] },
];

/** Consensus targets per centre × person, in the order of the centre model's scored items. */
export const SCORES: Record<string, Partial<Record<PersonKey, number[]>>> = {
  // relations, compensation, performance, talent, change, results, data, cognitive
  am: {
    ehsan: [45, 40, 48, 72, 70, 66, 68, 62], // three gaps > 20 → courses (D-918)
    mehdi: [75, 70, 68, 74, 72, 70, 75, 70],
    rouhollah: [82, 78, 80, 84, 80, 78, 82, 76], // «تأیید برای انتصاب» → certificate
    moradian: [50, 55, 52, 58, 60, 55, 58, 50], // «نیازمند توسعه»
    naderian: [48, 52, 55, 50, 58, 60, 52, 55], // «نیازمند توسعه»
  },
  // relations, compensation, HR development, resilience, results, cognitive
  "ch1-hr": {
    ehsan: [55, 50, 65, 70, 72, 60],
    mehdi: [80, 78, 82, 76, 80, 75],
    parisa: [68, 72, 70, 74, 66, 64],
  },
  // fin. analysis, modelling, fin. risk, capital planning, resilience, results, cognitive
  "ch1-fin": {
    saeed: [74, 70, 66, 72, 70, 68, 65],
    hanieh: [62, 58, 66, 60, 64, 70, 72],
  },
};

/**
 * Demo course catalogue. The first three target احسان's appointment-centre gaps (audience HR ×
 * level 2 = the centre's target seat, D-914; level 4 = his current seat, for the learning path).
 * `origin`/`quarter`/`people`/`budget` are the course's row in the 1405 annual plan.
 */
export const COURSES = [
  { key: "relations", code: `${P}-L01`, title: `${P} — مذاکره و مدیریت روابط کارکنان (حضوری)`, delivery: "in_person", learningType: "interactive",
    hours: 8, family: "hr", levels: [2, 4], target: "مدیریت روابط کارکنان و مذاکره", targetScore: 65,
    origin: "gap", quarter: 3, people: 20, budget: 240_000_000 },
  { key: "compensation", code: `${P}-L02`, title: `${P} — طراحی نظام جبران خدمات (آفلاین، اسپات‌پلیر)`, delivery: "offline", learningType: "formal",
    hours: 6, family: "hr", levels: [2, 4], target: "مدیریت جبران خدمات", targetScore: 65,
    origin: "gap", quarter: 3, people: 30, budget: 120_000_000 },
  { key: "performance", code: `${P}-L03`, title: `${P} — مدیریت عملکرد و ارزیابی شایستگی (آنلاین)`, delivery: "online", learningType: "formal",
    hours: 6, family: "hr", levels: [2, 4], target: "مدیریت عملکرد و ارزیابی شایستگی", targetScore: 65,
    origin: "gap", quarter: 4, people: 25, budget: 150_000_000 },
  { key: "statements", code: `${P}-L04`, title: `${P} — تحلیل پیشرفته‌ی صورت‌های مالی (حضوری)`, delivery: "in_person", learningType: "formal",
    hours: 12, family: "fin", levels: [3, 4], target: "تحلیل مالی و حسابداری پیشرفته", targetScore: 75,
    origin: "path", quarter: 3, people: 15, budget: 280_000_000 },
  { key: "modelling", code: `${P}-L05`, title: `${P} — مدل‌سازی مالی و ارزیابی پروژه (ترکیبی)`, delivery: "blended", learningType: "interactive",
    hours: 10, family: "fin", levels: [3, 4], target: "مدل‌سازی مالی و ارزیابی پروژه", targetScore: 75,
    origin: "path", quarter: 4, people: 15, budget: 200_000_000 },
  { key: "leadership", code: `${P}-L06`, title: `${P} — کوچینگ رهبری تغییر (تجربی)`, delivery: "in_person", learningType: "experiential",
    hours: 16, family: "hr", levels: [2, 3], target: "رهبری تغییر", targetScore: 80,
    origin: "mandatory", quarter: 4, people: 12, budget: 400_000_000 },
] as const;

/** Learning paths by current seat (family × level) — courses in stages (D-908). */
export const PATHS = [
  { key: "hr-expert", name: `${P} — مسیر یادگیری کارشناسان منابع انسانی (نمایشی)`, family: "hr", level: 4,
    steps: [["relations", 1, true], ["compensation", 2, true], ["performance", 3, false]] as const },
  { key: "fin-expert", name: `${P} — مسیر یادگیری کارشناسان مالی (نمایشی)`, family: "fin", level: 4,
    steps: [["statements", 1, true], ["modelling", 2, true]] as const },
] as const;

/** Recommendation from the final score — the demo's own rule; in reality the integration session decides. */
export const recommendationFor = (f: number) => (f >= 75 ? "appoint" : f >= 65 ? "conditional" : f >= 50 ? "develop" : "reject");
