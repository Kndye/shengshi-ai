"""No third-party dependencies. Run even before restoring the portable assets."""
import ast
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    paths = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT)
    files = [p.decode("utf-8") for p in paths.split(b"\0") if p]
    problems = []
    for name in files:
        item = ROOT / name
        if name.startswith(("checkpoints/", "runtime/", ".local/", "data/", "dist/",
                            "static/vendor/", "static/samples/", "static/courses/",
                            "知觉AI业务数据/")) or item.suffix.lower() in {
                                ".onnx", ".pt", ".bin", ".gguf", ".zip", ".bundle", ".sqlite", ".pem"}:
            problems.append("Local-only file tracked: " + name)
        if not item.is_file():
            problems.append("Missing: " + name)
        elif name.endswith(".py"):
            ast.parse(item.read_text(encoding="utf-8-sig"), filename=name)
    html = (ROOT / "static/index.html").read_text(encoding="utf-8")
    refs = re.findall(r"""(?:href|src)=["'](/static/[^"'?]+)""", html)
    for ref in refs:
        if not ref.startswith(("/static/vendor/", "/static/courses/", "/static/samples/")):
            if ref[1:] not in files:
                problems.append("Untracked resource: " + ref)
    for expected in ("app/main.py", "launch.py", "static/index.html", "static/courses.js"):
        if expected not in files:
            problems.append("Entry point not tracked: " + expected)
    if not refs:
        problems.append("No local resources found in index.html")
    if problems:
        raise SystemExit("\n".join(problems))
    print(f"OK: {len(files)} tracked files; Python syntax and {len(refs)} static references checked.")


if __name__ == "__main__":
    main()
