"""Stage an isolated Spark Hosting release without editing tracked Firebase configuration."""
import argparse
import json
from pathlib import Path
import re

from package_site import ROOT, build

OWNER_PLACEHOLDER = "REPLACE_WITH_AUTHORIZED_GOOGLE_UID"
PROJECT_PATTERN = re.compile(r"[a-z][a-z0-9-]{4,28}[a-z0-9]")
OWNER_PATTERN = re.compile(r"[A-Za-z0-9_-]{1,128}")
OPTIONAL_FIELDS = ("messagingSenderId", "storageBucket")


def prepare(destination, raw_options, owner_uid=None):
    project = raw_options.get("projectId")
    if not isinstance(project, str) or not PROJECT_PATTERN.fullmatch(project):
        raise ValueError("유효한 전용 Firebase 프로젝트 ID가 필요합니다.")
    auth_domain = project + ".firebaseapp.com"
    if raw_options.get("authDomain") != auth_domain:
        raise ValueError("등록된 Firebase Web 앱의 기본 firebaseapp.com 인증 도메인이 필요합니다.")
    if not re.fullmatch(r"AIza[A-Za-z0-9_-]{35}", str(raw_options.get("apiKey"))):
        raise ValueError("Firebase Web SDK 공개 apiKey가 필요합니다.")
    if not re.fullmatch(r"1:[0-9]+:web:[A-Fa-f0-9]+", str(raw_options.get("appId"))):
        raise ValueError("Firebase Web SDK 공개 appId가 필요합니다.")
    if owner_uid is not None and (not OWNER_PATTERN.fullmatch(owner_uid) or owner_uid == OWNER_PLACEHOLDER):
        raise ValueError("승인된 Firebase Authentication UID를 입력하세요.")
    if destination.exists():
        raise FileExistsError("기존 파일을 보호하기 위해 새 스테이징 디렉터리를 지정하세요.")
    destination.mkdir(parents=True, mode=0o700)
    options = {key: raw_options[key] for key in ("projectId", "authDomain", "apiKey", "appId")}
    options.update({key: raw_options[key] for key in OPTIONAL_FIELDS if isinstance(raw_options.get(key), str)})
    setup = {
        "enabled": owner_uid is not None,
        "siteOrigin": "https://" + auth_domain,
        "allowedUid": owner_uid or "",
        "options": options,
    }
    manifest = json.loads((ROOT / "firebase.json").read_text())
    manifest["hosting"] = {
        "public": "site",
        "ignore": ["**/.*"],
        "headers": [{
            "source": "**",
            "headers": [
                {"key": "X-Content-Type-Options", "value": "nosniff"},
                {"key": "Referrer-Policy", "value": "no-referrer"},
            ],
        }],
    }
    rules = ROOT / manifest["firestore"]["rules"]
    indexes = ROOT / manifest["firestore"]["indexes"]
    for source in (rules, indexes):
        target = destination / source.relative_to(ROOT)
        target.parent.mkdir(parents=True, exist_ok=True)
        content = source.read_text()
        if source == rules and owner_uid is not None:
            content = content.replace(OWNER_PLACEHOLDER, owner_uid)
        target.write_text(content)
    (destination / "firebase.json").write_text(json.dumps(manifest, indent=2) + "\n")
    (destination / ".firebaserc").write_text(json.dumps({"projects": {"default": project}}, indent=2) + "\n")
    config = "export const firebaseSetup = " + json.dumps(setup, indent=2) + ";\n"
    site = destination / "site"
    build(site, firebase_config=config.encode())
    if owner_uid is None:
        for filename in ("owner-setup.html", "owner-setup.js"):
            (site / filename).write_bytes((ROOT / "scripts" / filename).read_bytes())
    return setup["siteOrigin"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="New, untracked staging directory")
    parser.add_argument("--web-config", required=True, type=Path, help="Path to Firebase Web SDK public config JSON")
    parser.add_argument("--owner-uid-file", type=Path, help="Path to a local file containing the confirmed Firebase UID")
    args = parser.parse_args()
    config = json.loads(args.web_config.read_text())
    if not isinstance(config, dict):
        parser.error("Firebase Web SDK 설정은 JSON 객체여야 합니다.")
    uid = args.owner_uid_file.read_text().strip() if args.owner_uid_file else None
    try:
        origin = prepare(args.destination.resolve(), config, uid)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print("Canonical Firebase Hosting origin: " + origin)


if __name__ == "__main__":
    main()
