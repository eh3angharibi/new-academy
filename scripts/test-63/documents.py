import base64
import io
import json
import sys

import arabic_reshaper as ar
from bidi.algorithm import get_display
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

files = {}
W, H = A4
for k in ["Regular", "Bold"]:
    fm.registerFont(TTFont(k, "node_modules/vazirmatn/fonts/ttf/Vazirmatn-" + k + ".ttf"))
navy, sea, gray, lt, line = "#102F46", "#007369", "#476476", "#E8F6F2", "#CDDEE4"


def fa(s):
    return get_display(ar.reshape(s), base_dir="R")


def txt(x, y, s, size=12, color=navy, b=False, side="R", maxw=504):
    f = "Bold" if b else "Regular"
    t = fa(s)
    assert fm.stringWidth(t, f, size) <= maxw, (s, fm.stringWidth(t, f, size))
    c.setFillColor(HexColor(color))
    c.setFont(f, size)
    {"R": c.drawRightString, "L": c.drawString, "C": c.drawCentredString}[side](x, H - y, t)


def box(x, y, w, h, col):
    c.setFillColor(HexColor(col))
    c.rect(x, H - y - h, w, h, fill=1, stroke=0)


def start(k, t, s, meta):
    global c, buf, key
    key = k
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4, invariant=True)
    c.setTitle(t + " | Test-63")
    c.setAuthor("Test-63")
    box(0, 0, W, 7, sea)
    box(0, 7, W, 152, navy)
    txt(548, 46, meta, 11, "#81E0CD", True)
    txt(47, 46, "Test-63", 12, "#81E0CD", True, "L")
    txt(548, 94, t, 25, "#FFFFFF", True)
    txt(548, 132, s, 12, "#E0EEF3")
    box(47, 781, 501, 1, line)
    txt(548, 806, "نمونه نمایشی  |  همه اطلاعات ساختگی است و اعتبار اداری ندارد.", 10, gray)
    txt(47, 806, "۱۴۰۵", 11, sea, True, "L")


def row(y, title, text):
    box(543, y - 14, 5, 16, sea)
    txt(533, y, title, 14, sea, True)
    for j, s in enumerate(text):
        txt(547, y + 29 + j * 23, s, 11.8)


def callout(y, title, lines):
    box(47, y, 501, 57 + 22 * len(lines), lt)
    txt(530, y + 28, title, 13, sea, True)
    for j, s in enumerate(lines):
        txt(530, y + 54 + 22 * j, s, 11.5, maxw=465)


def done():
    c.showPage()
    c.save()
    files[key] = base64.b64encode(buf.getvalue()).decode("ascii")


def digits(x):
    return str(x).translate(str.maketrans("0123456789.", "۰۱۲۳۴۵۶۷۸۹٫"))


def wrap(text, w=455):
    lines = []
    cur = ""
    for word in text.split():
        q = (cur + " " + word).strip()
        if fm.stringWidth(fa(q), "Regular", 12) > w:
            lines.append(cur)
            cur = word
        else:
            cur = q
    if cur:
        lines.append(cur)
    return lines


for doc in json.loads(sys.stdin.buffer.read().decode("utf-8")):
    if doc["kind"] == "resume":
        start(doc["id"], doc["name"], doc["degree"], "پرونده شغلی   /   خلاصه سوابق")
        row(204, "حوزه مسئولیت فعلی", [doc["job"]] + wrap(doc["responsibility"]))
        row(329, "مسیر شغلی", doc["changes"])
        row(449, "نمونه دستاورد", wrap(doc["achievement"]))
        row(548, "یادگیری و توسعه", doc["learning"])
        callout(663, "هدف بعدی", wrap(doc["goal"]))
    else:
        start(doc["id"], "کارنامه " + doc["name"], doc["context"], "مرکز ارزیابی   /   نتیجه فردی")
        for x, n, s in [
            (464, doc["score"], "نتیجه نهایی"),
            (298, doc["assessment"], "نمره کانون"),
            (132, doc["reasoning"], "استدلال تحلیلی"),
        ]:
            txt(x, 208, digits(n), 24, sea, True, "C")
            txt(x, 235, s, 11, gray, False, "C")
        records = [["شایستگی", "انتظار", "توافقی", "فاصله"]] + doc["scores"]
        for i, rec in enumerate(records):
            y = 258 + i * 31
            box(47, y, 501, 31, navy if i == 0 else "#F0F6F8" if i % 2 else "#FFFFFF")
            for j, s in enumerate(rec):
                col = ("#a04b26" if "کمتر" in str(s) else sea) if j == 3 else navy
                txt(
                    [532, 293, 194, 95][j],
                    y + 21,
                    digits(s),
                    11,
                    "#FFFFFF" if i == 0 else col,
                    i == 0 or j == 3,
                    "R" if j == 0 else "C",
                    220 if j == 0 else 86,
                )
        txt(548, 530, "وزن کانون ۷۰ درصد و آزمون استدلال ۳۰ درصد است. " + doc["gate"], 10.5, gray)
        lines = wrap(doc["strength"] + " " + doc["development"], 490)
        if len(lines) > 3:
            lines = wrap(doc["development"], 490)
        assert len(lines) <= 3
        row(570, "جمع‌بندی شواهد", lines)
        callout(665, doc["verdict"], wrap(doc["opinion"]))
    done()
print(json.dumps(files))
