"""Restore just the immutable resources from a local v1.86.43 package."""
import hashlib
import json
import os
import sys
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


def restore(source, target, expected):
    # Do not overwrite modified local assets or partially copied files.
    if target.exists():
        with target.open("rb") as current:
            if digest(current) != expected:
                raise SystemExit(f"Local file differs, please move it aside: {target}")
        return False
    target.parent.mkdir(exist_ok=True, parents=True)
    with source.open("rb") as stream:
        part = NamedTemporaryFile(dir=target.parent, delete=False, suffix=".tmp")
        try:
            with part:
                if digest(stream, part) != expected:
                    raise SystemExit(f"Invalid resource in portable app: {source}")
            # Windows rename will not replace an existing file.
            os.rename(part.name, target)
        finally:
            Path(part.name).unlink(missing_ok=True)
    return True


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Specify the directory containing the original manifest.json.")
    source = Path(sys.argv[1]).resolve()
    if source == ROOT or source in ROOT.parents or ROOT in source.parents:
        raise SystemExit("Use separate directories for the source and the checkout.")
    manifest = (source / "manifest.json").read_bytes()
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
            src, dest = source / name, ROOT / name
            if not src.resolve().is_relative_to(source) or not dest.resolve().is_relative_to(ROOT):
                raise SystemExit("Resource points outside the project: " + name)
            copied += int(restore(src, dest, checksum))
            checked += 1
    stamp.write_text(PIN + "\n", encoding="ascii")
    print(f"OK: {checked} resources verified; {copied} copied. Run dev.cmd.")


if __name__ == "__main__":
    main()
