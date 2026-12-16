"""Validate archived model metadata and convert fitted assets for SunDrive.

Run from project root. The optional --download flag retrieves pinned author
uploads if their cached .glb files are missing.
"""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import urllib.request

from coachwork import rows, fit, work
from optics import finish, refurbish, destination


def check_file(file, spec):
    if hashlib.sha256(file.read_bytes()).hexdigest() != spec["sha256"]:
        raise ValueError(f"{file} has changed. Review source and license before importing.")
    with file.open("rb") as fp:
        n = struct.unpack_from("<I", fp.read(20), 12)[0]
        metadata = json.loads(fp.read(n))["asset"]["extras"]
    if metadata != spec["glb_credit"] or spec["uid"] not in metadata["source"]:
        raise ValueError(f"{file} does not match the pinned credit")
    license_tag = spec["license"]
    if license_tag not in ("by","by-sa") or f"/{license_tag}/4.0/" not in metadata["license"]:
        raise ValueError(f"Review license for {file}")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--download", action="store_true")
    cli.add_argument("--check-only", action="store_true")
    cli.add_argument("ids", nargs="*")
    args = cli.parse_args()
    work.mkdir(exist_ok=True)
    manifest = json.loads(Path("tools/model-sources.json").read_text())
    fits = list(rows())
    if {r["key"] for r in fits} != set(manifest):
        raise ValueError("Mismatched fit sheet and source manifest")
    if set(args.ids) - {r["id"] for r in fits} - {"m2","sclass"}:
        cli.error("Unknown model ID")
    count = 0
    for row in fits:
        key = row["key"]
        if args.ids and row["id"] not in args.ids:
            continue
        spec = manifest[key]
        file = work / (key+".glb")
        if args.download and not file.exists():
            print("Retrieving", spec["name"], flush=True)
            with urllib.request.urlopen(spec["file"], timeout=120) as source:
                tmp = file.with_suffix(".partial")
                tmp.write_bytes(source.read(80_000_000))
            check_file(tmp, spec)
            tmp.rename(file)
        check_file(file, spec)
        count += 1
        if not args.check_only:
            fit(row)
            finish(row)
    if not args.check_only:
        for key, preset in [("m2","53:64:84:3:U"),("sclass","56:67:85:8:L")]:
            if not args.ids or key in args.ids:
                refurbish(destination, key, preset)
    print(f"Confirmed {count} archived author credits and file hashes.")


if __name__ == "__main__":
    main()

