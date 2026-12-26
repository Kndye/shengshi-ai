"""Restore just the immutable resources from a local v1.86.43 package."""
import hashlib
import json
import os
import sys
from zipfile import BadZipFile, ZipFile
from pathlib import Path
from tempfile import NamedTemporaryFile

ROOT = Path(__file__).resolve().parents[1]
PIN = "2355b753dc43f8cb865e32878e1a30428f133b428e7504054039c9bb31f677ac"
GROUPS = ("assets/", "checkpoints/", "static/courses/", "static/samples/",
          "static/vendor/", "runtime/")
CHUNK = 1024 * 1024


def digest(handle, destination=None):
    sha = hashlib.sha256()
    while chunk := handle.read(CHUNK):
        sha.update(chunk)
        if destination is not None:
            destination.write(chunk)
    return sha.hexdigest()


def restore(open_source, target, expected):
    # Do not overwrite modified local assets or partially copied files.
    if target.exists():
        with target.open("rb") as current:
            if digest(current) != expected:
                raise SystemExit(f"Local file differs, please move it aside: {target}")
        return False
    target.parent.mkdir(exist_ok=True, parents=True)
    with open_source() as stream:
        part = NamedTemporaryFile(dir=target.parent, delete=False, suffix=".tmp")
        try:
            with part:
                if digest(stream, part) != expected:
                    raise SystemExit(f"Invalid resource in portable app: {target.name}")
            # Windows rename will not replace an existing file.
            os.rename(part.name, target)
        finally:
            Path(part.name).unlink(missing_ok=True)
    return True


def install(manifest, open_resource):
    if hashlib.sha256(manifest).hexdigest() != PIN:
        raise SystemExit("Expected the original v1.86.43 manifest; no files copied.")
    files = json.loads(manifest)["files"]
    stamp = ROOT / ".local" / "resources.ok"
    stamp.parent.mkdir(exist_ok=True)
    stamp.unlink(missing_ok=True)
    copied = checked = 0
    for prefix in GROUPS:
        entries = [(k, v) for k, v in files.items() if k.startswith(prefix)]
        print(f"Verifying {prefix} ({len(entries)} files)", flush=True)
        for name, checksum in entries:
            dest = ROOT / name
            if not dest.resolve().is_relative_to(ROOT):
                raise SystemExit("Resource points outside the project: " + name)
            copied += int(restore(lambda: open_resource(name), dest, checksum))
            checked += 1
    stamp.write_text(PIN + "\n", encoding="ascii")
    print(f"OK: {checked} resources verified; {copied} copied. Run dev.cmd.")


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Specify the original v1.86.43 ZIP or extracted directory.")
    source = Path(sys.argv[1]).resolve()
    if source == ROOT or source in ROOT.parents or ROOT in source.parents:
        raise SystemExit("Use separate locations for the source and the checkout.")
    if source.is_dir():
        def open_resource(name):
            path = (source / name).resolve()
            if not path.is_relative_to(source):
                raise SystemExit("Resource points outside the portable app: " + name)
            return path.open("rb")

        install((source / "manifest.json").read_bytes(), open_resource)
    else:
        # Read only members listed in the pinned manifest. No extractall or app code.
        with ZipFile(source) as archive:
            prefix = "知觉AI便携版/"
            install(archive.read(prefix + "manifest.json"),
                    lambda name: archive.open(prefix + name))


if __name__ == "__main__":
    try:
        main()
    except (OSError, BadZipFile, KeyError) as exc:
        raise SystemExit(f"Cannot import the original v1.86.43 package: {exc}")
