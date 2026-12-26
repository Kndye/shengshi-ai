"""Restore just the immutable resources from a local v1.86.43 package."""
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile, TemporaryDirectory
from zipfile import BadZipFile, ZipFile

ROOT = Path(__file__).resolve().parents[1]
PIN = "2355b753dc43f8cb865e32878e1a30428f133b428e7504054039c9bb31f677ac"
GROUPS = ("assets/", "checkpoints/", "static/courses/", "static/samples/",
          "static/vendor/", "runtime/")
CHUNK = 1024 * 1024
TRIAL_MANIFEST = "trial-manifest.json"
TRIAL_FILES = {"dev.cmd", "setup.cmd", "launch.py", "scripts/bootstrap.py",
               "scripts/preview.py", "tests/smoke.py", "THIRD_PARTY.md",
               "requirements-local.txt", "docs/local-install.md", "tests/local_trial.py"}
OPTIONAL_FILES = {"requirements-images.txt", "docs/image-lab.md"}


def trial_path(name):
    # Permit only website source. Do not wildcard whole directories or configs.
    return name in TRIAL_FILES or name in OPTIONAL_FILES or bool(re.fullmatch(
        r"app/[A-Za-z_][A-Za-z0-9_]*\.py|static/favicon\.svg|"
        r"static/[A-Za-z0-9_-]+\.(?:js|css|html)|"
        r"static/lessons/(?:[A-Za-z0-9_-]+\.(?:js|css)|L[0-9]+\.json)", name))


def check_trial_files(files):
    if not isinstance(files, dict):
        raise SystemExit("Invalid trial file list.")
    required = TRIAL_FILES | {"app/main.py", "static/index.html", "static/app.js"}
    missing = required.difference(files)
    if missing:
        raise SystemExit("Missing trial files: " + ", ".join(sorted(missing)))
    if len({name.casefold() for name in files}) != len(files):
        raise SystemExit("Trial filenames collide on Windows.")
    for name in files:
        if not trial_path(name):
            raise SystemExit("Unexpected trial path: " + name)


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
                    raise SystemExit(f"Invalid resource checksum: {target}")
            # Windows rename will not replace an existing file.
            os.rename(part.name, target)
        finally:
            Path(part.name).unlink(missing_ok=True)
    return True


def install(manifest, open_resource, target=None):
    target = (ROOT if target is None else target).resolve()
    if hashlib.sha256(manifest).hexdigest() != PIN:
        raise SystemExit("Expected the original v1.86.43 manifest; no files copied.")
    files = json.loads(manifest)["files"]
    stamp = target / ".local" / "resources.ok"
    stamp.parent.mkdir(exist_ok=True)
    stamp.unlink(missing_ok=True)
    copied = checked = 0
    for prefix in GROUPS:
        entries = [(k, v) for k, v in files.items() if k.startswith(prefix)]
        print(f"Verifying {prefix} ({len(entries)} files)", flush=True)
        for name, checksum in entries:
            dest = target / name
            if not dest.resolve().is_relative_to(target):
                raise SystemExit("Resource points outside the project: " + name)
            copied += int(restore(lambda: open_resource(name), dest, checksum))
            checked += 1
    stamp.write_text(PIN + "\n", encoding="ascii")
    print(f"{checked} resources verified; {copied} copied.")


def import_resources(source, target):
    if source.is_dir():
        def open_resource(name):
            path = (source / name).resolve()
            if not path.is_relative_to(source):
                raise SystemExit("Resource points outside the portable app: " + name)
            return path.open("rb")

        install((source / "manifest.json").read_bytes(), open_resource, target)
    else:
        # Read only members listed in the pinned manifest. No extractall or app code.
        with ZipFile(source) as archive:
            prefix = "知觉AI便携版/"
            install(archive.read(prefix + "manifest.json"),
                    lambda name: archive.open(prefix + name), target)


def overlaps(a, b):
    return a.is_relative_to(b) or b.is_relative_to(a)


def install_trial(source, target):
    if target.is_symlink():
        raise SystemExit("Choose a trial directory without symbolic links.")
    target = target.resolve()
    if overlaps(target, ROOT) or overlaps(target, source):
        raise SystemExit("Keep the original, source patch and trial directories separate.")
    if target.exists() and (not target.is_dir() or any(target.iterdir())):
        raise SystemExit("Trial destination must be a new or empty directory.")

    patch = (ROOT / TRIAL_MANIFEST).read_bytes()
    files = json.loads(patch)["files"]
    check_trial_files(files)
    target.parent.mkdir(parents=True, exist_ok=True)
    # Publish only after all hashes match. Failed attempts leave no partial install.
    with TemporaryDirectory(dir=target.parent) as scratch:
        stage = Path(scratch) / "trial"
        for name, checksum in files.items():
            src = ROOT / name
            if not src.resolve().is_relative_to(ROOT) or src.is_symlink():
                raise SystemExit("Invalid source path: " + name)
            restore(lambda: src.open("rb"), stage / name, checksum)
        (stage / TRIAL_MANIFEST).write_bytes(patch)
        import_resources(source, stage)
        if target.exists():
            target.rmdir()  # Fails safely if another process added a file.
        stage.rename(target)


def main():
    if len(sys.argv) not in (2, 3):
        raise SystemExit("Usage: setup.cmd ORIGINAL [EMPTY_TRIAL_DIRECTORY]")
    source = Path(sys.argv[1]).resolve()
    if overlaps(source, ROOT):
        raise SystemExit("Use separate directories for the source and the checkout.")
    if len(sys.argv) == 3:
        install_trial(source, Path(sys.argv[2]))
    elif (ROOT / TRIAL_MANIFEST).exists():
        raise SystemExit("Specify a separate empty directory for the trial installation.")
    else:
        import_resources(source, ROOT)
    print("OK: Run dev.cmd in the installed directory.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, BadZipFile, ValueError, KeyError) as exc:
        raise SystemExit(f"Cannot install the v1.86.43 resources or trial source: {exc}") from exc
