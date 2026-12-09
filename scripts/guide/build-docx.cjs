/**
 * Builds the users' guide (docs/guide/*.md) into one right-to-left Word file.
 *
 *   node scripts/guide/build-docx.cjs [out.docx]
 *
 * Understands only the Markdown the guide uses: #/##/### headings, paragraphs, "- " and "1. " lists
 * (one nesting level), tables, "> " notes, images, "---" and inline **bold** / `code`.
 * An image that does not exist yet becomes a dashed placeholder box with its caption.
 * The `docx` package is not a project dependency: set DOCX_MODULE to its folder if it is installed elsewhere.
 */
const fs = require("node:fs");
const path = require("node:path");
const {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} = require(process.env.DOCX_MODULE || "docx");

const ROOT = path.resolve(__dirname, "../..");
const GUIDE = path.join(ROOT, "docs/guide");
const PARTS = ["00-intro.md", "01-staff.md", "02-assessor.md", "03-admin.md", "04-system.md"];
const OUT = path.resolve(process.argv[2] || path.join(GUIDE, "راهنمای-کاربران.docx"));

const FONT = "Tahoma";
const SIZE = 21; // half-points → 10.5pt
const PAGE_W = 11906; // A4, DXA
const MARGIN = 1134; // 2 cm
const TEXT_W = PAGE_W - 2 * MARGIN;
const PRIMARY = "1F4E79";
const LTR = /^[\x20-\x7E]+$/;

// ---------- inline text ----------

/** `**bold**` and `code` → runs; Latin-only code runs are left-to-right. */
function runs(text, base = {}) {
  const out = [];
  for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)) {
    if (!part) continue;
    if (part.startsWith("**")) out.push(new TextRun({ ...base, text: part.slice(2, -2), bold: true, rightToLeft: true }));
    else if (part.startsWith("`")) {
      const t = part.slice(1, -1);
      out.push(new TextRun({ ...base, text: t, rightToLeft: !LTR.test(t), font: LTR.test(t) ? "Consolas" : FONT }));
    } else out.push(new TextRun({ ...base, text: part, rightToLeft: true }));
  }
  return out;
}

const para = (text, opts = {}) =>
  new Paragraph({ bidirectional: true, children: runs(text, opts.run), ...opts.p });

// ---------- blocks ----------

const cellBorder = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const borders = { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder };

function table(lines) {
  const rows = lines
    .filter((l) => !/^\|\s*-/.test(l))
    .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
  const cols = rows[0].length;
  const widths = Array.from({ length: cols }, () => Math.floor(TEXT_W / cols));
  widths[0] += TEXT_W - widths.reduce((a, b) => a + b, 0);
  return new Table({
    visuallyRightToLeft: true,
    width: { size: TEXT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: rows.map(
      (r, i) =>
        new TableRow({
          tableHeader: i === 0,
          cantSplit: true,
          children: r.map(
            (c, j) =>
              new TableCell({
                borders,
                width: { size: widths[j], type: WidthType.DXA },
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                shading: i === 0 ? { type: ShadingType.CLEAR, color: "auto", fill: "DCE6F1" } : undefined,
                children: [para(c, { run: i === 0 ? { bold: true } : {} })],
              }),
          ),
        }),
    ),
  });
}

function note(lines) {
  const text = lines.map((l) => l.replace(/^>\s?/, "")).join(" ").trim();
  const warn = text.startsWith("**توجه");
  return new Paragraph({
    bidirectional: true,
    children: runs(text),
    spacing: { before: 120, after: 120 },
    indent: { start: 200, end: 200 },
    shading: { type: ShadingType.CLEAR, color: "auto", fill: warn ? "FDF2E2" : "EAF2FB" },
    border: { right: { style: BorderStyle.SINGLE, size: 18, color: warn ? "E69A28" : PRIMARY, space: 8 } },
  });
}

/** Image if it exists (scaled to the text width), otherwise a placeholder box. */
function image(alt, src) {
  const file = path.join(GUIDE, src);
  const caption = para(alt, {
    p: { alignment: AlignmentType.CENTER, spacing: { after: 200 } },
    run: { size: 18, color: "595959", italics: true },
  });
  if (!fs.existsSync(file)) {
    return [
      new Paragraph({
        bidirectional: true,
        alignment: AlignmentType.CENTER,
        spacing: { before: 120 },
        border: Object.fromEntries(
          ["top", "bottom", "left", "right"].map((k) => [k, { style: BorderStyle.DASHED, size: 6, color: "A6A6A6", space: 12 }]),
        ),
        children: [new TextRun({ text: `[جای تصویر: ${alt}]`, rightToLeft: true, color: "808080" })],
      }),
      caption,
    ];
  }
  const buf = fs.readFileSync(file);
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  const maxW = 600; // px at 96 dpi ≈ text width
  const scale = Math.min(1, maxW / w);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120 },
      keepNext: true,
      children: [new ImageRun({ type: "png", data: buf, transformation: { width: w * scale, height: h * scale } })],
    }),
    caption,
  ];
}

function parse(md) {
  const out = [];
  const lines = md.replace(/\r/g, "").split("\n");
  for (let i = 0; i < lines.length; ) {
    const l = lines[i];
    const grab = (re) => {
      const acc = [];
      while (i < lines.length && re.test(lines[i])) acc.push(lines[i++]);
      return acc;
    };
    let m;
    if (!l.trim()) i++;
    else if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) {
      const level = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][m[1].length - 1];
      if (m[1].length === 1 && firstH1Done++) out.push(new Paragraph({ children: [new PageBreak()] }));
      out.push(new Paragraph({ heading: level, bidirectional: true, children: runs(m[2]) }));
      i++;
    } else if (/^---\s*$/.test(l)) {
      out.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "D9D9D9", space: 4 } } }));
      i++;
    } else if (l.startsWith("|")) out.push(table(grab(/^\|/)));
    else if (l.startsWith(">")) out.push(note(grab(/^>/)));
    else if ((m = /^!\[([^\]]*)\]\(([^)]+)\)/.exec(l))) {
      out.push(...image(m[1], m[2]));
      i++;
    } else if (/^(\d+\.|-)\s/.test(l)) {
      for (const item of grab(/^(\s*)(\d+\.|-)\s|^\s{3,}\S/)) {
        const lm = /^(\s*)(\d+\.|-)\s+(.*)$/.exec(item);
        if (!lm) {
          out.push(para(item.trim(), { p: { indent: { start: 720 } } }));
          continue;
        }
        const nested = lm[1].length > 0;
        const ordered = lm[2] !== "-";
        out.push(
          new Paragraph({
            bidirectional: true,
            numbering: ordered ? { reference: `num-${listId}`, level: 0 } : { reference: "bullets", level: nested ? 1 : 0 },
            children: runs(lm[3]),
            spacing: { after: 60 },
          }),
        );
      }
      listId++;
    } else {
      out.push(para(grab(/^(?!\s*$|#|\||>|!\[|---|\d+\.\s|-\s)/).join(" "), { p: { spacing: { after: 120 } } }));
    }
  }
  return out;
}

let listId = 0;
let firstH1Done = 0;
const body = [];
for (const f of PARTS) {
  const file = path.join(GUIDE, f);
  if (fs.existsSync(file)) body.push(...parse(fs.readFileSync(file, "utf8")));
}

const heading = (size, color, before) => ({
  run: { font: FONT, size, bold: true, color, rightToLeft: true },
  paragraph: { spacing: { before, after: 120 }, keepNext: true, keepLines: true },
});

const cover = [
  new Paragraph({ spacing: { before: 3600 } }),
  para("مرکز رشد و توسعه مدیریت", {
    p: { alignment: AlignmentType.CENTER, spacing: { after: 240 } },
    run: { size: 40, bold: true, color: PRIMARY },
  }),
  para("کتابچه‌ی راهنمای کاربران سامانه", { p: { alignment: AlignmentType.CENTER, spacing: { after: 600 } }, run: { size: 32 } }),
  para("آموزش گام‌به‌گام برای کارکنان، ارزیاب‌ها، کارشناسان و راهبر سامانه", {
    p: { alignment: AlignmentType.CENTER },
    run: { size: 22, color: "595959" },
  }),
  new Paragraph({ children: [new PageBreak()] }),
  para("فهرست مطالب", { run: { size: 28, bold: true, color: PRIMARY }, p: { spacing: { after: 200 } } }),
  new TableOfContents("فهرست مطالب", { hyperlink: true, headingStyleRange: "1-2" }),
];

const numberingConfigs = Array.from({ length: listId + 1 }, (_, k) => ({
  reference: `num-${k}`,
  levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.START, style: { paragraph: { indent: { start: 720, hanging: 360 } } } }],
}));

const doc = new Document({
  creator: "مرکز رشد و توسعه مدیریت",
  title: "کتابچه‌ی راهنمای کاربران",
  features: { updateFields: true },
  styles: {
    default: {
      document: { run: { font: FONT, size: SIZE, rightToLeft: true }, paragraph: { spacing: { line: 300 } } },
      heading1: heading(34, PRIMARY, 0),
      heading2: heading(27, PRIMARY, 360),
      heading3: heading(23, "404040", 240),
    },
  },
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [
          { level: 0, format: LevelFormat.BULLET, text: "●", alignment: AlignmentType.START, style: { paragraph: { indent: { start: 720, hanging: 360 } } } },
          { level: 1, format: LevelFormat.BULLET, text: "○", alignment: AlignmentType.START, style: { paragraph: { indent: { start: 1440, hanging: 360 } } } },
        ],
      },
      ...numberingConfigs,
    ],
  },
  sections: [
    {
      properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
      footers: {
        default: new Footer({
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })],
        }),
      },
      children: [...cover, ...body],
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  console.log(`نوشته شد: ${OUT}`);
});
