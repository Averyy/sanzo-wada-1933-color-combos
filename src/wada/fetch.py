import json

from wafer import SyncSession

from wada import catalogue

SITE = "https://dl.ndl.go.jp/api"
SECONDS_BETWEEN_REQUESTS = 1.5


def frame_count(record):
    return len(record["item"]["contentsBundles"][0]["contents"])


def _record(session, pid):
    path = catalogue.SOURCES / "records" / f"{pid}.json"
    if not path.exists():
        answer = session.get(f"{SITE}/item/search/info:ndljp/pid/{pid}")
        answer.raise_for_status()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(answer.json(), ensure_ascii=False))
    return json.loads(path.read_text())


def _frame(session, pid, frame):
    path = catalogue.frame_path(pid, frame)
    if path.exists():
        return False
    answer = session.get(catalogue.image_url(pid, frame))
    answer.raise_for_status()
    if answer.content[:2] != b"\xff\xd8":
        raise ValueError(f"{pid} frame {frame} is not a JPEG")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(answer.content)
    return True


def scans(report=print):
    with SyncSession(rate_limit=SECONDS_BETWEEN_REQUESTS, timeout=120) as session:
        for copy in catalogue.COPIES.values():
            for pid in copy.volumes:
                count = frame_count(_record(session, pid))
                new = sum(_frame(session, pid, frame) for frame in range(1, count + 1))
                report(f"{copy.id} {pid}: {count} frames, {new} downloaded")
