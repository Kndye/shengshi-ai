"""Create a deterministic source-only Windows trial ZIP from the current commit."""
import argparse
import hashlib
import io
import json
import subprocess
import sys
import tarfile
import zipfile
from pathlib import Path

# Windows embeddable Python does not put the script directory on sys.path.
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bootstrap


def committed_files(root, commit):
    # Require a commit with this packaging flow. The build script itself is not shipped.
    # Read blobs from the commit, never the working directory or staging area.
    archive = subprocess.check_output(
        ["git", "archive", "--format=tar", commit, "--", "app", "static",
         "scripts/package_trial.py", *sorted(bootstrap.TRIAL_FILES)], cwd=root)
    files = {}
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:") as source:
        for item in source:
            if not bootstrap.trial_path(item.name):
                continue
            if not item.isfile():
                raise SystemExit("Not a regular source file: " + item.name)
            data = source.extractfile(item).read()
            if item.name.endswith(".cmd"):
                data = data.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
            files[item.name] = data
    bootstrap.check_trial_files(files)
    return files


def build(root, output):
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip()
    files = committed_files(root, commit)
    manifest = {
        "commit": commit,
        "external_resources": {
            "package": "省实AI便携版-Windows64.zip",
            "version": "v1.86.43",
            "source": "向项目组单独领取",
            "manifest_sha256": bootstrap.PIN,
            "groups": bootstrap.GROUPS,
        },
        "files": {name: hashlib.sha256(data).hexdigest() for name, data in files.items()},
    }
    files[bootstrap.TRIAL_MANIFEST] = json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2).encode()
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as bundle:
        for name in sorted(files):
            entry = zipfile.ZipInfo(name)  # Fixed timestamp, no local paths or permissions.
            entry.create_system = 0
            bundle.writestr(entry, files[name], compress_type=zipfile.ZIP_DEFLATED)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("xb") as stream:
        stream.write(buffer.getbuffer())
    print(f"Commit: {commit}\nZIP SHA-256: {hashlib.sha256(buffer.getbuffer()).hexdigest()}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New .zip file to create")
    args = parser.parse_args()
    try:
        build(bootstrap.ROOT, args.output)
    except FileExistsError:
        parser.error("Output already exists. Choose a new ZIP name.")
    except (OSError, subprocess.CalledProcessError) as exc:
        parser.error(str(exc))
