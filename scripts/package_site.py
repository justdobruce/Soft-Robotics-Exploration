"""Copy only visitor-facing files. Generates a versioned offline precache manifest."""
from hashlib import sha256
import json
from pathlib import Path
import sys


ROOT = Path(__file__).resolve().parents[1]
DESTINATION = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / "dist"
PUBLIC = ("index.html", "assets", "app", "projects", "sandbox", "firebase/config.js")


def build(destination, *, firebase_config=None):
    destination.mkdir(parents=True, exist_ok=True)
    fingerprint = sha256()
    files = []
    runtime = []
    for item in PUBLIC:
        base = ROOT / item
        candidates = [base] if base.is_file() else sorted(base.rglob("*"))
        for source in candidates:
            if not source.is_file() or source.is_symlink() or "__pycache__" in source.parts:
                continue
            relative = source.relative_to(ROOT)
            target = destination / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            content = (firebase_config if relative.as_posix() == "firebase/config.js" and firebase_config is not None
                       else source.read_bytes())
            fingerprint.update(str(relative).encode())
            fingerprint.update(content)
            target.write_bytes(content)
            path_list = runtime if relative.parts[:2] == ("assets", "pyodide") else files
            path_list.append("./" + relative.as_posix())
    template = ROOT / "scripts" / "service-worker.js"
    fingerprint.update(template.read_bytes())
    text = template.read_text().replace('"CACHE_VERSION"', json.dumps(fingerprint.hexdigest()[:16]))
    text = text.replace("['ASSETS']", json.dumps(files, ensure_ascii=False))
    text = text.replace("[\x27RUNTIME\x27]", json.dumps(runtime, ensure_ascii=False))
    (destination / "sw.js").write_text(text)
    (destination / ".nojekyll").touch()
    print(f"Packaged {len(files)+len(runtime)} files into {destination}")


if __name__ == "__main__":
    build(DESTINATION)
