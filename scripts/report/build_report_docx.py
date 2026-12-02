from __future__ import annotations

import re
import sys
import hashlib
import zipfile
from pathlib import Path
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[2]
REPORT = ROOT / "docs" / "report"
FIGURES = REPORT / "figures"
OUTPUT = REPORT / "ProductSync-rapport-arbejdsudkast.docx"

CHAPTERS = [
    REPORT / "01-indledning-og-problemfelt.md",
    REPORT / "02-krav-og-afgraensning.md",
    REPORT / "03-metode.md",
    REPORT / "04-analyse-af-data-og-integration.md",
    REPORT / "05-design-og-arkitektur.md",
    REPORT / "06-implementering-af-det-vertikale-flow.md",
    REPORT / "07-test-og-resultater.md",
    REPORT / "08-brugerevaluering-og-iteration.md",
    REPORT / "09-diskussion.md",
    REPORT / "10-konklusion-og-perspektivering.md",
]

FIGURE_FILES = {
    "5.1": "figure-5-1-system-context.png",
    "6.1": "figure-6-1-data-flow.png",
    "6.2": "figure-6-2-run-lifecycle.png",
    "8.1": "figur-8-1-tvetydigt-match.png",
    "8.2": "figur-8-2-skrivefri-aendringsplan.png",
    "8.3": "figur-8-3-selektivt-genforsoeg.png",
}

SVG_SOURCES = {
    "5.1": FIGURES / "figure-5-1-system-context.svg",
    "6.1": FIGURES / "figure-6-1-data-flow.svg",
    "6.2": FIGURES / "figure-6-2-run-lifecycle.svg",
}

SVG_PLACEHOLDERS: dict[str, tuple[Path, Path]] = {}


def set_cell_shading(cell, fill: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def set_repeat_table_header(row) -> None:
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def add_page_field(paragraph) -> None:
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    value = OxmlElement("w:t")
    value.text = "1"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    for element in (begin, instr, separate, value, end):
        run = OxmlElement("w:r")
        run.append(element)
        paragraph._p.append(run)


def add_toc_field(paragraph) -> None:
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = ' TOC \\o "1-2" \\h \\z \\u '
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    placeholder = OxmlElement("w:t")
    placeholder.text = "Indholdsfortegnelsen opdateres i Word med Ctrl+A og F9."
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    for element in (begin, instr, separate, placeholder, end):
        run = OxmlElement("w:r")
        run.append(element)
        paragraph._p.append(run)


def add_inline(paragraph, text: str) -> None:
    pattern = re.compile(r"(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)")
    pos = 0
    for match in pattern.finditer(text):
        if match.start() > pos:
            paragraph.add_run(text[pos : match.start()])
        token = match.group(0)
        if token.startswith("**"):
            run = paragraph.add_run(token[2:-2])
            run.bold = True
        elif token.startswith("*"):
            run = paragraph.add_run(token[1:-1])
            run.italic = True
        else:
            run = paragraph.add_run(token[1:-1])
            run.font.name = "Consolas"
            run.font.size = Pt(9.5)
        pos = match.end()
    if pos < len(text):
        paragraph.add_run(text[pos:])


def add_caption(doc: Document, number: str, caption: str) -> None:
    paragraph = doc.add_paragraph(style="Caption")
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run(f"Figur {number}. {caption}")
    run.italic = True


def insert_figure(doc: Document, number: str, source_dir: Path, caption: str) -> None:
    path = source_dir / FIGURE_FILES[number]
    if not path.exists() and number in SVG_SOURCES:
        dimensions = {"5.1": (1200, 560), "6.1": (1200, 720), "6.2": (1200, 700)}[number]
        path = source_dir / f"svg-placeholder-{number.replace('.', '-')}.png"
        image = Image.new("RGB", dimensions, "white")
        draw = ImageDraw.Draw(image)
        draw.rectangle((0, 0, 8, 8), fill={"5.1": "#154536", "6.1": "#315c50", "6.2": "#6e8f84"}[number])
        image.save(path)
        SVG_PLACEHOLDERS[number] = (path, SVG_SOURCES[number])
    if not path.exists():
        raise FileNotFoundError(f"Mangler figurfil: {path}")
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    width = Cm(15.8) if number.startswith("8.") else Cm(15.2)
    paragraph.add_run().add_picture(str(path), width=width)
    add_caption(doc, number, caption)


def patch_svg_images(docx_path: Path) -> None:
    if not SVG_PLACEHOLDERS:
        return
    hashes = {
        hashlib.sha256(placeholder.read_bytes()).hexdigest(): (number, svg)
        for number, (placeholder, svg) in SVG_PLACEHOLDERS.items()
    }
    temp_path = docx_path.with_suffix(".svg-patched.docx")
    replacements: dict[str, tuple[str, bytes]] = {}
    with zipfile.ZipFile(docx_path, "r") as source:
        for name in source.namelist():
            if not name.startswith("word/media/") or not name.lower().endswith(".png"):
                continue
            data = source.read(name)
            match = hashes.get(hashlib.sha256(data).hexdigest())
            if match:
                _, svg = match
                replacements[name] = (name[:-4] + ".svg", svg.read_bytes())

        if len(replacements) != len(SVG_PLACEHOLDERS):
            raise RuntimeError("Kunne ikke identificere alle SVG-pladsholdere i DOCX-pakken")

        rels = source.read("word/_rels/document.xml.rels").decode("utf-8")
        for old_name, (new_name, _) in replacements.items():
            rels = rels.replace(old_name.removeprefix("word/"), new_name.removeprefix("word/"))

        content_types = source.read("[Content_Types].xml").decode("utf-8")
        if 'Extension="svg"' not in content_types:
            content_types = content_types.replace(
                "</Types>",
                '<Default Extension="svg" ContentType="image/svg+xml"/></Types>',
            )

        with zipfile.ZipFile(temp_path, "w", zipfile.ZIP_DEFLATED) as target:
            for item in source.infolist():
                if item.filename in replacements:
                    new_name, data = replacements[item.filename]
                    target.writestr(new_name, data)
                elif item.filename == "word/_rels/document.xml.rels":
                    target.writestr(item, rels.encode("utf-8"))
                elif item.filename == "[Content_Types].xml":
                    target.writestr(item, content_types.encode("utf-8"))
                else:
                    target.writestr(item, source.read(item.filename))
    temp_path.replace(docx_path)
    for placeholder, _ in SVG_PLACEHOLDERS.values():
        placeholder.unlink(missing_ok=True)
    SVG_PLACEHOLDERS.clear()


def parse_figure_placeholder(line: str):
    match = re.match(r"\*\[Indsæt figur (\d+\.\d+) her: (.+)\]\*", line)
    if not match:
        return None
    number, caption = match.groups()
    return number, caption


def add_markdown(doc: Document, path: Path, source_dir: Path, skip_first_heading: bool = False) -> None:
    lines = path.read_text(encoding="utf-8").splitlines()
    paragraph_buffer: list[str] = []

    def flush() -> None:
        nonlocal paragraph_buffer
        if paragraph_buffer:
            paragraph = doc.add_paragraph()
            add_inline(paragraph, " ".join(part.strip() for part in paragraph_buffer))
            paragraph_buffer = []

    for index, raw in enumerate(lines):
        line = raw.strip()
        figure = parse_figure_placeholder(line)
        if figure:
            flush()
            insert_figure(doc, figure[0], source_dir, figure[1])
            continue
        if not line:
            flush()
            continue
        if line.startswith("# "):
            flush()
            if skip_first_heading and index == 0:
                continue
            doc.add_heading(line[2:].replace(" — arbejdsudkast", ""), level=1)
            continue
        if line.startswith("## "):
            flush()
            doc.add_heading(line[3:], level=2)
            continue
        if line.startswith("### "):
            flush()
            doc.add_heading(line[4:], level=3)
            continue
        ordered = re.match(r"^(\d+)\.\s+(.+)", line)
        if ordered:
            flush()
            paragraph = doc.add_paragraph(style="List Number")
            add_inline(paragraph, ordered.group(2))
            continue
        if line.startswith("- "):
            flush()
            paragraph = doc.add_paragraph(style="List Bullet")
            add_inline(paragraph, line[2:])
            continue
        paragraph_buffer.append(line)
    flush()


def add_reference_list(doc: Document) -> None:
    doc.add_heading("Litteraturliste", level=1)
    lines = (REPORT / "reference-list-draft.md").read_text(encoding="utf-8").splitlines()
    for line in lines:
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or stripped.startswith("Listen følger"):
            continue
        if stripped.startswith("## Kontrol før aflevering"):
            break
        paragraph = doc.add_paragraph()
        paragraph.paragraph_format.first_line_indent = Cm(-0.75)
        paragraph.paragraph_format.left_indent = Cm(0.75)
        add_inline(paragraph, stripped)


def add_appendix_overview(doc: Document) -> None:
    doc.add_page_break()
    doc.add_heading("Bilagsoversigt", level=1)
    doc.add_paragraph(
        "Bilagene afleveres særskilt og er ikke en del af rapportens sideantal. "
        "Oversigten skal kontrolleres mod den endelige aflevering."
    )
    rows = [
        ("A", "Kravspecifikation og acceptkriterier"),
        ("B", "Arkitektur og sikker synkronisering"),
        ("C", "Teststrategi og evalueringsmatrix"),
        ("D", "Afsluttende brugertest"),
        ("E", "Samlet MVP-evaluering"),
        ("F", "Reproducerbar installation, demo og versionsbinding"),
        ("G", "Kataloganalyse og anonymiserede eksempeldata"),
        ("H", "AI-anvendelse og væsentlige beslutninger"),
    ]
    table = doc.add_table(rows=1, cols=2)
    table.style = "Table Grid"
    table.columns[0].width = Cm(2)
    table.columns[1].width = Cm(14)
    header = table.rows[0]
    set_repeat_table_header(header)
    header.cells[0].text = "Bilag"
    header.cells[1].text = "Titel"
    for cell in header.cells:
        set_cell_shading(cell, "D9E5E1")
        for run in cell.paragraphs[0].runs:
            run.bold = True
    for letter, title in rows:
        cells = table.add_row().cells
        cells[0].text = letter
        cells[1].text = title


def configure_document(doc: Document) -> None:
    section = doc.sections[0]
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    # IBA's general writing guidelines (revised January 2020). The eventual
    # institutional template takes precedence if it specifies other values.
    section.top_margin = Cm(3.5)
    section.bottom_margin = Cm(2.0)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2.0)

    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal.paragraph_format.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
    normal.paragraph_format.space_after = Pt(6)
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")

    for style_name, size in (("Title", 20), ("Heading 1", 16), ("Heading 2", 13), ("Heading 3", 12)):
        style = doc.styles[style_name]
        style.font.name = "Times New Roman"
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor(0, 0, 0)
        style._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
        style.paragraph_format.keep_with_next = True

    caption = doc.styles["Caption"]
    caption.font.name = "Times New Roman"
    caption.font.size = Pt(10)
    caption.font.color.rgb = RGBColor(0, 0, 0)
    caption.paragraph_format.keep_with_next = True

    for section in doc.sections:
        add_page_field(section.footer.paragraphs[0])

    settings = doc.settings.element
    update_fields = OxmlElement("w:updateFields")
    update_fields.set(qn("w:val"), "true")
    settings.append(update_fields)


def add_cover(doc: Document) -> None:
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.space_before = Pt(80)
    title = paragraph.add_run("ProductSync")
    title.bold = True
    title.font.name = "Times New Roman"
    title.font.size = Pt(28)

    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = subtitle.add_run("Kontrolleret synkronisering af leverandørdata med PrestaShop")
    run.font.size = Pt(16)

    info = [
        "Bachelorprojekt, professionsbachelor i webudvikling",
        "3. semester, hold PBWsFDK25A",
        "IBA Erhvervsakademi Kolding [kontrollér officiel skrivemåde]",
        "",
        "Forfatter: [Udfyld fulde navn]",
        "Studienummer: [Udfyld studienummer]",
        "Vejleder: Richard Madsen [kontrollér titel]",
        "Projektperiode: 21. oktober 2026 – 11. december 2026",
        "Afleveringsdato: [Kontrollér i WISEflow]",
        "Offentlig produkt-URL: [Udfyld URL – ikke localhost]",
        "Tegn-/normalsideantal: [Opdater i endelig version]",
    ]
    for item in info:
        p = doc.add_paragraph(item)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    warning = doc.add_paragraph()
    warning.alignment = WD_ALIGN_PARAGRAPH.CENTER
    warning.paragraph_format.space_before = Pt(26)
    run = warning.add_run("ARBEJDSUDKAST – skal overføres til uddannelsens officielle skabelon før aflevering")
    run.bold = True
    run.font.color.rgb = RGBColor(160, 45, 35)
    doc.add_page_break()


def build(source_dir: Path) -> None:
    doc = Document()
    configure_document(doc)
    add_cover(doc)

    doc.add_heading("Resumé", level=1)
    summary = (REPORT / "00-resume-og-abstract.md").read_text(encoding="utf-8")
    danish = summary.split("## Dansk resumé", 1)[1].split("## English abstract", 1)[0].strip()
    temp = REPORT / ".resume-temp.md"
    temp.write_text(danish, encoding="utf-8")
    try:
        add_markdown(doc, temp, source_dir)
    finally:
        temp.unlink(missing_ok=True)

    doc.add_heading("Abstract", level=1)
    english = summary.split("## English abstract", 1)[1].strip()
    temp.write_text(english, encoding="utf-8")
    try:
        add_markdown(doc, temp, source_dir)
    finally:
        temp.unlink(missing_ok=True)

    doc.add_page_break()
    doc.add_heading("Indholdsfortegnelse", level=1)
    add_toc_field(doc.add_paragraph())
    doc.add_page_break()

    for index, chapter in enumerate(CHAPTERS):
        if index:
            doc.add_page_break()
        add_markdown(doc, chapter, source_dir)

    doc.add_page_break()
    add_reference_list(doc)
    add_appendix_overview(doc)
    doc.save(OUTPUT)
    patch_svg_images(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else FIGURES
    build(source)
