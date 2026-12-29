import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
SOURCES = ROOT / "sources"

SHAPES = ("pair", "triple", "fourfold")
POSITIONS = {
    "pair": ("left", "right"),
    "triple": ("left", "middle", "right"),
    "fourfold": ("top", "left", "right", "bottom"),
}
PUBLISHED = {"pair": "two-color", "triple": "three-color", "fourfold": "four-color"}


def published(name):
    shape, rest = name.split("-", 1)
    return f"{PUBLISHED.get(shape, shape)}-{rest}"


@dataclass(frozen=True)
class Copy:
    id: str
    series: str
    camera: str
    chart: str
    volumes: tuple
    labels: str
    description: str


COPIES = {
    copy.id: copy
    for copy in (
        Copy(
            "a-boxed", "A", "2011", "cut",
            ("1903618", "1903622", "1903631", "1903636", "1903642", "1903647", "1903651", "1903656", "1903659", "1903664", "1903667", "1903671"),
            "boxed",
            "A series, twelve parts in a slipcase, 1934-35, NDL call number 757.4-W19h, digitized 2011",
        ),
        Copy(
            "a-first", "A", "2010", "whole",
            ("1191854", "1191860", "1191862", "1191866", "1191868", "1191874"),
            "first",
            "A series, first edition in six Japanese-bound albums, 1933-34, NDL call number 215-190, digitized 2010",
        ),
        Copy(
            "b-cased", "B", "2011", "cut",
            ("1903615", "1903616", "1903619", "1903620", "1903621", "1903623", "1903626", "1903627", "1903629", "1903632", "1903634", "1903635"),
            "cards",
            "B series, twelve parts in a folding case, 1934-35, NDL call number 757.4-W19h, digitized 2011",
        ),
        Copy(
            "b-reprint", "B", "2010", "whole",
            ("1191847", "1191852", "1191853", "1191857", "1191861"),
            "cards",
            "B series, second printing of 1935 bound in five volumes, parts 3-4 not held, NDL call number 215-190, digitized 2010",
        ),
    )
}

MISSING = {"b-reprint": {"card-11", "card-26-accent3"}}


@lru_cache
def load(name):
    return json.loads((DATA / f"{name}.json").read_text())


def frame_path(pid, frame):
    return SOURCES / "ndl" / pid / f"{frame:04d}.jpg"


def image_url(pid, frame):
    return f"https://dl.ndl.go.jp/api/iiif/{pid}/R{frame:07d}/full/full/0/default.jpg"


def page_url(pid, frame):
    return f"https://dl.ndl.go.jp/pid/{pid}/1/{frame}"


def chart_frame(copy, pid):
    if copy.chart == "whole":
        return 1
    return max(int(p.stem) for p in (SOURCES / "ndl" / pid).glob("[0-9]*.jpg"))
