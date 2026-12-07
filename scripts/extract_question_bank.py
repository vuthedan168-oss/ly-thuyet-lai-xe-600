"""Extract the CSGT 2025 question bank from its published PDF.

The source PDF marks the correct option with an underline. This script uses
text positions plus those underline marks, then exports the questions and
cropped original figures for the offline web app.
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

import pymupdf
from PIL import Image
from io import BytesIO


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "bo-600-mirror.pdf"
OUTPUT = ROOT / "src" / "data" / "questions.json"
ASSET_DIR = ROOT / "public" / "figures"

QUESTION_RE = re.compile(r"^\s*Câu\s+(\d+)\s*[.:]\s*(.*)$", re.IGNORECASE)
OPTION_RE = re.compile(r"^\s*([1-4])\s*[.)]\s*(.*)$")
CHAPTER_RE = re.compile(r"^\s*(?:CHƯƠNG\s+[IVX]+|PHỤ LỤC\b|BỘ\s+600\s+CÂU)\b", re.IGNORECASE)

CHAPTERS = [
    (1, 180, 1, "Quy định chung & quy tắc giao thông"),
    (181, 205, 2, "Văn hóa & đạo đức giao thông"),
    (206, 263, 3, "Kỹ thuật lái xe"),
    (264, 300, 4, "Cấu tạo & sửa chữa"),
    (301, 485, 5, "Báo hiệu đường bộ"),
    (486, 600, 6, "Sa hình & xử lý tình huống"),
]

CRITICAL = {
    *range(19, 29),
    30, 32, 34, 35, 47, 48, 52, 53, 55, 58,
    63, 64, 65, 66, 67, 68, 70, 71, 72, 73,
    74, 85, 86, 87, 88, 89, 90, 91, 92, 93,
    97, 98, 102, 117, 163, 165, 167, 197, 198, 206,
    215, 226, 234, 245, 246, 252, 253, 254, 255, 260,
}


def chapter_for(question_id: int) -> tuple[int, str]:
    for start, end, chapter_id, title in CHAPTERS:
        if start <= question_id <= end:
            return chapter_id, title
    raise ValueError(f"Question number outside the official ranges: {question_id}")


def text_lines(page: pymupdf.Page, page_number: int) -> list[dict]:
    words = page.get_text("words", sort=False)
    lines = []
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line.get("spans", [])).strip()
            if text:
                bbox = line["bbox"]
                line_words = [
                    word for word in words
                    if abs(word[1] - bbox[1]) <= 1.0
                    and word[0] >= bbox[0] - 1
                    and word[2] <= bbox[2] + 1
                ]
                lines.append({"page": page_number, "text": text, "bbox": bbox, "words": line_words})
    return sorted(lines, key=lambda item: (round(item["bbox"][1], 1), item["bbox"][0]))


def underline_marks(page: pymupdf.Page) -> list[dict]:
    marks = []
    for drawing in page.get_drawings():
        rect = drawing["rect"]
        width = rect.x1 - rect.x0
        height = rect.y1 - rect.y0
        # The source PDF draws answer underlines as thin filled rectangles.
        # The narrow x-origin range avoids road markings inside figure images.
        if drawing.get("type") == "f" and 0 < height <= 1.6 and width >= 5 and 70 <= rect.x0 <= 360:
            marks.append({"x0": rect.x0, "y1": rect.y1, "width": width})
    return marks


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if not SOURCE.exists():
        raise FileNotFoundError(f"Place the official 600-question PDF at {SOURCE}")

    document = pymupdf.open(SOURCE)
    include_media = "--no-media" not in sys.argv
    questions: dict[int, dict] = {}
    page_headers: dict[int, list[tuple[float, int]]] = {}
    page_lines: dict[int, list[dict]] = {}
    page_marks: dict[int, list[dict]] = {}
    page_images: dict[int, list[dict]] = {}
    current_id: int | None = None

    # Collect text lines in page order. Keeping page coordinates lets the
    # answer underline be matched even when a question continues on a new page.
    for page_index, page in enumerate(document):
        page_number = page_index + 1
        lines = text_lines(page, page_number)
        page_lines[page_number] = lines
        page_marks[page_number] = underline_marks(page)
        page_images[page_number] = [
            {"page": page_number, "bbox": block["bbox"]}
            for block in page.get_text("dict")["blocks"]
            if block.get("type") == 1 and block.get("bbox")
        ]
        page_headers[page_number] = []

        for line in lines:
            match = QUESTION_RE.match(line["text"])
            if match:
                question_id = int(match.group(1))
                if question_id in questions:
                    raise ValueError(f"Duplicate question header: {question_id}")
                current_id = question_id
                questions[question_id] = {
                    "id": question_id,
                    "promptLines": [],
                    "optionLines": [],
                    "figureBoxes": [],
                    "sourcePages": [],
                }
                page_headers[page_number].append((line["bbox"][1], question_id))
                questions[question_id]["sourcePages"].append(page_number)
                stem = match.group(2).strip()
                if stem:
                    questions[question_id]["promptLines"].append(stem)
                continue

            if current_id is None or CHAPTER_RE.match(line["text"]):
                continue
            questions[current_id]["sourcePages"].append(page_number)
            questions[current_id]["optionLines"].append(line)

    # Assign each figure to the most recent question header above it. If the
    # page begins with a continuation, its first figures belong to the active
    # question carried over from the previous page.
    active_before_page: int | None = None
    for page_number in sorted(page_lines):
        headers = sorted(page_headers[page_number])
        page = document[page_number - 1]
        for figure in page_images[page_number]:
            y = figure["bbox"][1]
            candidates = [question_id for header_y, question_id in headers if header_y <= y]
            question_id = candidates[-1] if candidates else active_before_page
            if question_id is not None and question_id in questions:
                questions[question_id]["figureBoxes"].append(figure)
        if headers:
            active_before_page = headers[-1][1]

    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    issues = []
    media_count = 0
    output = []

    for question_id in sorted(questions):
        record = questions[question_id]
        chapter_id, chapter_title = chapter_for(question_id)
        prompt_parts = []
        options: dict[int, dict] = {}
        active_option: int | None = None

        for line in record["optionLines"]:
            value = line["text"]
            words = sorted(line.get("words", []), key=lambda word: word[0])
            starts = []
            for index, word in enumerate(words):
                is_label = re.fullmatch(r"[1-4][.)]", word[4]) is not None
                gap = float("inf") if index == 0 else word[0] - words[index - 1][2]
                # A second answer may sit in the right column on the same
                # baseline; require a visible column gap so prose like
                # “Biển 1.” is never mistaken for another answer label.
                if is_label and (index == 0 or gap > 20):
                    starts.append(index)
            if starts:
                for start_index, word_index in enumerate(starts):
                    next_index = starts[start_index + 1] if start_index + 1 < len(starts) else len(words)
                    option_id = int(words[word_index][4][0])
                    active_option = option_id
                    if option_id in options:
                        issues.append(f"Q{question_id}: duplicate option {option_id}")
                    options[option_id] = {"parts": [], "lines": []}
                    segment_words = words[word_index:next_index]
                    segment_text = " ".join(word[4] for word in segment_words)
                    marker = re.match(r"^[1-4][.)]\s*", segment_text)
                    remainder = segment_text[marker.end():].strip() if marker else ""
                    segment_line = {
                        **line,
                        "text": segment_text,
                        "bbox": (words[word_index][0], line["bbox"][1], segment_words[-1][2], line["bbox"][3]),
                    }
                    if remainder:
                        options[option_id]["parts"].append(remainder)
                    options[option_id]["lines"].append(segment_line)
            elif active_option is not None:
                options[active_option]["parts"].append(value)
                options[active_option]["lines"].append(line)
            elif value:
                prompt_parts.append(value)

        if not options:
            issues.append(f"Q{question_id}: no options found")
        correct_options: set[int] = set()
        for option_id, option in options.items():
            for line in option["lines"]:
                x0, y0, x1, y1 = line["bbox"]
                marks = page_marks.get(line["page"], [])
                if any(abs(mark["y1"] - y1) <= 2.5 and abs(mark["x0"] - x0) <= 12 for mark in marks):
                    correct_options.add(option_id)
                    break

        if len(correct_options) != 1:
            issues.append(f"Q{question_id}: expected one underlined answer, found {sorted(correct_options)}")
            correct_option = None
        else:
            correct_option = next(iter(correct_options))

        figure_path = None
        if record["figureBoxes"] and include_media:
            # Some PDF pages split one question's diagrams into separate image
            # blocks (for example, two road signs shown side by side). Combine
            # blocks on the same page so the app preserves every visual choice.
            pages = {box["page"] for box in record["figureBoxes"]}
            if len(pages) > 1:
                issues.append(f"Q{question_id}: figure blocks span pages {sorted(pages)}")
            source_page_number = min(pages)
            source_page = document[source_page_number - 1]
            clip = pymupdf.Rect(record["figureBoxes"][0]["bbox"])
            for box in record["figureBoxes"][1:]:
                if box["page"] == source_page_number:
                    clip.include_rect(pymupdf.Rect(box["bbox"]))
            pixmap = source_page.get_pixmap(matrix=pymupdf.Matrix(2, 2), clip=clip, alpha=False)
            image = Image.open(BytesIO(pixmap.tobytes("png"))).convert("RGB")
            filename = f"q{question_id:03d}.webp"
            image.save(ASSET_DIR / filename, "WEBP", quality=90, method=5)
            figure_path = f"/figures/{filename}"
            media_count += 1

        # In the source PDF, diagram labels such as "1   2" are selectable
        # text positioned beneath the image; they belong in the image, not the
        # question stem.
        prompt_parts = [
            part for part in prompt_parts
            if not (record["figureBoxes"] and re.fullmatch(r"(?:[1-4]\s+){1,3}[1-4]", part.strip()))
        ]
        prompt = " ".join([*record["promptLines"], *prompt_parts]).strip()
        item = {
            "id": question_id,
            "chapter": chapter_id,
            "chapterTitle": chapter_title,
            "prompt": prompt,
            "options": [
                {"id": option_id, "text": " ".join(option["parts"]).strip()}
                for option_id, option in sorted(options.items())
            ],
            "correctOption": correct_option,
            "critical": question_id in CRITICAL,
            "figure": figure_path,
            "sourcePage": min(record["sourcePages"]) if record["sourcePages"] else None,
        }
        output.append(item)

    ids = [item["id"] for item in output]
    if ids != list(range(1, 601)):
        missing = sorted(set(range(1, 601)) - set(ids))
        raise ValueError(f"Expected sequential questions 1–600; missing={missing}; count={len(ids)}")
    if len(CRITICAL) != 60:
        raise ValueError(f"Expected 60 official critical questions; found {len(CRITICAL)}")
    report = {
        "source": "Bộ Công an - Cục Cảnh sát giao thông, Bộ 600 câu hỏi dùng cho sát hạch lái xe cơ giới đường bộ (2025)",
        "pages": len(document),
        "questions": len(output),
        "criticalQuestions": len(CRITICAL),
        "questionsWithFigures": media_count,
        "answersByOption": {str(key): value for key, value in sorted(
            Counter(item["correctOption"] for item in output).items(), key=lambda pair: str(pair[0])
        )},
        "issueCount": len(issues),
        "issues": issues[:120],
    }
    (ROOT / "scripts" / "extraction-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if any(item["correctOption"] is None for item in output):
        raise ValueError("One or more official underlines were not detected; see extraction report")
    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Extraction failed: {error}", file=sys.stderr)
        raise
