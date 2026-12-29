import argparse
import functools
import http.server
import json

from wada import catalogue


def fetch(_):
    from wada import fetch as source

    source.scans()


def references(_):
    from wada import spectra

    spectra.write_grey_scales()
    spectra.write_ridgway()


def measure(_):
    from wada import pipeline

    pipeline.measure_everything()
    pipeline.solve()


def solve(_):
    from wada import pipeline

    pipeline.solve()


def check(_):
    from wada import check as test

    test.report()


def write(_):
    from wada import dataset, skill

    content = dataset.write()
    skill.write(content)
    print(f"{len(content['colors'])} colors and {len(content['combinations'])} combinations in {dataset.FOLDER}")


def viewer(_):
    from wada import viewer as page

    content = json.loads((catalogue.ROOT / "dataset" / "wada.json").read_text(encoding="utf-8"))
    print(f"{page.write(content)} pages cropped, open {page.FOLDER / 'index.html'}")


def paper(_):
    from wada import paper as pictures

    content = json.loads((catalogue.ROOT / "dataset" / "wada.json").read_text(encoding="utf-8"))
    print(f"{pictures.publish(content)} combinations photographed in {pictures.PICTURES}")


def serve(options):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=catalogue.ROOT / "viewer")
    with http.server.ThreadingHTTPServer((options.host, options.port), handler) as server:
        print(f"http://{options.host}:{options.port}", flush=True)
        server.serve_forever()


def main():
    parser = argparse.ArgumentParser(prog="wada", description="Measure Wada Sanzo's Haishoku Sokan from the National Diet Library scans")
    steps = parser.add_subparsers(required=True, metavar="step")
    for step, what in (
        (fetch, "download the scans and records that are missing"),
        (references, "work out the reference colours from the published spectra"),
        (measure, "read every chart and chip, then solve the calibration"),
        (solve, "solve the calibration again from the stored readings"),
        (check, "test the calibration on colours it was not fitted to"),
        (write, "write the dataset"),
        (viewer, "write the viewer and its pictures"),
        (paper, "write the website's pictures of the original paper"),
    ):
        steps.add_parser(step.__name__, help=what, description=what).set_defaults(run=step)
    local = steps.add_parser("serve", help="open the viewer to a browser", description="open the viewer to a browser")
    local.add_argument("--host", default="localhost")
    local.add_argument("--port", type=int, default=8420)
    local.set_defaults(run=serve)
    options = parser.parse_args()
    options.run(options)
