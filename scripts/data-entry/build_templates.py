"""Builds the data-entry Excel templates (docs/data-entry, D-1202).

    node scripts/data-entry/dump-lists.mjs <lists.json>
    python scripts/data-entry/build_templates.py <lists.json> docs/data-entry      (needs openpyxl)

Pick-lists come from the dev DB dump; records named «DEMO-…» (demo scenario) are left out.
Fixed scales (categories, levels, kinds…) mirror the labels in modules/*/kinds.ts — keep in sync.
"""
import json, os, sys
from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.workbook.defined_name import DefinedName

ref = json.load(open(sys.argv[1], encoding="utf8"))
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)
ROWS = 3000
FONT = "Tahoma"
ROOT = "بنیاد مستضعفان انقلاب اسلامی"


def names(key):
    return [r["name"] for r in ref.get(key, []) if not r["name"].startswith("DEMO-")]


def vocab(kind):
    return [v["name"] for v in ref["vocab"] if v["kind"] == kind]


def unit_path(p):
    return p[len(ROOT) + 3:] if p.startswith(ROOT + " / ") else p


UNITS = [unit_path(u["path"]) for u in ref["units"]]
FAMILIES, ENTRY, SCALES = names("families"), names("entryPaths"), names("scales")
TITLES, COMPS, TOOLS, COURSES, CENTERS = (names(k) for k in ("titles", "competencies", "tools", "courses", "centers"))
YESNO = ["بله", "خیر"]
LEVELS = ["ارشد", "میانی", "پایه", "کارشناسی (غیرمدیریتی)"]  # modules/job-titles/levels.ts (1..4)
KINDS = ["هلدینگ / گروه", "شرکت / سازمان", "معاونت / بخش", "اداره / دپارتمان", "واحد / گروه کاری"]
CATS = ["عمومی", "تخصصی", "سازمانی", "روانشناختی", "بافتار سازمانی"]
SCORING = ["نمره‌دار", "دروازه (قبول/رد)", "توصیفی"]
METHODS = ["مصاحبه‌ی ساختاریافته", "مصاحبه‌ی نیمه‌ساختاریافته", "مصاحبه‌ی بدون ساختار", "پرسشنامه", "آزمون",
           "موردکاوی", "کارتابل", "ارائه‌ی شفاهی", "جستجوی اطلاعات", "بحث گروهی", "ایفای نقش", "سایر"]
FORMATS, DIFF = ["انفرادی", "تعاملی", "گروهی"], ["ساده", "چالشی"]
LTYPES = ["رسمی", "تجربی", "تعاملی", "بازخوردی"]
DELIVERY = ["حضوری", "آنلاین (زنده)", "آفلاین (اسپات‌پلیر)", "ترکیبی"]
EMPLOY = ["شاغل", "بیکار", "مرخصی / غیبت موقت", "بازنشسته", "سایر"]
DOMAINS, OPMODELS = ["کشوری", "بین‌المللی"], ["متمرکز", "غیرمتمرکز"]
CURRENCIES = ["ریال", "دلار آمریکا", "یورو"]  # modules/assessment-finance/kinds.ts
CONTRACT_STATUSES = ["پیش‌نویس", "منعقد / در حال اجرا", "تسویه‌شده", "فسخ‌شده", "لغوشده"]
COST_KINDS = ["هزینه‌ی مستقیم فرد", "هزینه‌ی مشترک کانون"]
COST_CATEGORIES = ["آزمون / ارزیابی اختصاصی", "حق‌الزحمه‌ی ارزیابان", "محل برگزاری", "خدمات اجرایی",
                   "پذیرایی و اسکان", "ابزار و لوازم", "سایر"]
SHARE_METHODS = ["تقسیم مساوی بین افراد انتخاب‌شده", "مبلغ دستیِ تأییدشده برای هر فرد"]

thin = Side(style="thin", color="BFBFBF")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
REQ_FILL, OPT_FILL = PatternFill("solid", fgColor="1F4E79"), PatternFill("solid", fgColor="5B9BD5")
PREFILL = PatternFill("solid", fgColor="FFF2CC")
TITLE_FONT = Font(name=FONT, bold=True, size=14, color="1F4E79")
WHITE, BODY = Font(name=FONT, bold=True, color="FFFFFF"), Font(name=FONT, size=10)


def col(h, req=False, w=18, lst=None, sheetref=None, text=False, note="", ex="", strict=True):
    return dict(h=h, req=req, w=w, lst=lst, sheetref=sheetref, text=text, note=note, ex=ex, strict=strict)


def levels_cols():
    return [col(f"سطح: {l}", w=14, lst=YESNO, ex="بله" if i < 2 else "",
                note="«بله» یعنی این سطح را شامل می‌شود؛ اگر هیچ سطحی «بله» نباشد = همه‌ی سطوح.")
            for i, l in enumerate(LEVELS)]


def level_flags(levels):
    return ["بله" if i + 1 in (levels or []) else "" for i in range(len(LEVELS))]


def own(sheet, letter):
    """List validation pointing at a column of another sheet in the same workbook."""
    return f"'{sheet}'!${letter}$2:${letter}${ROWS}"


def comp_col(**kw):
    return col("نام شایستگی", True, 34, lst=COMPS or None, strict=False,
               note="از فهرست شایستگی‌های سامانه؛ شایستگی تازه را اول در قالب ۰۳ تعریف کنید.", **kw)


class Book:
    def __init__(self, title, intro):
        self.wb = Workbook()
        self.guide = self.wb.active
        self.guide.title = "راهنما"
        self.guide.sheet_view.rightToLeft = True
        self.title, self.intro, self.lists, self.sheets = title, intro, {}, []

    def list_ref(self, name, values):
        self.lists.setdefault(name, values)
        i = list(self.lists).index(name) + 1
        return f"'فهرست‌ها'!${L(i)}$2:${L(i)}${len(self.lists[name]) + 1}"

    def sheet(self, name, purpose, cols, rows=()):
        ws = self.wb.create_sheet(name)
        ws.sheet_view.rightToLeft = True
        ws.freeze_panes = "A2"
        for i, c in enumerate(cols, 1):
            cell = ws.cell(1, i, c["h"] + (" *" if c["req"] else ""))
            cell.font, cell.fill, cell.border = WHITE, REQ_FILL if c["req"] else OPT_FILL, BORDER
            cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
            if c["note"]:
                cell.comment = Comment(c["note"], "راهنما", width=260, height=110)
            ws.column_dimensions[L(i)].width = c["w"]
            if c["text"]:
                ws.column_dimensions[L(i)].number_format = "@"
            src = c["sheetref"] or (self.list_ref(c["h"], c["lst"]) if c["lst"] else None)
            if src:
                name = f"Choices_{len(self.wb.defined_names) + 1}"
                self.wb.defined_names.add(DefinedName(name, attr_text=src))
                dv = DataValidation(type="list", formula1=name, allow_blank=True, showErrorMessage=True,
                                    errorStyle="stop" if c["strict"] else "warning", errorTitle="مقدار نامعتبر",
                                    error="یکی از گزینه‌های فهرست را انتخاب کنید." if c["strict"]
                                    else "این مقدار در فهرست نیست؛ اگر مطمئنید «Yes» را بزنید.")
                dv.add(f"{L(i)}2:{L(i)}{ROWS}")
                ws.add_data_validation(dv)
        for r, row in enumerate(rows, 2):
            for i, v in enumerate(row, 1):
                cell = ws.cell(r, i, v if v not in (None, "") else None)
                cell.font, cell.fill = BODY, PREFILL
                if cols[i - 1]["text"]:
                    cell.number_format = "@"
        ws.row_dimensions[1].height = 36
        ws.auto_filter.ref = f"A1:{L(len(cols))}1"
        self.sheets.append((name, purpose, cols))

    def save(self, filename):
        lw = self.wb.create_sheet("فهرست‌ها")
        lw.sheet_view.rightToLeft = True
        for i, (name, values) in enumerate(self.lists.items(), 1):
            h = lw.cell(1, i, name)
            h.font, h.fill = WHITE, OPT_FILL
            for r, v in enumerate(values, 2):
                lw.cell(r, i, v).font = BODY
            lw.column_dimensions[L(i)].width = min(60, max(14, max((len(str(v)) for v in values), default=10) + 2))
        lw.freeze_panes = "A2"
        self._guide()
        self.wb.save(os.path.join(OUT, filename))

    def _guide(self):
        g = self.guide
        for c, w in zip("ABCD", (30, 10, 70, 30)):
            g.column_dimensions[c].width = w
        g.cell(1, 1, self.title).font = TITLE_FONT
        r = 2
        for line in self.intro + [
            "سرستون‌های تیره و ستاره‌دار (*) الزامی‌اند؛ بقیه اختیاری.",
            "ستون‌های دارای فهرست کشویی را از همان فهرست انتخاب کنید (گزینه‌ها در برگه‌ی «فهرست‌ها»). روی سرستون بایستید تا توضیح آن دیده شود.",
            "ردیف اول هر برگه سرستون است؛ داده را از ردیف دوم بنویسید و ترتیب یا نام ستون‌ها را تغییر ندهید.",
            "تاریخ‌ها شمسی و به شکل ۱۴۰۳/۰۵/۱۲ — کد ملی و موبایل را با صفرِ اول بنویسید (ستون متنی است). مبلغ‌ها عدد صحیح بدون جداکننده.",
        ]:
            g.cell(r, 1, "• " + line).font = BODY
            g.merge_cells(start_row=r, start_column=1, end_row=r, end_column=4)
            g.cell(r, 1).alignment = Alignment(wrap_text=True, vertical="top")
            g.row_dimensions[r].height = 30
            r += 1
        for name, purpose, cols in self.sheets:
            r += 1
            g.cell(r, 1, f"برگه‌ی «{name}»").font = Font(name=FONT, bold=True, size=12, color="1F4E79")
            g.cell(r, 3, purpose).font = BODY
            g.cell(r, 3).alignment = Alignment(wrap_text=True)
            r += 1
            for i, h in enumerate(("ستون", "الزامی", "توضیح", "نمونه"), 1):
                c = g.cell(r, i, h)
                c.font, c.fill, c.border = WHITE, REQ_FILL, BORDER
            for c in cols:
                r += 1
                for i, v in enumerate((c["h"], "بله" if c["req"] else "", c["note"], c["ex"]), 1):
                    cell = g.cell(r, i, v)
                    cell.font, cell.border = BODY, BORDER
                    cell.alignment = Alignment(wrap_text=True, vertical="top")


# ─────────── 1. Organisation & jobs ───────────
b = Book("قالب ورود داده — ساختار سازمانی، عناوین شغلی و پست‌ها", [
    "ترتیب پر کردن: ۱) واحدهای سازمانی ۲) عناوین شغلی ۳) پست‌ها (هر پست = یک عنوان شغل در یک واحد).",
    f"«مسیر واحد» نام واحدها از بالا به پایین است که با « / » جدا می‌شوند، بدون «{ROOT}». نمونه: «انرژی گستر سینا / ایران تایر».",
    "واحدهای فعلی سامانه در برگه‌ی «فهرست‌ها» آمده‌اند؛ واحد جدید را در برگه‌ی «واحدهای سازمانی» اضافه کنید.",
])
b.sheet("واحدهای سازمانی", "واحدهای جدید (هلدینگ، شرکت، معاونت، اداره، واحد). ریشه‌ی درخت، خودِ بنیاد است.", [
    col("مسیر واحد والد", True, 55, lst=[ROOT] + UNITS[1:], strict=False, ex="انرژی گستر سینا",
        note="واحدی که این واحد زیر آن است. از فهرست انتخاب کنید یا مسیر واحدی را بنویسید که در همین برگه بالاتر تعریف کرده‌اید."),
    col("نام واحد", True, 30, note="نام کامل واحد؛ زیر یک والد تکراری نباشد.", ex="ایران تایر"),
    col("نوع واحد", True, 20, lst=KINDS, ex="شرکت / سازمان",
        note="هلدینگ زیر بنیاد/هلدینگ؛ شرکت زیر هلدینگ/شرکت؛ معاونت زیر هلدینگ/شرکت؛ اداره زیر هلدینگ/شرکت/معاونت؛ واحد زیر شرکت/معاونت/اداره/واحد."),
    col("نام کوتاه", w=16, ex="ایران‌تایر"),
    col("کد", w=12, text=True, note="کد یکتای واحد (اختیاری).", ex="IT-01"),
    col("صنعت", w=18, note="برای هلدینگ و شرکت.", ex="لاستیک"),
    col("حوزه‌ی فعالیت", w=14, lst=DOMAINS, note="فقط هلدینگ."),
    col("نوع هلدینگ", w=14, lst=OPMODELS, note="فقط هلدینگ: متمرکز / غیرمتمرکز."),
    col("استان", w=16, lst=vocab("province"), note="فقط شرکت.", ex="تهران"),
])
b.sheet("عناوین شغلی", "فهرست عنوان‌های شغلی کل بنیاد (هر عنوان یک گروه شغلی و یک سطح دارد).", [
    col("عنوان شغل", True, 30, note="یکتا در کل بنیاد.", ex="مدیر مالی"),
    col("گروه شغلی", True, 30, lst=FAMILIES, note="۲۱ گروه شغلی نظام جامع.", ex="مالی"),
    col("سطح", True, 22, lst=LEVELS, ex="میانی"),
    col("شرح شغل", w=40),
    col("شرایط احراز", w=40, note="تحصیلات، رشته‌ها، گواهی‌ها و … (متن آزاد).", ex="کارشناسی ارشد مالی یا حسابداری"),
    col("حداقل سابقه (سال)", w=14, ex="8"),
])
b.sheet("پست‌ها", "صندلی‌ها: هر ردیف یک عنوان شغل در یک واحد، با ظرفیت (تعداد صندلی).", [
    col("مسیر واحد", True, 55, lst=UNITS, strict=False, ex="انرژی گستر سینا / ایران تایر",
        note="واحد محل پست؛ از فهرست یا از برگه‌ی «واحدهای سازمانی» (مسیر کامل). هر عنوان شغل در هر واحد فقط یک پست دارد."),
    col("عنوان شغل", True, 30, sheetref=own("عناوین شغلی", "A"), strict=False, ex="مدیر مالی",
        note="از برگه‌ی «عناوین شغلی» (یا عنوانی که در سامانه هست)."),
    col("کد پست", w=14, text=True, note="یکتا (اختیاری)."),
    col("ظرفیت", w=10, note="تعداد صندلی، ۱ تا ۱۰۰۰؛ خالی = ۱.", ex="1"),
    col("سمت هدف", w=12, lst=YESNO, ex="بله",
        note="بند ۳-۳ نظام جامع: انتصاب در سمت هدف نیاز به تأیید مرکز دارد و مبنای جانشین‌پروری است."),
    col("یادداشت", w=30),
])
b.save("01-سازمان-و-مشاغل.xlsx")

# ─────────── 2. People & assignments ───────────
b = Book("قالب ورود داده — افراد و اتصال فرد به پست", [
    "کد ملی شناسه‌ی هر فرد است: فردی که کد ملی‌اش در سامانه هست دوباره ساخته نمی‌شود.",
    "برای اتصال فرد به پست، پست باید از قبل تعریف شده باشد (قالب ۰۱).",
    "اطلاعات فردی با کد ملی موجود به‌روزرسانی نمی‌شود. برای انتصاب چنین فردی، فقط برگه‌ی «اتصال فرد و شغل» را پر کنید.",
])
b.sheet("افراد", "پرونده‌ی افراد (هم شاغلان و هم داوطلبان).", [
    col("کد ملی", True, 14, text=True, note="۱۰ رقم با رقم کنترل معتبر؛ صفرهای اول حفظ شوند.", ex="0012345679"),
    col("نام", True, 16, ex="علی"), col("نام خانوادگی", True, 20, ex="محمدی"),
    col("شماره موبایل", w=14, text=True, ex="09121234567"),
    col("سن", w=8, ex="35"),
    col("جنسیت", w=10, lst=vocab("gender")),
    col("وضعیت تأهل", w=12, lst=vocab("marital_status")),
    col("نوع قرارداد", w=26, lst=vocab("contract_type"), strict=False),
    col("تحصیلات", w=16, lst=vocab("education_level"), strict=False),
    col("رشته", w=26, lst=vocab("field_of_study"), strict=False, note="اگر رشته در فهرست نیست بنویسید؛ هنگام ورود اضافه می‌شود."),
    col("دانشگاه", w=30, lst=vocab("university"), strict=False),
    col("نوع دانشگاه", w=14, lst=vocab("university_type"), strict=False),
    col("روش جذب", w=20, lst=vocab("recruitment_method"), strict=False),
    col("استان", w=14, lst=vocab("province")),
    col("شهرستان", w=16, lst=vocab("county"), strict=False, note="باید در همان استان باشد."),
    col("وضعیت اشتغال", w=16, lst=EMPLOY, note="خالی = شاغل.", ex="شاغل"),
    col("سابقه", w=40, note="سابقه‌ی کاری (متن آزاد)."),
])
b.sheet("اتصال فرد و شغل", "سابقه و وضعیت فعلی نشستن افراد روی پست‌ها. «تا تاریخ» خالی = هنوز در این پست است.", [
    col("کد ملی", True, 14, text=True, sheetref=own("افراد", "A"), strict=False, note="فرد باید در سامانه یا در برگه‌ی «افراد» باشد."),
    col("نام و نام خانوادگی", w=24, note="فقط برای خوانایی؛ ملاک کد ملی است."),
    col("مسیر واحد", True, 55, lst=UNITS, strict=False, ex="انرژی گستر سینا / ایران تایر"),
    col("عنوان شغل", True, 28, lst=TITLES or None, strict=False, ex="مدیر مالی", note="پست = این عنوان در این واحد (قالب ۰۱)."),
    col("نحوه‌ی ورود به مرکز", w=26, lst=ENTRY, note="اختیاری: این انتصاب از کدام مسیر (کانون، طرح استعدادیابی …) بوده است."),
    col("سمت اصلی", w=10, lst=YESNO, note="هر فرد در یک زمان فقط یک سمت اصلی دارد؛ سمت‌های هم‌زمان (مثل عضویت هیئت مدیره) = خیر. خالی = بله."),
    col("از تاریخ", True, 12, text=True, ex="1403/05/12"),
    col("تا تاریخ", w=12, text=True, note="خالی = هنوز در این پست است."),
    col("تأیید مرکز", w=11, lst=YESNO, note="برای سمت‌های هدف."),
    col("یادداشت", w=30),
])
b.save("02-افراد-و-انتصابات.xlsx")

# ─────────── 3. Competencies ───────────
models = [m for m in ref["modelRows"] if not m["name"].startswith("DEMO-")]
items = [i for i in ref["modelItems"] if not i["model"].startswith("DEMO-")]
b = Book("قالب ورود داده — شایستگی‌ها و مدل‌های شایستگی", [
    "ترتیب: ۱) شایستگی‌های تازه ۲) شاخص‌های رفتاری ۳) مدل‌ها ۴) شایستگی‌های هر مدل با نمره‌ی مورد انتظار.",
    f"{len(COMPS)} شایستگی در سامانه هست (برگه‌ی «فهرست‌ها»)؛ در برگه‌ی «شایستگی‌ها» فقط شایستگی تازه بنویسید.",
    f"ردیف‌های زرد = {len(models)} مدل و {len(items)} قلمِ مدلی که هم‌اکنون در سامانه هست. نمره‌ی ۷۰ و وزن ۱ آن‌ها موقت است: "
    "نمره‌ی مورد انتظار، وزن، سطوح و مرجع تصویب واقعی را روی همین ردیف‌ها بنویسید و مدل/قلم تازه را زیرشان اضافه کنید.",
    "نمره‌ها ۰ تا ۱۰۰ روی مقیاس شایستگی هستند.",
])
b.sheet("شایستگی‌ها", "شایستگی‌های تازه (یکتا در کل بنیاد).", [
    col("نام شایستگی", True, 30, ex="تفکر تحلیلی"),
    col("کد", w=10, text=True, ex="GN-065", note="یکتا؛ در سامانه عمومی‌ها GN-… و تخصصی‌ها SP-… هستند."),
    col("دسته", True, 16, lst=CATS, ex="عمومی"),
    col("نحوه‌ی امتیازدهی", w=18, lst=SCORING, ex="نمره‌دار",
        note="نمره‌دار: در میانگین حساب می‌شود. دروازه: رد شدن = عدم تأیید (مثل سلامت روان). توصیفی: فقط توصیف (مثل شخصیت). خالی = پیش‌فرضِ دسته."),
    col("مقیاس", w=18, lst=SCALES, note="خالی = مقیاس پیش‌فرض."),
    col("تعریف", w=50),
])
b.sheet("شاخص‌های رفتاری", "رفتارهایی که ارزیاب هنگام نمره دادن می‌بیند؛ هر ردیف یک شاخص.", [
    col("نام شایستگی", True, 34, lst=COMPS or None, strict=False, note="از سامانه یا از برگه‌ی «شایستگی‌ها»."),
    col("ترتیب", w=8, ex="1"),
    col("متن شاخص", True, 70, ex="مسئله را به اجزای آن تفکیک می‌کند"),
])
b.sheet("مدل‌های شایستگی", "هر مدل = انتظار برای یک گروه شغلی × سطوح (و اختیاری یک مسیر ورود).", [
    col("نام مدل", True, 44, ex="مدل شایستگی مالی — کانون انتصابات مدیریتی"),
    col("گروه شغلی", w=26, lst=FAMILIES, note="خالی = همه‌ی گروه‌ها.", ex="مالی"),
    *levels_cols(),
    col("نحوه‌ی ورود به مرکز", w=26, lst=ENTRY, note="خالی = مدل عمومی؛ پر = انتظارات ویژه‌ی همین مسیر."),
    col("مرجع تصویب", w=34, note="مثلاً مصوبه‌ی کمیته‌ی عالی گروه مالی، شماره …"),
    col("تاریخ تصویب", w=12, text=True, ex="1404/02/01", note="خالی = مدل پیش‌نویس می‌ماند."),
    col("شرح", w=40),
], rows=[[m["name"], m["family"], *level_flags(m["levels"]), m["entry_path"], m["approval_ref"], None, m["description"]]
         for m in models])
b.sheet("شایستگی‌های مدل", "اقلام هر مدل: هر ردیف یک شایستگی با نمره‌ی مورد انتظار.", [
    col("نام مدل", True, 44, sheetref=own("مدل‌های شایستگی", "A"), strict=False),
    comp_col(),
    col("نمره‌ی مورد انتظار", w=14, note="۰ تا ۱۰۰؛ برای شایستگی دروازه/توصیفی خالی.", ex="70"),
    col("وزن", w=8, note="۱ تا ۱۰؛ خالی = ۱.", ex="2"),
    col("الزامی", w=8, lst=YESNO, note="خالی = بله."),
], rows=[[i["model"], i["competency"], i["expected_score"], i["weight"], "بله" if i["is_required"] else "خیر"] for i in items])
b.save("03-شایستگی‌ها.xlsx")

# ─────────── 4. Assessment centre banks ───────────
b = Book("قالب ورود داده — بانک ارزیابان و بانک ابزار", ["نام شایستگی‌ها از فهرست سامانه (قالب ۰۳) است."])
b.sheet("ارزیابان", "ارزیابان داخلی و بیرونی.", [
    col("نام", True, 14), col("نام خانوادگی", True, 18),
    col("شماره موبایل", w=14, text=True, note="یکتا؛ برای ورود به پنل ارزیاب."),
    col("ارزیاب بیرونی", w=12, lst=YESNO, note="خالی = داخلی."),
    col("سازمان", w=24, note="برای ارزیاب بیرونی."),
    *[col(f"تخصص: {c}", w=12, lst=YESNO, note="دسته‌هایی که ارزیاب مجاز به نمره دادن آن‌هاست.") for c in CATS],
    col("تاریخ تأیید کارگروه روانشناسی", w=16, text=True, note="لازم برای ارزیابان روانشناختی."),
    col("کد ملی", w=14, text=True, note="اگر ارزیاب کارمند بنیاد است و پرونده دارد."),
    col("یادداشت", w=30),
])
b.sheet("ابزارها", "بانک ابزار و تمرین کانون.", [
    col("نام ابزار", True, 30, ex="کارتابل مدیر مالی"),
    col("روش", True, 24, lst=METHODS, ex="کارتابل"),
    col("قالب اجرا", w=12, lst=FORMATS, note="خالی = انفرادی."),
    col("دشواری", w=10, lst=DIFF, note="خالی = ساده."),
    col("مدت (دقیقه)", w=12, ex="90"),
    col("شرح", w=50),
])
b.sheet("شایستگی‌های ابزار", "شایستگی‌هایی که هر ابزار می‌سنجد؛ هر ردیف یک جفت.", [
    col("نام ابزار", True, 30, sheetref=own("ابزارها", "A"), strict=False),
    comp_col(),
])
b.save("04-کانون-ارزیابی.xlsx")

# ─────────── 5. Learning ───────────
b = Book("قالب ورود داده — دوره‌های آموزشی", [
    "نام شایستگی‌ها از فهرست سامانه (قالب ۰۳) است.",
    "معیارهای ارزشیابی دوره به‌طور پیش‌فرض ساخته می‌شوند (مشارکت، تکالیف، منتور، مدیر آموزش — هر کدام ۲۵٪).",
    "دوره برای کسی پیشنهاد می‌شود که شکافش (نمره‌ی مورد انتظار منهای نمره‌ی کانون) در یکی از شایستگی‌های دوره از «حداقل گپ» بیشتر باشد.",
])
b.sheet("دوره‌ها", "سرفصل دوره‌های آموزشی.", [
    col("عنوان دوره", True, 34, ex="تحلیل صورت‌های مالی"),
    col("کد", w=10, text=True),
    col("نوع یادگیری", True, 14, lst=LTYPES, note="رسمی / تجربی / تعاملی / بازخوردی (۷۰-۲۰-۱۰).", ex="رسمی"),
    col("شیوه‌ی اجرا", True, 18, lst=DELIVERY, ex="حضوری"),
    col("مدت (ساعت)", True, 10, ex="16"),
    col("ارائه‌دهنده", w=20), col("مدرس", w=18),
    col("حد قبولی", w=10, note="۰ تا ۱۰۰؛ خالی = ۶۰."),
    col("حداقل گپ برای پیشنهاد", w=14, ex="20",
        note="۰ تا ۱۰۰؛ فقط شکاف بزرگ‌تر از این عدد این دوره را پیشنهاد می‌دهد. خالی = ۲۰."),
    *levels_cols(),
    col("شناسه‌ی دوره در اسپات‌پلیر", w=16, text=True, note="برای دوره‌های آفلاین."),
    col("شرح", w=40), col("سرفصل‌ها", w=50),
])
b.sheet("شایستگی‌های دوره", "شایستگی‌هایی که هر دوره پرورش می‌دهد (مبنای پیشنهاد دوره برای شکاف‌ها).", [
    col("عنوان دوره", True, 34, sheetref=own("دوره‌ها", "A"), strict=False),
    comp_col(),
    col("نمره‌ی هدف", w=12, note="۰ تا ۱۰۰: دوره شایستگی را تا این سطح می‌رساند."),
    col("وزن", w=8, note="۱ تا ۱۰؛ خالی = ۱. اولویت دوره در پیشنهاد = شکاف × وزن."),
])
b.sheet("گروه‌های شغلی دوره", "اگر دوره مخصوص گروه‌های شغلی خاصی است؛ نبودِ ردیف = همه‌ی گروه‌ها.", [
    col("عنوان دوره", True, 34, sheetref=own("دوره‌ها", "A"), strict=False),
    col("گروه شغلی", True, 30, lst=FAMILIES),
])
b.save("05-دوره‌های-آموزشی.xlsx")

# ─────────── 6. Assessment-centre finance ───────────
center_note = "کد کانون (همان که در سامانه ثبت شده)." + ("" if CENTERS else " فعلاً کانون واقعی‌ای در سامانه نیست؛ کد را بنویسید.")
b = Book("قالب ورود داده — قراردادها و هزینه‌های کانون ارزیابی", [
    "ترتیب: ۱) قراردادها ۲) کانون‌های هر قرارداد با سهم مبلغ ۳) هزینه‌ها ۴) سهم افراد از هزینه‌های مشترک.",
    "کانون‌ها و شرکت‌کنندگان در خود سامانه ثبت می‌شوند؛ این‌جا فقط با کد کانون و کد ملی به آن‌ها اشاره می‌شود.",
    "مبلغ‌ها عدد صحیح در واحد ارز ردیف‌اند (خالی = ریال)؛ جمع‌ها هیچ‌گاه ارزها را با هم جمع نمی‌زنند.",
    "سهم هر کانون از قرارداد صریح نوشته می‌شود؛ مبلغی خودکار بین کانون‌ها پخش نمی‌شود.",
])
b.sheet("قراردادها", "قراردادهایی که کانون‌ها زیر آن‌ها برگزار می‌شوند.", [
    col("شماره قرارداد", True, 16, text=True, note="یکتا.", ex="1404/ق/125"),
    col("عنوان", True, 34, ex="برگزاری کانون انتصابات ۱۴۰۴"),
    col("طرف قرارداد", True, 28, note="ارائه‌دهنده‌ی خدمت.", ex="شرکت مشاوران …"),
    col("از تاریخ", w=12, text=True, ex="1404/01/15"), col("تا تاریخ", w=12, text=True),
    col("مبلغ کل", True, 16, ex="2500000000"),
    col("ارز", w=12, lst=CURRENCIES, note="خالی = ریال."),
    col("وضعیت", w=18, lst=CONTRACT_STATUSES, note="خالی = پیش‌نویس."),
    col("شرح", w=40),
])
b.sheet("کانون‌های قرارداد", "هر ردیف یک کانونِ زیر پوشش قرارداد با سهمی از مبلغ آن.", [
    col("شماره قرارداد", True, 16, text=True, sheetref=own("قراردادها", "A"), strict=False),
    col("کد کانون", True, 30, lst=CENTERS or None, strict=False, note=center_note),
    col("سهم مبلغ", True, 16, ex="1000000000"),
    col("مبنای سهم", w=36, note="الزامی وقتی قرارداد چند کانون دارد.", ex="۲۰ نفر از ۵۰ نفر قرارداد"),
])
b.sheet("هزینه‌ها", "هزینه‌ی مستقیم یک فرد، یا هزینه‌ی مشترک کانون که بین افراد تقسیم می‌شود.", [
    col("شناسه‌ی هزینه", True, 12, text=True, note="در فایل یکتا باشد. برای هزینه‌ی جدید در همان کانون، حتی در فایل بعدی، شناسه‌ی تازه بدهید.", ex="H-1"),
    col("کد کانون", True, 30, lst=CENTERS or None, strict=False, note=center_note),
    col("نوع هزینه", True, 20, lst=COST_KINDS),
    col("دسته", True, 22, lst=COST_CATEGORIES, ex="حق‌الزحمه‌ی ارزیابان"),
    col("عنوان", True, 30, ex="حق‌الزحمه‌ی ارزیابان روز اول"),
    col("مبلغ", True, 16, ex="180000000"),
    col("ارز", w=12, lst=CURRENCIES, note="خالی = ریال."),
    col("تاریخ", w=12, text=True, ex="1404/03/10"),
    col("شماره قرارداد", w=16, text=True, sheetref=own("قراردادها", "A"), strict=False,
        note="اختیاری؛ قرارداد باید این کانون را پوشش دهد."),
    col("کد ملی فرد", w=14, text=True, note="فقط برای هزینه‌ی مستقیم: شرکت‌کننده‌ی همین کانون."),
    col("روش تقسیم", w=28, lst=SHARE_METHODS, note="فقط برای هزینه‌ی مشترک."),
    col("یادداشت", w=30),
])
b.sheet("سهم افراد", "فقط برای هزینه‌های مشترک: چه کسانی در هزینه سهیم‌اند (و در روش دستی، چه مبلغی).", [
    col("شناسه‌ی هزینه", True, 12, text=True, sheetref=own("هزینه‌ها", "A"), strict=False),
    col("کد ملی", True, 14, text=True, note="شرکت‌کننده‌ی همان کانون."),
    col("نام و نام خانوادگی", w=24, note="فقط برای خوانایی."),
    col("مبلغ سهم", w=16, note="فقط در روش «مبلغ دستی»؛ در تقسیم مساوی خالی بماند."),
])
b.save("06-مالی-کانون.xlsx")
print("ok")
